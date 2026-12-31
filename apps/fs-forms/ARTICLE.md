# How to Build a Form Builder Where Every Form Collects Files

![A form card with a photo clipped to it by an orange paperclip](banner.png)

Most form tools treat file uploads as an afterthought. You get a text box's worth of attention, a 10 MB limit, and a response sheet with a link in one cell that says `IMG_4471.HEIC`.

We built a form builder where the file is the point, and called it **Stack Forms**. You build a form, share its link, and every response arrives with the photos or documents you asked for, previewed on its own page. Every form ends with a file input. You choose what it accepts and how many files it takes.

Two things made it interesting to build:

- **The browser sends file handles, and anyone can edit them.** The server has to work out which files really belong to this response before it saves anything.
- **Responses need to be readable.** A photo should show as a photo and a PDF as its first page, without the app converting anything itself.

This walkthrough covers the builder, the share link, the upload, the checks on submit and the response page, with the code for each.

![The Stack Forms console for a form: the share link, and one response with a photo and a PDF thumbnail](article-images/07-responses.jpg)
*A form's console. The share link sits at the top, and each response shows thumbnails of its files.*

You can try the live demo at [filestack-use-cases-vb2l.vercel.app](https://filestack-use-cases-vb2l.vercel.app).

## Key takeaways

- **Every form gets one file input.** It isn't a question type you can forget to add. The builder lets you set its label, hint, accepted types and maximum number of files.
- **Bytes never touch your server.** The Filestack picker uploads from the respondent's browser, and the response only carries handles.
- **A handle from the browser is a claim.** On submit, the server asks Filestack's metadata endpoint about every file, and rejects stale, reused or wrong-type files.
- **Save Filestack's facts, not the browser's.** The name, type and size on the response page come from Filestack.
- **Previews are URLs.** Images are resized to WebP and PDFs show page 1 via `output=format:jpg,page:1`. A response's files download as one zip.

## What We're Building

Stack Forms has three sides, all in one app:

- **The builder** at `/new`. Add questions, set up the file input, and save.
- **The share page** at `/f/<slug>`. This is what respondents see: the questions, then the file input.
- **The console** at `/forms/<id>`. The share link, a responses table, and a page for each response.

There are no accounts. The browser that creates a form gets a random owner id in an httpOnly cookie, and only that browser can open the console. One example form, a photo walk entry form with four responses, is open to everyone so the first visit isn't empty.

| Layer | Tech |
|---|---|
| Framework | Next.js 16 (App Router, Server Actions) |
| Upload, storage, processing, delivery | Filestack |
| Data | libSQL (a local file in dev, Turso when hosted) |
| Client state | Zustand, for the builder |
| Styling | Tailwind v4 |

There's no `/api/upload` route. Files go from the respondent's browser to Filestack, and only their handles come to our server.

## Step 1: The Builder

The builder supports seven question types: short answer, paragraph, email, number, date, dropdown and checkbox. Questions can be reordered, removed and marked required.

![The builder with a dropdown, a number question and a paragraph question](article-images/01-builder.jpg)
*Building an allotment application: a dropdown for plot size, a number and a paragraph.*

The file input is fixed at the end of every form. You can't delete it, only configure it:

![The file input settings: label, hint, accepted types and maximum number of files](article-images/02-file-input.jpg)
*The file input, set to take up to three images or PDFs.*

```ts
// src/lib/fields.ts
export const ACCEPT = {
  images:    { label: 'Images only',     picker: ['image/*'],                    allows: (m) => m.startsWith('image/') },
  documents: { label: 'Images and PDFs', picker: ['image/*', 'application/pdf'], allows: (m) => m.startsWith('image/') || m === 'application/pdf' },
  any:       { label: 'Any file',        picker: undefined,                      allows: () => true },
};
```

Each setting has two halves. `picker` goes to the Filestack picker, so the respondent can only choose matching files. `allows` runs on the server later, against the type Filestack reports, because the picker is in the browser and anything in the browser can be bypassed.

When you save, the server rebuilds the form from scratch. It drops unknown question types and empty labels, renumbers question ids, checks that every dropdown has at least two choices, and clamps the file count to between 1 and 5. Nothing from the draft is stored as it arrived.

## Step 2: The Share Link

Saving takes you to the form's console. The link is built from the title plus a random suffix, so it's readable without being guessable:

![The console right after saving: the share link with a copy button, and no responses yet](article-images/03-share-link.jpg)
*The share link: `/f/allotment-plot-application-spring-mkkfgq` in our run.*

**Stop responses** closes the form without changing its link. Anyone who opens it then sees "This form has stopped taking responses." instead of the questions.

## Step 3: The Respondent's Upload

The share page shows the questions, then the file input with its hint and limits:

![The public form: name, email, plot size, years of experience, and the file input](article-images/04-public-form.jpg)
*What a respondent sees. The file input says what it accepts and how many files.*

**Choose file** opens the Filestack picker with the form's own rules:

```ts
// src/services/filestack.service.ts
client.picker({
  accept: ACCEPT[input.accept].picker,
  maxFiles: Math.max(1, room), // the form's limit, minus files already added
  maxSize: 20 * 1024 * 1024,
  fromSources: ['local_file_system', 'webcam', 'url', 'googledrive', 'onedrive'],
  uploadInBackground: false,
  onUploadDone: (response) => resolve(response.filesUploaded.map(toUpload)),
});
```

![The Filestack picker with a photo and a PDF selected, ready to upload](article-images/05-picker.jpg)
*The picker groups the photo under Images and the PDF under Files.*

After the upload, each file shows as a chip with a thumbnail, which is already a Filestack URL. The PDF's thumbnail is its first page:

![The file input with two uploaded files: a garden photo and a PDF plan, each with a thumbnail](article-images/06-form-with-files.jpg)
*Two files attached. Neither has been saved to a response yet.*

## Step 4: A Handle Is a Claim

On submit, the browser sends the answers and a list of handles. Anyone can edit that list in DevTools: paste in a handle from someone else's response, or a file that has nothing to do with this form. So the server asks Filestack about every handle before saving:

```ts
// src/lib/filestack.server.ts
const params = new URLSearchParams({ filename: 'true', mimetype: 'true', size: 'true', uploaded: 'true' });
const response = await fetch(`https://www.filestackapi.com/api/file/${handle}/metadata?${params}`);
// {"filename":"group-photo.jpg","mimetype":"image/jpeg","size":246068,"uploaded":1796382597687.226}
```

That's the real response for one of our test files. The submit action then rejects four kinds of file:

```ts
// src/lib/actions/responses.ts
if (rows.length > 0) return { ok: false, error: 'One of the files is already attached to another response.' };
if (!facts || Date.now() - facts.uploaded > FRESH_MS) return { ok: false, error: 'One of the uploads has expired. Remove it and add it again.' };
if (!ACCEPT[form.file.accept].allows(facts.mimetype)) return { ok: false, error: `${facts.filename} isn't a file type this form accepts.` };
if (facts.size > LIMITS.maxFileBytes) return { ok: false, error: `${facts.filename} is over the 20 MB limit.` };
```

`FRESH_MS` is 30 minutes. A file uploaded more than half an hour ago belongs to somebody else, or to an abandoned attempt. The `source` column on `response_files` is `UNIQUE`, so even two submits that race each other can't attach the same file twice.

What gets saved is Filestack's filename, type and size, not the browser's. For images, the server also reads the pixel size with `imagesize`, so the response page can show "2400 × 1600 px" without downloading the photo.

## Step 5: The Response Page

The console lists every response with thumbnails of its files and the first three short answers:

![The responses table: two thumbnails, the respondent's name, email and plot size](article-images/07-responses.jpg)
*Grace's response, with her photo and the first page of her PDF as thumbnails.*

Each response opens on its own page, with the files on the left and the answers on the right:

![A response page: the garden photo large, its type, size and dimensions, Open and Download buttons, and the answers beside it](article-images/08-response.jpg)
*The detail page. "image/jpeg · 731.4 KB · 2400 × 1600 px" all came from Filestack.*

Every preview is a URL. No image or PDF code runs in the app:

```ts
// src/lib/filestack.ts
export function previewUrl(source: string, mimetype: string, width = 1600): string | null {
  const fit = `resize=width:${width},fit:max`;
  if (isImage(mimetype)) return fsUrl(source, ['rotate=deg:exif', fit, 'output=format:webp,quality:85']);
  if (isPdf(mimetype)) return fsUrl(source, ['output=format:jpg,page:1', fit]);
  return null; // any other file gets an icon and the download button
}
```

The buttons cover the rest:

- **Open** loads the original from the CDN.
- **Download** uses the File API with `?dl=true`, which sends `Content-Disposition: attachment` with the original filename. In our test it came back as `attachment; filename="group-photo.jpg"`.
- **All files (.zip)** shows when a response has more than one file. It's one URL, `https://cdn.filestackcontent.com/zip/[handle1,handle2]`, and Filestack builds the zip when it's requested.

## A Problem We Hit: 403 From the Wrong Port

The first end-to-end run failed at the upload. The picker showed the files, and then nothing happened. The browser console had one line: `Request error https://upload.filestackapi.com/prefetch`, with a 403 behind it.

We were running the app on `http://127.0.0.1:3020`, its own dev port. Our Filestack application only accepts uploads from origins on its allowed-domains list, and that list had `127.0.0.1:3000`. Moving the dev server to port 3000 fixed it, and the same run then went through: build, share, upload two files, submit, read the response.

If your uploads fail only in development, check the application's allowed domains (with the port) before you debug your code.

## Things to Sort Out Before Production

**Real accounts.** A cookie ties forms to one browser. Clear the cookies and the forms are gone from your list, although they still exist. A real product needs sign-in, and form ownership tied to a user.

**Deleting files.** Deleting a form removes its responses from the database, but the files stay in Filestack. Removing them needs a signed `remove` policy, built on the server with the app secret. The Corkboard demo in this repo does exactly that.

**Security on.** The demo assumes Security is off for the Filestack application, so anyone with a file's URL can open it. For forms that collect anything personal, turn Security on and sign every preview and download URL on the server.

**Spam.** A public link accepts any number of responses up to a cap of 1,000 per form. Add rate limiting per IP, and a captcha, before sharing a form widely.

## Further reading

| Topic | Link |
|---|---|
| File Picker options: accept, maxFiles, fromSources | [File Picker docs](https://www.filestack.com/docs/uploads/pickers/web/) |
| File API: metadata and download | [File API docs](https://www.filestack.com/docs/api/file/) |
| Processing API: resize, output, imagesize, zip | [Processing API docs](https://www.filestack.com/docs/api/processing/) |
| Security: policies and signatures | [Security policies docs](https://www.filestack.com/docs/security/policies/) |

## Wrapping Up

The builder and the share link are ordinary web app work. What makes the file side trustworthy is asking Filestack about every handle before saving it, and saving Filestack's answer rather than the browser's. Everything the response page shows, from thumbnails to PDF pages to the zip, is a Filestack URL.

- [Live demo: filestack-use-cases-vb2l.vercel.app](https://filestack-use-cases-vb2l.vercel.app)
- [Code: apps/fs-forms](https://github.com/Fileschool/filestack-use-cases/tree/main/apps/fs-forms)
- [File API docs](https://www.filestack.com/docs/api/file/)
- [Get a free Filestack API key](https://dev.filestack.com/signup/free/)

Happy coding.
