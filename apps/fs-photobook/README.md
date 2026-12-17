# Foliobound: a photo book builder that checks print quality

A Filestack use case. Add photos, see which ones are too small to print well, upscale them, and download a print-ready PDF.

| Filestack | What it does here |
|---|---|
| File Picker | Uploads photos at full size (no `imageMax`: the print check needs every pixel) |
| `/api/file/<handle>/metadata` | Checks a handle is a fresh upload before working on it |
| `imagesize` | Pixel size of every photo, for the dpi check |
| `upscale` | Doubles a low-resolution photo (inputs up to 4 MP) |
| `resize` with `fit:crop` | A one-photo page, cropped to the exact page size |
| `collage` | Two or four photos on one page |
| `pdfcreate/[…]` | Joins the stored pages into one PDF |
| `/api/store/S3?url=` | Stores upscaled photos, pages and the PDF as files |

## Run it

```bash
cp .env.example .env   # add NEXT_PUBLIC_FILESTACK_API_KEY
npm install            # from the repo root
npx next dev -H 127.0.0.1 -p 3000
```

Run it on `127.0.0.1:3000` if your Filestack application has an allowed-domains list: uploads and new transformations from other origins get a 403. `npm run dev` uses port 3021.

There's no database. The draft book (photo handles, size, photos per page) is kept in the browser's `localStorage`.

## The print check

Pages are rendered at 300 dpi: 2400 × 2400 px for the 8 × 8 in square book, 3300 × 2550 px for the 11 × 8.5 in landscape one. Each photo's print resolution is worked out for the cell it fills (the whole page, a half or a quarter):

- 300 dpi or more: **Prints sharp**
- 200 to 299 dpi: **Prints OK**
- under 200 dpi: **Too small to print well**, with an Upscale button

The rules are in `src/lib/book.ts`.
