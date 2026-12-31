# How to Build a Photo Book Builder That Checks Print Quality

![An open photo book with a magnifying glass over one blurry photo](banner.png)

A photo that looks fine on a phone can print as mush. A 640-pixel-wide picture fills a phone screen, but stretched across an 8-inch page it's 53 dots per inch. Print shops want 300. Most people find this out when the book arrives.

We built a photo book builder called **Foliobound** that tells you before you pay. It measures every photo against the page it will fill, flags the ones that will print soft, upscales them with one click, and builds a print-ready PDF. All the image work happens in Filestack URLs. The app never decodes a pixel.

![Six photos, each with a print quality badge: five "Prints OK" or "Prints sharp", and a bridge photo marked "Too small" at 53 dpi with an Upscale button](article-images/01-photos-checked.jpg)
*The sample photos checked for an 8 × 8 inch book, one photo per page. The bridge is 640 × 427 px: 53 dpi.*

You can try the live demo at [fs-foliobound.netlify.app](https://fs-foliobound.netlify.app).

## Key takeaways

- **Print quality is a sum.** `imagesize` gives the pixels, the layout gives the inches, and the smaller of width/inches and height/inches is the dpi you'll actually print at.
- **`upscale` doubles the size, up to a limit.** It refuses inputs over 4,000,000 pixels, and it gets slower as the input grows. Run it again to go from ×2 to ×4.
- **`collage` lays out a page, `resize` makes it exact.** Collage came back a few pixels off the size we asked for, so every page ends with a `resize=…,fit:crop` to the exact print size.
- **Render, then store.** Filestack's store call gave up on a page the CDN took 13 seconds to render. Fetching the URL first, then storing it, fixed it.
- **`pdfcreate` joins stored pages into one PDF.** It needs at least two files, so a book needs at least two pages.

## What We're Building

Foliobound is one page. Pick a book size (8 × 8 inch square, or 11 × 8.5 landscape) and how many photos per page (one, two or four), add photos, then make the PDF.

| Layer | Tech |
|---|---|
| Framework | Next.js 16 (App Router, Server Actions) |
| Upload, processing, storage | Filestack |
| Client state | Zustand, saved to `localStorage` |
| Styling | Tailwind v4 |

There's no database. The draft book is a list of handles in the browser, which survives a reload.

## Step 1: Upload at Full Size

Most of the demos in this repo shrink photos in the browser before upload with the picker's `imageMax` option. This one doesn't, on purpose:

```ts
// src/services/filestack.service.ts
client.picker({
  accept: ['image/jpeg', 'image/png', 'image/heic', 'image/webp'],
  maxFiles: max,
  maxSize: 40 * 1024 * 1024,
  // no imageMax: the print check needs every pixel the camera took
  fromSources: ['local_file_system', 'googledrive', 'url'],
  onUploadDone: (r) => resolve(r.filesUploaded.map(({ handle, filename }) => ({ handle, filename }))),
});
```

Shrinking a 4000-pixel photo to 2000 would cut its print resolution in half before we'd even measured it.

**Sample photos** copies six Unsplash photos into Filestack by URL. Five are 2400 to 3000 pixels wide. The sixth is deliberately 640 pixels, so there's always one to fix.

## Step 2: Working Out the DPI

After an upload, the server checks each handle is fresh (uploaded in the last two hours, according to Filestack's metadata endpoint) and reads its size:

```ts
// src/lib/filestack.server.ts
const response = await fetch(`${CDN}/rotate=deg:exif/imagesize/${handle}`);
// {"width":3000,"height":2000}
```

`rotate=deg:exif` comes first so a portrait photo taken sideways reports its upright size.

The browser then does the maths for the layout you've chosen. A photo is cropped to fill its cell, so whichever side is shorter relative to the cell decides the resolution:

```ts
// src/lib/book.ts
export function printDpi(width: number, height: number, size: BookSize, perPage: PerPage): number {
  const [cw, ch] = cellInches(size, perPage); // e.g. [8, 8] for one photo on a square page
  return Math.floor(Math.min(width / cw, height / ch));
}
```

The lake photo is 3000 × 2000. On an 8 × 8 inch page, the height limits it: 2000 / 8 = 250 dpi. That's **Prints OK**. At 300 or more it's **Prints sharp**, and under 200 it's **Too small to print well**.

Switch to two photos per page and every cell halves, so the numbers change with the layout. That's why the badges are computed in the browser and not stored.

## Step 3: Upscaling the Small Ones

Photos marked too small get an **Upscale** button. The server stores a new copy through the `upscale` task:

```ts
// src/lib/actions/book.ts
if (before.width * before.height > 4_000_000) return { ok: false, error: 'Too large to upscale (4 MP limit).' };
const handle = await renderAndStore(fsUrl(photo.handle, ['rotate=deg:exif', 'upscale']));
```

The 640 × 427 bridge came back at 1280 × 854, which is 106 dpi. Better, but still too small, so the button changes to **Upscale again**. The second pass gave 2560 × 1708, and the badge moved to **Prints OK** at 213 dpi:

![The bridge photo now 2560 × 1708 px, "upscaled ×4", marked Prints OK at 213 dpi](article-images/02-upscaled.jpg)
*Two upscales took the bridge from 53 dpi to 213.*

The first upscale took 6 to 9 seconds across our runs. The second, on a larger input, took 22 seconds. In an earlier test we measured about 3 seconds at 640 pixels wide, 9.7 at 1600 and 20 at 2400. Bigger inputs cost more time, and above 4 MP the task refuses with "Maximum allowed size for upscale task is 4000000 pixels". The app checks the pixel count first, and only shows the button where it can work.

Upscaling can't add detail the camera didn't capture. It makes the print smoother, not sharper, so the badge stays honest about the result.

## Step 4: Laying Out the Pages

Every page is a Filestack URL. A page with one photo is a crop to the exact print size. Two or four photos use `collage`:

```ts
// src/lib/filestack.ts
export function pageTasks(handles: string[], size: BookSize) {
  const [w, h] = pagePixels(size); // 2400 × 2400 for 8 × 8 in at 300 dpi
  const exact = `resize=width:${w},height:${h},fit:crop`;
  const [first, ...rest] = handles;
  if (rest.length === 0) return { base: first, tasks: ['rotate=deg:exif', exact] };
  const margin = Math.round(w * 0.012);
  return {
    base: first,
    tasks: [`collage=files:[${rest.join(',')}],width:${w},height:${h},margin:${margin},color:FFFFFF,fit:crop`, exact],
  };
}
```

The page previews are the same URL with a small `resize` on the end, so what you see is what gets printed:

![Three page previews with two photos each: the lake over the beach, the hills beside the coffee, and the cat over the bridge](article-images/03-pages.jpg)
*Two photos per page. Collage chooses the arrangement from the photos' shapes, which is why the portrait coffee photo sits beside the hills.*

`collage` with `fit:crop` fills each cell, but the output came back a few pixels away from the width and height we asked for. A printer wants exactly 2400 × 2400, so the final `resize` with `fit:crop` forces it.

## Step 5: The Print PDF

**Make the print PDF** renders every page at full size, stores each one, then joins them:

```ts
// src/lib/actions/book.ts
const pages = await Promise.all(chunk(handles, perPage).map((group) => renderAndStore(pageUrl(group, size))));
const pdf = await renderAndStore(`${CDN}/pdfcreate/[${pages.join(',')}]`, 'foliobound-book.pdf');
```

![The print file ready: "3 pages at 300 dpi, built in 22.3 s", with a Download PDF button](article-images/04-pdf-ready.jpg)
*Three pages, built in 22.3 seconds in our production run.*

The download is a real three-page PDF. Here's page one:

![The first page of the PDF: the lake photo above the beach photo, with a thin white margin](article-images/05-pdf-page-1.jpg)
*Page 1, rendered from the downloaded PDF.*

The `filename` parameter on the store call matters more than it looks. Without it, the PDF downloaded as `photo-1501785888041-af3ef285b470.pdf`, named after the first source photo.

## A Problem We Hit: The Store Call Gave Up

The first full run failed at the PDF step with "Filestack could not render one of the pages." Each page was rendered by the CDN, then copied into storage with one call to the store endpoint, passing the page's URL.

Calling the same URLs by hand showed what happened. The first collage page took 2 seconds to render. Another took 13. When the store endpoint fetched a slow page, it answered with an error instead of waiting: "Invalid response when trying to read from…". Once the CDN had rendered and cached the page, the same store call worked in under 3 seconds.

So the app now renders first and stores second, with one retry:

```ts
// src/lib/filestack.server.ts
export async function renderAndStore(url: string, filename?: string): Promise<string | null> {
  const rendered = await fetch(url, { cache: 'no-store' });
  await rendered.arrayBuffer(); // wait for the whole render
  if (!rendered.ok) return null;
  return (await storeFromUrl(url, filename)) ?? storeFromUrl(url, filename);
}
```

The two runs since then both built the PDF, in 22 and 25 seconds. Upscaling uses the same helper.

## Things to Sort Out Before Production

**The PDF's page size.** `pdfcreate` sets each page's size from the image's pixels as points: our pages came out 2400 × 2400 points, which is 33 inches, not 8. The pixels are right for 300 dpi, but a print shop's preflight will see the wrong page size. Fix it with a PDF library on the server, or agree with your printer that pages are scaled to the trim size.

**Bleed and safe areas.** Printers usually want an eighth of an inch of bleed on every edge, and nothing important near the trim. Add the bleed to `pagePixels` and show the safe area in the previews.

**Timeouts.** A 24-photo book is 24 page renders and a PDF. That can pass a serverless function's time limit. Move `makeBook` to a background job and let the page poll for the result.

**Cleanup.** Every upscale, page and PDF is a new stored file. Delete the pages after the PDF is built, and the PDF after it's been printed, with a signed `remove` call.

## Further reading

| Topic | Link |
|---|---|
| imagesize, resize, collage, upscale | [Processing API docs](https://www.filestack.com/docs/api/processing/) |
| pdfcreate and document conversion | [Document transformations](https://www.filestack.com/docs/api/processing/) |
| Store a file from a URL | [File API docs](https://www.filestack.com/docs/api/file/) |
| File Picker options | [File Picker docs](https://www.filestack.com/docs/uploads/pickers/web/) |

## Wrapping Up

The useful part of this app is one division: pixels from `imagesize`, inches from the layout. Everything after that, from upscaling to collage pages to the PDF, is a Filestack URL that the server stores. If we built it again, we'd render before storing from the start.

- [Live demo: fs-foliobound.netlify.app](https://fs-foliobound.netlify.app)
- [Code: apps/fs-photobook](https://github.com/Fileschool/filestack-use-cases/tree/main/apps/fs-photobook)
- [Processing API docs](https://www.filestack.com/docs/api/processing/)
- [Get a free Filestack API key](https://dev.filestack.com/signup/free/)

Happy coding.
