# How to Build a Public Image Board Where Uploads Delete Themselves

![A corkboard with an orange pin and a photo card next to a small clock](banner.png)

A public image board sounds like the easiest app there is. One button, one grid, no accounts. Somebody posts a photo of their lunch, everybody sees it, and two days later it's gone.

We built one on Filestack and called it **Corkboard**. Building it turned up two problems that anyone letting the public post photos will have:

- **Photos carry location data.** A phone photo's EXIF data often includes GPS coordinates. Stripping it in the delivery URL isn't enough, because the original's handle is right there in the URL.
- **Without accounts, the server can't tell who uploaded what.** It still has to decide which files a browser is allowed to post and delete.

This walkthrough covers the upload, the cleaned copy, the grid, and the 48-hour delete, with the code for each.

![The Corkboard board: a masonry grid of sample photos with captions](article-images/01-board.jpg)
*The board with its twelve samples, each stored in Filestack and served as a resized WebP.*

You can try the live demo at [fs-corkboard.netlify.app](https://fs-corkboard.netlify.app).

## Key takeaways

- **Strip metadata from the stored file, not just the URL.** A processing URL contains the original's handle. Store a cleaned copy and delete the original.
- **Use output=strip:true, and check it.** In our test, `no_metadata` left the GPS in place. `output=strip:true` removed every EXIF tag. Rotate with `rotate=deg:exif` first, or sideways phone photos stay sideways.
- **A handle from the browser is a claim.** Check the upload is minutes old, with the metadata endpoint, before you post or delete it.
- **Reserve space with imagesize.** Width and height from Filestack keep a masonry grid from jumping as photos load.
- **Expiry is your job.** Hide expired photos in the query, and delete the files with a signed remove call on a schedule.
- **Moderate before going public.** The demo has none. Add a report button and SFW detection first.

## What We're Building

Visitors open the board and see a masonry grid of photos. They click **Share a photo**, pick one with the Filestack picker, add a caption and post it. Every other visitor sees it on their next refresh (the board re-fetches every 20 seconds). Forty-eight hours later, it's deleted from the board and from Filestack storage.

Twelve sample photos never expire, so the board is never empty. On the first load with an API key, all twelve were copied into Filestack storage, and each row now points at a Filestack handle.

| Layer | Tech |
|---|---|
| Framework | Next.js 16 (App Router, Server Actions) |
| Upload, storage, processing, delivery | Filestack |
| Data | libSQL (a local file in dev, Turso when hosted) |
| Client state | Zustand |
| Styling | Tailwind v4 |

There's no `/api/upload` route. Bytes go from the browser to Filestack, and only the handle comes to our server.

## Step 1: The Upload

The picker does the upload, with a few limits set for a public board:

```ts
// src/services/filestack.service.ts
client.picker({
  accept: ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/gif'],
  maxFiles: 1,
  maxSize: 15 * 1024 * 1024,
  imageMax: [2400, 2400],
  fromSources: ['local_file_system', 'url', 'webcam', 'googledrive'],
  transformations: { crop: true, rotate: true, circle: false },
  onUploadDone: (response) => resolve(toUpload(response.filesUploaded[0])),
});
```

`imageMax` shrinks images larger than 2400 px, keeping the aspect ratio. A 12 MP phone photo becomes 2400 px on its longest side, which is still more than any tile on the board needs. The filestack-js reference says it applies to JPEG, PNG and BMP, so an iPhone HEIC photo goes up at full size.

![The Filestack picker over the board with one photo, shed.jpg (702 KB), selected](article-images/02-picker.jpg)
*The picker with a test photo selected. Sources: device, link, webcam and Google Drive.*

After the upload, a small sheet asks for a caption and an optional name. Nothing is on the board yet.

![The "Pin it to the board" sheet: a photo of seedlings, the caption "Seedlings, week two", the name Grace, and a Post for 48 hours button](article-images/03-compose.jpg)
*The compose sheet. The preview is already a Filestack URL.*

Posting took 3.8 seconds in our production run, which covers storing the clean copy, deleting the original and reading the size. The pin lands at the top of the board with its timer:

![The board with the new seedlings photo top left, marked "48 h left" and "Yours"](article-images/04-posted.jpg)
*The new pin. "Yours" shows only in the browser that posted it.*

## Step 2: Stripping the Location, Properly

The obvious move is to strip the metadata in every delivery URL:

```plaintext
https://cdn.filestackcontent.com/resize=width:480/output=strip:true/<handle>
```

The trouble is the last part of that URL. Anyone can delete the tasks and request `https://cdn.filestackcontent.com/<handle>`, and they get the original file, with its EXIF data still in it. The metadata is stripped from what we *show*, not from what we *store*.

So when someone posts, the server stores a cleaned copy as a new file and deletes the original:

```ts
// src/lib/filestack.ts
export function cleanCopyUrl(handle: string): string {
  return fsUrl(handle, ['rotate=deg:exif', 'output=strip:true']);
}

// src/lib/actions/pins.ts
const cleanHandle = await storeFromUrl(cleanCopyUrl(input.handle));
await removeFile(input.handle);
```

`rotate=deg:exif` comes first for a reason. Phones often save photos sideways and record the right orientation in EXIF. Strip the EXIF without applying it, and the photo shows up rotated. Rotating by it first makes the orientation part of the pixels.

`storeFromUrl` is a POST to Filestack's store endpoint with the processing URL as the source. The cleaned copy is a file with its own handle, and that handle is the only one the board ever shows.

### Why Not no_metadata?

Our first version used Filestack's `no_metadata` task, because the name says exactly what we wanted. Then we posted a test photo through the board and read the EXIF of the stored copy. The test photo was tagged as an iPhone 15, with orientation 6 (stored sideways) and GPS coordinates in central London.

The copy came back upright, so `rotate=deg:exif` had worked. But it still said iPhone 15, and the GPS coordinates were all still there.

So we tried the variations on the stored copy, and read the EXIF of each result:

| Tasks | EXIF tags left | GPS |
|---|---|---|
| `no_metadata` | 8 | Still there |
| `rotate=deg:exif/no_metadata` | 8 | Still there |
| `resize=width:1599/no_metadata` | 8 | Still there |
| `output=format:jpg,strip:true` | 0 | Gone |
| `output=strip:true` | 0 | Gone |

`no_metadata` on its own returned the file byte for byte unchanged, 320,913 bytes in and out. `output=strip:true` removed every EXIF tag and kept the original format, so a PNG stays a PNG.

With `rotate=deg:exif/output=strip:true` in place, we posted the same photo again. The stored copy was 1600 by 1067, upright, with zero EXIF tags: no GPS, no camera model, no orientation flag.

The lesson is broader than this one task: **test a privacy feature on a real file and read the output.** A task name is not a test result.

## Step 3: A Handle Is a Claim, Not Proof

The server action receives a handle from the browser. Without accounts, it has no idea whether that browser uploaded the file. That matters, because posting deletes the original. A visitor could send the handle of someone else's photo and the server would delete it.

The check we added: the upload has to be fresh, and not already on the board.

```ts
async function isFreshUpload(handle: string): Promise<boolean> {
  if (!HANDLE.test(handle) || (await isOnBoard(handle))) return false;
  const at = await uploadedAt(handle); // GET /api/file/<handle>/metadata?uploaded=true
  return at !== null && Date.now() - at < FRESH_MS; // 15 minutes
}
```

Filestack's metadata endpoint returns when a file was uploaded. A file uploaded in the last 15 minutes that isn't already a pin is almost certainly the one this visitor just picked. It's not airtight, but it closes the obvious hole.

The same check guards `discardUpload`, which runs when someone uploads a photo and then closes the sheet without posting. Without it, every abandoned upload would sit in storage forever.

## Step 4: Taking Your Own Photo Down

People post the wrong photo. Without accounts, the server needs some other way to know who's asking.

When a photo is posted, the server generates a random token, stores its SHA-256 hash, and returns the token to that browser, which keeps it in `localStorage`:

```ts
const token = randomBytes(18).toString('base64url');
// stored: hash(token). returned to the browser: token.
```

![The lightbox for the seedlings photo: "Comes down in 48 h. The file is then deleted from storage." and a Take it down now button](article-images/05-take-it-down.jpg)
*The lightbox in the posting browser. We pressed the button after this screenshot, and the pin was gone from the board.*

The lightbox shows **Take it down now** only when the browser has a token for that pin. The server hashes what it's sent and compares. Clear your browser data and you lose the button, and the photo expires on schedule anyway.

## Step 5: A Grid That Doesn't Jump

A masonry grid built with CSS columns only knows how tall a tile is once its image loads, so the columns reshuffle as photos arrive. The fix is to know each photo's size in advance.

After storing the cleaned copy, the server asks Filestack:

```plaintext
https://cdn.filestackcontent.com/imagesize/<handle>
```

The response is a small JSON object with `width` and `height`. They go in the database, and each tile renders with `width`, `height` and an `aspect-ratio`, so the space is reserved before the image arrives.

This is the real response for one of the samples:

```json
{"height":6720,"width":4480}
```

That one is a full-size Unsplash original, 4480 by 6720 pixels. Which is also why the demo now copies a 2400 pixel version of each sample instead (`?w=2400` on the Unsplash URL): there's no point storing 30 megapixels for a 480 pixel tile.

Each tile is served at the width the browser needs:

```ts
export function pinUrl(source: string, width: number): string {
  return fsUrl(source, [`resize=width:${width},fit:max`, 'output=format:webp,quality:80']);
}
// srcset: 320w, 480w, 720w
```

Three widths, each one a cached CDN derivative. A phone picks 320 or 480; a large screen with four columns picks 480 or 720.

## Step 6: Deleting After 48 Hours

Filestack doesn't expire files on its own, so the app keeps track. Each post gets `expires_at = now + 48h`. Two things then happen:

1. **The board hides it straight away.** The query filters on `expires_at > now`, so an expired photo never shows, even if nothing has deleted it yet.
2. **A sweep deletes the file.** After each board render, `sweepExpired()` runs in Next's `after()`, so the visitor doesn't wait for it. It deletes expired files from Filestack, then their rows.

Deleting needs a signed policy, even with Security off for the application. The File API docs say delete "requires security", and the call to allow is `remove`. Note `base64url`, not `base64`: the docs specify a Base64URL-encoded policy, and plain base64 can contain `+` and `/`, which break in a query string. The policy allows one call (`remove`) on one handle for one minute, signed with the app secret on the server:

```ts
const policy = Buffer.from(JSON.stringify({ expiry: now + 60, handle, call: ['remove'] })).toString('base64url');
const signature = createHmac('sha256', SECRET).update(policy).digest('hex');
await fetch(`${API}/file/${handle}?key=${KEY}&policy=${policy}&signature=${signature}`, { method: 'DELETE' });
```

If the delete fails, the row stays (it's already hidden) and the next sweep tries again. A board nobody visits never sweeps, so there's also `GET /api/cron/sweep`, protected by a `CRON_SECRET`, for a scheduler to call.

This only works with `FILESTACK_APP_SECRET` set. Our first test ran without it, and the sweep had a bug: when it couldn't delete, it still dropped the row, so the app forgot about a file that was still in storage. Now the sweep does nothing without the secret, and the rows stay (hidden) until it can delete them. The take-down button works the same way: if the delete fails, it expires the pin instead of forgetting it.

> **To fill in after a test run:** with the app secret set, expire a pin, load the board, and show the DELETE response and the file's metadata returning 404.

## A Problem We Hit: 403 From Localhost

The first time we opened the board with a key, every tile was a broken image. The same URLs worked in curl. The difference was the `Referer` header: with a `localhost` referer, any transformation that wasn't already cached came back `403 Forbidden`. With no referer, or a filestack.com referer, the same URL came back `200`. Chrome reported it as `ERR_BLOCKED_BY_ORB`, not as a 403. The 403 came back as `text/plain` with `nosniff`, where the `<img>` expected an image, so the console never shows the status code.

That points at a domain allowlist on our Filestack application, and posting through the picker failed from localhost in the same test, which fits. If your images fail only in development, check the application's allowed domains and add `localhost`, before you debug your code.

Our application allowed `127.0.0.1` but not `localhost`, so running the app on `http://127.0.0.1:3000` fixed it. Posting a photo through the picker from there took about 4 seconds, including storing the cleaned copy and reading its size.

## The Samples

The twelve samples start as Unsplash URLs. The first time the board loads with an API key, each one is copied into Filestack storage with the same store endpoint, and its row is updated to the new handle. From then on, samples and posts are served the same way, and samples just have no expiry.

## Things to Sort Out Before Production

**Moderation.** This demo has none. A real public board needs at least a report button, and probably SFW detection on upload, before strangers can post. The [SFW detection guide](../../articles/how-to-moderate-uploaded-images-with-sfw-detection/article.md) covers setting it up as a workflow.

**Rate limits.** The board refuses new posts above 300 live ones, which is a ceiling, not a rate limit. Limit posts per IP before going public.

**Turn Security on.** The demo assumes Security is off, so uploads and CDN URLs are unsigned. With it on, the picker and every image URL need a policy, built on the server.

**Keep the sweep running.** On a hosted deployment, schedule the cron route. Hiding expired photos is instant, but deleting the files is what you promised your users.

## Further reading

| Topic | Link |
|---|---|
| Processing API: resize, rotate, output, imagesize | [Processing API docs](https://www.filestack.com/docs/api/processing/) |
| File API: metadata, store and delete | [File API docs](https://www.filestack.com/docs/api/file/) |
| Security: policies and signatures | [Security policies docs](https://www.filestack.com/docs/security/policies/) |
| Moderating uploads with SFW detection | [Read the article](../../articles/how-to-moderate-uploaded-images-with-sfw-detection/article.md) |
| File Picker options, including imageMax | [File Picker docs](https://www.filestack.com/docs/concepts/pickers/web/) |

## Wrapping Up

The board is the easy part. What makes it safe to run is deleting the original after storing a cleaned copy, checking that an upload is fresh before trusting its handle, and deleting files on schedule with a signed call. Filestack does the uploading, stripping, sizing and delivery, so the app's own code is mostly those three decisions.

- [Live demo: fs-corkboard.netlify.app](https://fs-corkboard.netlify.app)
- [Code: apps/fs-imagesharing](https://github.com/Fileschool/filestack-use-cases/tree/main/apps/fs-imagesharing)
- [Processing API docs](https://www.filestack.com/docs/api/processing/)
- [Get a free Filestack API key](https://dev.filestack.com/signup/free/)

Happy coding.
