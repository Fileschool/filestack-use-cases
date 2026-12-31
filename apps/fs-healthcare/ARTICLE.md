# How to Build a Patient Check-In That Hides Faces Before Staff See Them

![A clipboard with a patient's photo, the face covered by a pixel grid](banner.png)

A patient checking in for a skin appointment sends three photos: their insurance card, their driving licence, and the rash on their neck. The receptionist needs the member ID off the card. They don't need the patient's face in the clinical photo, the licence number, or the GPS location the phone saved in the file.

We built a clinic check-in called **Halden Health** that sorts this out before anyone at the front desk opens a photo. Faces in clinical photos are pixelated and saved as a new file. EXIF data is stripped. Staff can drag a box over anything else that shouldn't be on screen, and that becomes the copy they see.

Halden Health is a fictional clinic. Every document in this article is a sample we made, and the app has a button that fills the form with them.

![The front desk view of a check-in: the insurance card, the photo ID with "1 face found", and a clinical photo with the face pixelated](article-images/02-front-desk-view.jpg)
*What the front desk sees. The clinical photo at the bottom is a stored copy with the face pixelated. The original is never shown.*

You can try the live demo at [fs-halden-health.netlify.app](https://fs-halden-health.netlify.app).

## Key takeaways

- **Mask on the server and store a new file.** A CSS blur over the original hides nothing: the original's URL is still in the page. Staff only ever get the handle of the masked copy.
- **`pixelate_faces` on its own wasn't enough.** In our test it left the mouth and one eye visible. We use `detect_faces` for the boxes, pad each one by 25%, and pixelate those with `partial_pixelate`.
- **Turn the image upright first.** `rotate=deg:exif` comes before every task, so face boxes, staff masks and the displayed image all use the same coordinates.
- **Fail closed.** If face detection fails, the photo isn't passed on unmasked. The check-in is rejected instead.
- **OCR needs a signed URL.** `doc_detection` and `ocr` returned 403 without a policy, so card reading runs on the server and only when `FILESTACK_APP_SECRET` is set.

## What We're Building

One page holds both sides of the desk. On the left is the patient's form; on the right is the front desk queue. Each check-in opens on its own page with the card, the ID, the clinical photos and three status buttons.

| Layer | Tech |
|---|---|
| Framework | Next.js 16 (App Router, Server Actions) |
| Upload, processing, storage | Filestack |
| Data | libSQL (a local file in dev, Turso when hosted) |
| Styling | Tailwind v4 |

Check-ins disappear after 24 hours. The queue page deletes expired rows after it responds, using Next's `after()`.

## Step 1: The Check-In Form

The patient enters their name, date of birth and reason for the visit, then adds three kinds of photo: the insurance card, a photo ID, and optional photos of the problem.

![The check-in form filled in with the sample patient Jordan Reyes, with thumbnails of the insurance card and ID](article-images/01-check-in.jpg)
*The form after **Use sample files**. The queue on the right already has a check-in from an earlier run.*

Each photo goes through the Filestack picker, with the webcam enabled so a phone can take the picture directly:

```ts
// src/services/filestack.service.ts
client.picker({
  accept: ['image/*'],
  maxFiles: max,
  maxSize: 15 * 1024 * 1024,
  imageMax: [2000, 2000], // shrink in the browser: a card doesn't need 12 MP
  fromSources: ['local_file_system', 'webcam', 'googledrive'],
  onUploadDone: (res) => resolve(res.filesUploaded.map(toUpload)),
});
```

Under the photos there's a checkbox: **Hide my face in these photos**. It's on by default. A patient whose problem is on their face can untick it.

The sample button uploads the bundled files with `client.upload()`, so they go through Filestack exactly like a real upload. Nobody has to put their own licence into a demo.

## Step 2: Checking Every Handle

The browser sends handles, not files. Before using one, the server asks Filestack's metadata endpoint whether it's an image uploaded in the last 30 minutes. Anything older, or anything that isn't `image/*`, is treated as missing. That stops someone pasting another patient's handle into the request.

Then the server does three things at once:

```ts
// src/lib/actions/intake.ts
const [reading, idFaces, photos] = await Promise.all([
  readCard(card),     // OCR, only with the app secret
  faceBoxes(idDoc),   // count faces on the ID
  Promise.all(photoHandles.map(async (handle) => {
    const faces = await faceBoxes(handle);
    if (hideFaces && faces === null) return null; // couldn't check for faces: don't pass it on unmasked
    const safe = await storeFromUrl(safeCopyUrl(handle, hideFaces ? (faces ?? []) : []));
    return safe ? { handle, safe, faces: faces?.length ?? null } : null;
  })),
]);
```

The face count on the ID is a sanity check. A "photo ID" with no face in it is probably a photo of something else, and the front desk sees "1 face found" or a warning.

A whole check-in, with the three sample files, took 5.9 seconds in our production build.

## Step 3: The Safe Copy

Every clinical photo becomes a new file built from one URL:

```ts
// src/lib/filestack.ts
export function safeCopyUrl(handle: string, boxes: Box[]): string {
  return fsUrl(handle, ['rotate=deg:exif', ...(boxes.length ? [maskTask(boxes)] : []), 'output=strip:true']);
}

export function maskTask(boxes: Box[]): string {
  const objects = boxes.map((b) => `[${b.map((n) => Math.round(n)).join(',')}]`).join(',');
  return `partial_pixelate=objects:[${objects}],amount:40`;
}
```

Read left to right: turn the photo upright using its EXIF orientation, pixelate the boxes, then drop the EXIF data on output. The server passes that URL to Filestack's store endpoint, and the response is a new handle. The database keeps both handles, but pages only ever render `safe_source`.

The order matters. If you pixelate before rotating, a phone photo taken sideways gets its boxes in the wrong place, because `detect_faces` reported them for the upright image.

## A Problem We Hit: `pixelate_faces` Missed Half the Face

Filestack has a one-step task for this, `pixelate_faces`. We tried it first on the sample clinical photo. The result is on the left:

![Two versions of the same portrait. Left: only the eyes and nose pixelated, with the mouth and one eye still visible. Right: the whole face and hairline pixelated](article-images/05-pixelate-compare.jpg)
*Left: `pixelate_faces`. Right: `detect_faces` boxes padded by 25%, then `partial_pixelate`.*

The pixelated area hugged the centre of the face. The mouth, one eye and the outline of the face were still clear, which is enough to recognise someone you know.

So the app does it in two steps. `detect_faces=export:true` returns each face as `{x, y, width, height}`, and the server grows each box by a quarter of its size on every side before masking:

```ts
// src/lib/filestack.server.ts
const response = await fetch(fsUrl(handle, ['rotate=deg:exif', 'detect_faces=export:true']));
const faces = await response.json(); // [{ x, y, width, height }, ...]
return faces.map(({ x, y, width, height }) => {
  const dx = width * 0.25;
  const dy = height * 0.25;
  return [Math.max(0, x - dx), Math.max(0, y - dy), width + 2 * dx, height + 2 * dy];
});
```

That's the right-hand image. It also covers the hairline, which you'd want for a clinical photo that might end up in a referral letter.

## Step 4: Hiding Anything Else

Faces are the obvious case, but not the only one. A licence number, a tattoo, a name on a wristband: staff can hide any of these by dragging a box over the image and pressing **Hide this area**.

![The photo ID with a box drawn over the licence number, and the "Hide this area" button](article-images/03-mask-drag.jpg)
*Drawing a box over the licence number.*

The browser sends the box as fractions of the displayed image (0 to 1), because it doesn't know the real pixel size. The server reads the size with `imagesize`, converts the box to pixels, and stores a new safe copy with that area pixelated:

```ts
// src/lib/actions/intake.ts
const size = await imageSize(source); // the upright size, from rotate=deg:exif/imagesize
const pixels: Box = [box[0] * size.width, box[1] * size.height, box[2] * size.width, box[3] * size.height];
const masked = await storeFromUrl(safeCopyUrl(source, [pixels]));
```

![The same ID with the licence number pixelated](article-images/04-id-masked.jpg)
*The masked copy replaces the one on screen. It took 8 seconds in our production run.*

The mask is applied to the current safe copy, not the original, so masks stack. Each one is a new file, and staff can never get back to the unmasked version from the page.

## Step 5: Reading the Insurance Card

The plan was for the server to read the member ID and group number off the card: `doc_detection` finds the card in the photo and flattens it, then `ocr` reads the text.

Both tasks came back with a 403 on an unsigned URL. Unlike resize or `detect_faces`, they need a security policy and signature even when Security is off for the application. So the URL is built on the server, with the app secret:

```ts
// src/lib/filestack.server.ts
const url = [CDN, sign(handle), 'rotate=deg:exif', 'doc_detection=coords:false,preprocess:true', 'ocr', handle].join('/');
```

`sign()` builds a short-lived policy allowing `read` and `convert` on that one handle, and an HMAC-SHA256 signature of it. A regex then pulls the member ID and group number from the text.

We haven't run this part end to end: our local environment doesn't have `FILESTACK_APP_SECRET`. Without it, the app shows the card as an image with a note that it wasn't read, as in the screenshot at the top. Treat the parsing regex as a starting point and test it with your own cards.

## Things to Sort Out Before Production

**This isn't HIPAA compliance.** Pixelating faces is one control among many. A real intake system needs a signed agreement with every vendor that touches patient data, access logs, and encryption decisions made with your compliance team.

**Turn Security on.** The demo assumes Security is off for the Filestack application, so a handle is enough to open a file. With patient photos, every view URL should be signed on the server and short-lived.

**Delete the originals.** The unmasked uploads stay in storage. Once the safe copy exists, delete the original with a signed `remove` call, as the Corkboard demo in this repo does after 48 hours.

**Staff accounts.** Anyone who opens the demo sees the queue. A clinic needs sign-in, and the check-in page should only load for staff.

## Further reading

| Topic | Link |
|---|---|
| Face detection and pixelation tasks | [Processing API: faces](https://www.filestack.com/docs/api/processing/) |
| Document detection and OCR | [Intelligence docs](https://www.filestack.com/docs/intelligence/) |
| Policies and signatures | [Security policies docs](https://www.filestack.com/docs/security/policies/) |
| File Picker options, webcam | [File Picker docs](https://www.filestack.com/docs/uploads/pickers/web/) |

## Wrapping Up

The rule that made this work: the front desk never receives a URL to the original. Everything they see is a stored copy made on the server, and every mask makes another one. When the one-step face task wasn't good enough, `detect_faces` plus a padded `partial_pixelate` was.

- [Live demo: fs-halden-health.netlify.app](https://fs-halden-health.netlify.app)
- [Code: apps/fs-healthcare](https://github.com/Fileschool/filestack-use-cases/tree/main/apps/fs-healthcare)
- [Processing API docs](https://www.filestack.com/docs/api/processing/)
- [Get a free Filestack API key](https://dev.filestack.com/signup/free/)

Happy coding.
