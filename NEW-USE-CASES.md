# New Filestack use cases

Six new demo apps, three from the Dec 1 commit and three built this week. Each one is a Next.js 16 app in `apps/`, dressed as a fictional business, running on the real Filestack API. Every app puts the working product on its first page; there are no landing pages.

| App | Folder | Vertical | Local port | Status (Dec 8) |
|---|---|---|---|---|
| Corkboard | `apps/fs-imagesharing` | User-generated content | 3017 | Ready to deploy. Article (5 screenshots) and video script done |
| Retouch | `apps/fs-imagetransform` | Image editing | 3018 | Ready to deploy. Article (3 screenshots) and video script done |
| Shutterline | `apps/fs-photography` | Events and school photography | 3016 | Ready to redeploy (fixes the `/demo` 500). Article (7 images) and video script done |
| Stack Forms | `apps/fs-forms` | Forms and data collection | 3020 | Ready to deploy. Article (8 screenshots) and video script done |
| Halden Health | `apps/fs-healthcare` | Healthcare and patient intake | 3019 | Ready to deploy. Card reading needs `FILESTACK_APP_SECRET`. Article (5 images) and video script done |
| Foliobound | `apps/fs-photobook` | Print and personalised products | 3021 | Ready to deploy. Article (5 images) and video script done |

All six pass typecheck, lint and `next build`, and every one was run end to end in a production build on Dec 8 with real Filestack calls.

Run any of them on `http://127.0.0.1:3000` when testing uploads: our Filestack application only accepts uploads and new transformations from that origin, and `localhost` or other ports get a 403.

## Deploying

- **Env vars.** Every app needs `NEXT_PUBLIC_FILESTACK_API_KEY`. Corkboard also needs `FILESTACK_APP_SECRET` (signed deletes). Halden Health uses it for card OCR, and works without it.
- **Allowed domains.** Add each deployed domain to the Filestack application's allowed domains, or uploads will 403 in production the same way they do on other local ports.
- **Database.** Corkboard, Retouch, Shutterline, Stack Forms and Halden Health use libSQL. Without `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` on Vercel they fall back to `/tmp`, which works but is wiped on a cold start. Foliobound has no database.
- **Timeouts.** Foliobound's "Make the print PDF" took 22 to 25 seconds for 3 pages, and Shutterline's publish about 13 seconds. Check the Vercel function time limit on your plan covers that.


---

## Corkboard: a public image board where uploads delete themselves

**What it is.** A public photo board. Anyone can pin a photo without an account, everyone sees it, and it's deleted after 48 hours. Twelve sample photos stay up permanently.

**What it does.**
- Uploads through the File Picker, shrunk to 2400 px in the browser first.
- Stores a copy with the EXIF data stripped (`rotate=deg:exif`, then `output=strip:true`), so GPS location never reaches the board, and deletes the original.
- Checks with Filestack's file metadata that an upload is minutes old before posting it, so nobody can post or delete someone else's file.
- Reads each photo's size with `imagesize`, so the masonry grid doesn't jump while images load.
- Serves every tile as a resized WebP at the width the browser asks for.
- After 48 hours, deletes the file from storage with a signed `remove` call.

**Filestack features:** File Picker, `output=strip`, `rotate`, `imagesize`, `resize`, `output=format:webp`, File API metadata, signed delete, store by URL.

**Article:** `apps/fs-imagesharing/ARTICLE.md`. **Script:** `articles/video-scripts/corkboard.md`.

---

## Retouch: an image editor with no image code

**What it is.** A small photo editor. Pick an image, move the controls, and watch the Filestack URL change one task at a time.

**What it does.**
- Resize, crop to a shape, rotate and flip.
- Monochrome, sepia, blur, sharpen and vignette.
- Rounded corners and borders.
- Output format and quality.
- "Save a copy" stores the edited image as a new file. The server rebuilds the URL with the same function the browser used (`buildTasks`), so it never stores a URL the browser wrote.

**Filestack features:** `resize`, `rotate`, `flip`, `flop`, `monochrome`, `sepia`, `blur`, `sharpen`, `vignette`, `rounded_corners`, `border`, `output`, store by URL.

**Article:** `apps/fs-imagetransform/ARTICLE.md`. **Script:** `articles/video-scripts/retouch.md`.

---

## Shutterline: school photo galleries that blur children without consent

**What it is.** An event and school photography studio. A photographer uploads a whole shoot, and each family gets a private gallery. Children whose parents didn't give photo consent are blurred everywhere except in their own family's copies.

**What it does.**
- Finds every face in every photo with `detect_faces` and numbers them.
- The photographer says which family each face belongs to.
- On publish, works out which faces each viewer must not see, and stores a blurred "release copy" for each case with `blur_faces`.
- Cuts headshots out of group photos with `crop_faces`.
- Watermarks proofs, builds the contact sheet with `collage`, and bundles a family's photos into one `zip`.
- Parents find their gallery with the code on the card their child brought home (try `OKA-2741` after publishing).

**Change this week:** the studio is now the home page, with "find a gallery" under it, and `/demo` redirects to `/`. The deployed `/demo` returned a 500. The likely cause is the database: without Turso settings, the app tried to create its database file next to its code, and Vercel only allows writes to `/tmp`. Every app with a local database now uses `/tmp` on Vercel. Data there is wiped on a cold start, so set `TURSO_DATABASE_URL` if the demo should keep data.

**Filestack features:** `detect_faces`, `blur_faces`, `crop_faces`, `watermark`, `collage`, `zip`, store by URL.

**Article:** `apps/fs-photography/ARTICLE.md`. **Script:** `articles/video-scripts/shutterline.md`.

---

## Stack Forms: a form builder where every form collects files

**What it is.** A form builder. You create a form, share its link, and every response arrives with the photos or documents you asked for. Every form ends with a file input.

**What it does.**
- **Build:** add questions (short answer, paragraph, email, number, date, dropdown, checkbox), reorder them, and mark them required. Then set the file input's label, hint, what it accepts (images only, images and PDFs, or any file) and how many files it takes (1 to 5).
- **Share:** each form gets a link like `/f/allotment-plot-application-spring-mkkfgq`, with a copy button. You can stop a form taking responses without changing its link, or delete it.
- **Respond:** people answer the questions and upload files through the Filestack picker (from their device, camera, a URL, Google Drive or OneDrive).
- **Check:** on submit, the server asks Filestack about every file. It rejects uploads older than 30 minutes, files already attached to another response, and types the form doesn't accept. It saves Filestack's name, type and size, not the browser's.
- **Review:** the form's page lists every response with file thumbnails. Each response has its own page with the answers, a large preview of every file (PDFs show their first page), open and download buttons, previous/next links, and a zip of all its files.
- No accounts: the browser that creates a form gets a cookie, and only that browser can read the responses. An example form ("Riverside Photo Walk") is open to everyone.

**Filestack features:** File Picker, File API metadata, `imagesize`, `resize`, `output=format:webp`, `output=format:jpg,page:1` for PDF previews, `zip`, download with `dl=true`.

**Article:** `apps/fs-forms/ARTICLE.md`. **Script:** `articles/video-scripts/stack-forms.md`.

---

## Halden Health: patient intake that hides what staff don't need to see

**What it is.** A clinic's check-in. A patient photographs their insurance card and ID, can add photos of the problem (a rash, a cut), and the front desk sees the check-in with the sensitive parts already hidden.

**What it does.**
- The check-in form and the front-desk queue are on the same first page. A "use sample files" button fills in a fictional insurance card, ID and clinical photo, so nobody needs to upload real documents.
- Counts the faces on the photo ID with `detect_faces`, as a quick check that it's a photo ID at all.
- For clinical photos, finds every face, pads each box and pixelates it with `partial_pixelate`, strips the EXIF data, and stores that as a new file. Staff only ever open the safe copy. (`pixelate_faces` alone left part of the face visible in our test, which is why the app pads the detected boxes itself.)
- Staff can drag a box over anything else to hide, such as a licence number or a tattoo, and the masked image replaces the copy they see.
- Reads the member ID and group number from the insurance card with `doc_detection` and `ocr`. **These two tasks need a signed URL, so they only run when `FILESTACK_APP_SECRET` is set.** No local `.env` has it at the moment; without it the card is shown as an image and marked "not read".
- Check-ins disappear after 24 hours.

**Filestack features:** File Picker with webcam, `detect_faces`, `partial_pixelate`, `output=strip`, `rotate`, `imagesize`, store by URL, and (with the app secret) `doc_detection` and `ocr` under a signed policy.

**Article:** `apps/fs-healthcare/ARTICLE.md`. **Script:** `articles/video-scripts/halden-health.md`.

---

## Foliobound: a photo book builder that checks print quality

**What it is.** A print-on-demand photo book. You upload photos, it warns you which ones are too small to print well, and it builds a print-ready PDF.

**What it does.**
- Reads every photo's size with `imagesize` and works out its print resolution for the chosen book size and layout: "Prints sharp" at 300 dpi or more, "Prints OK" from 200, "Too small" below that.
- Rescues low-resolution photos with `upscale` (inputs up to 4 MP), and lets you run it again. A 640 × 427 test photo went from 53 dpi to 106, then to 213 after a second upscale.
- Lays out pages: one photo cropped to the page (`resize` with `fit:crop`), or two or four photos with `collage` (`fit:crop`, then a `resize` to force the exact page size).
- Renders each page, stores it, then joins the pages into one PDF with `pdfcreate`, saved as `foliobound-book.pdf`. A 3-page book took 22 to 25 seconds.
- Keeps the draft in the browser, so there's no database.

**Filestack features:** File Picker, `imagesize`, `upscale`, `resize`, `collage`, `pdfcreate`, store by URL.

**Known gap:** the PDF's pages are sized in points from the image pixels (2400 × 2400 points, not 8 × 8 inches). Fine for a demo; a real printer integration needs the page size fixed.

**Article:** `apps/fs-photobook/ARTICLE.md`. **Script:** `articles/video-scripts/foliobound.md`.
