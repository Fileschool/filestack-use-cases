# Halden Health: patient intake that hides what staff don't need to see

A Filestack use case. A patient checks in with photos of their insurance card, their ID and, if they like, the problem itself. The front desk sees the check-in with faces in clinical photos already pixelated, and can hide anything else by dragging a box over it.

Halden Health is a fictional clinic. The sample insurance card and ID in `public/samples/` are made up.

| Filestack | What it does here |
|---|---|
| File Picker (with webcam) | The patient's photos, shrunk to 2000 px in the browser |
| `/api/file/<handle>/metadata` | Checks every handle is a fresh image upload before using it |
| `detect_faces=export:true` | Face boxes on the ID (a quick "is this a photo ID" check) and in clinical photos |
| `partial_pixelate` | Pixelates the padded face boxes, and any area staff mark |
| `rotate=deg:exif`, `output=strip:true` | Upright copies with the EXIF data removed |
| `imagesize` | Turns a box drawn on screen into pixels |
| `/api/store/S3?url=` | Stores each safe copy as a new file |
| `doc_detection` + `ocr` (signed) | Reads the member ID and group number off the insurance card |

## Run it

```bash
cp .env.example .env   # add NEXT_PUBLIC_FILESTACK_API_KEY, and FILESTACK_APP_SECRET for card reading
npm install            # from the repo root
npx next dev -H 127.0.0.1 -p 3000
```

Run it on `127.0.0.1:3000` if your Filestack application has an allowed-domains list: uploads and new transformations from other origins get a 403. `npm run dev` uses port 3019.

`doc_detection` and `ocr` need a signed policy. Without `FILESTACK_APP_SECRET` the app still works: the card is shown as an image and marked "Not read".

Data lives in `.data/halden.db` (libSQL), or Turso when `TURSO_DATABASE_URL` is set. On Vercel without Turso it falls back to `/tmp`. Check-ins are hidden after 24 hours and deleted on the next visit to the queue.

## Pages

- `/`: the check-in form and the front-desk queue. **Use sample files** fills the form with the fictional documents.
- `/intakes/<id>`: one check-in: the card, the ID, the clinical photos, and the status buttons.
