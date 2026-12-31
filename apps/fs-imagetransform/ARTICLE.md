# How to Build an Image Editor With No Image Code

![A photo card with orange slider knobs underneath it](banner.png)

Most image editors ship a lot of code: a canvas library, a resize worker, format encoders, maybe a server that runs ImageMagick. **Retouch** has none of that. It's a one-page editor where every control changes a Filestack URL, and the CDN does the processing.

It's deliberately small. Pick an image, move the controls, and the page shows the URL being built, one task at a time. This walkthrough covers the one function that builds it, why the task order matters, and the one change that keeps a slider from using up your transformation quota.

![Three outputs from the editor: a round avatar on a transparent background, a sepia photo with a white border, and a wide crop with a vignette](article-images/01-presets.jpg)
*Three presets, straight from the CDN: Avatar (PNG), Old print (JPG) and Blog header (WebP).*

You can try the live demo at [fs-retouch.netlify.app](https://fs-retouch.netlify.app).

## Key takeaways

- **The editor is a settings object and one function.** `buildTasks` turns settings into Filestack tasks; the CDN does the rest.
- **Order the tasks deliberately.** Rotate, resize, filter, frame, output. Tasks run left to right.
- **Debounce the image, not the UI.** The URL chips update on every change; the image request waits 450 ms.
- **Never store a URL the browser wrote.** The server rebuilds the chain from validated settings before saving a copy.
- **Clean up uploads.** The demo keeps everything. Delete uploads on a schedule in a real app.

## What It Does

| Control | Filestack task |
|---|---|
| Width and shape | `resize=width:W,fit:max`, or `resize=width:W,height:H,fit:crop,align:center` |
| Turn | `rotate=deg:N`, `flip`, `flop` |
| Look | `monochrome`, `sepia=tone:N`, `blur=amount:N`, `sharpen=amount:N`, `vignette=amount:N` |
| Frame | `rounded_corners=radius:N`, `border=width:N,color:FFFFFF` |
| Output | `output=format:webp,quality:N` |

There are three Unsplash samples to start with, processed by URL with the API key in the path, plus an **Upload your own** button that opens the Filestack picker.

## One Function Builds the URL

All of the editing logic is one pure function, `buildTasks`, in `src/lib/recipe.ts`. Settings go in, a list of tasks comes out:

```ts
buildTasks({ width: 1080, aspect: '1:1', look: 'sepia', strength: 80, radius: 40 });
// [
//   'resize=width:1080,height:1080,fit:crop,align:center',
//   'sepia=tone:80',
//   'rounded_corners=radius:40',
//   'output=format:webp,quality:80',
// ]
```

The page joins them into `https://cdn.filestackcontent.com/<tasks>/<handle>` and puts the result in an `<img>`.

![The Retouch editor with the Old print preset: a sepia lake photo with a white border, and the controls on the right](article-images/02-editor-old-print.jpg)
*The editor with **Old print** applied. The controls on the right are the settings object; the chips under the image are the tasks it becomes.*
 The presets (Square post, Blog header, Avatar, Old print, Black and white) are just saved settings.

## The Order Is the Recipe

Filestack runs tasks from left to right, so `buildTasks` always emits them in the same order:

1. **Rotate and flip first**, so "width" means the width you see. Resize to 1200 px wide and then rotate 90 degrees, and you've got an image 1200 px *tall*.
2. **Resize next**, so every later task works on fewer pixels.
3. **The filter.**
4. **Corners and border**, which frame the final size. Round the corners before cropping to a square and the crop cuts them off.
5. **Output last.**

Hard-coding the order means a user can click controls in any order and still get a sensible image.

Two things we checked on real output:

- **`border` adds to the size.** A 24 pixel border on a 1000 pixel image came back 1048 pixels wide. If a layout needs an exact width, take the border off the resize width.
- **Rounded corners depend on the format.** The Avatar preset's PNG came back with fully transparent corners. The same corners in a JPG came back white, since JPEG has no transparency.

## Keeping a Slider From Running Up the Bill

Every distinct URL is a new transformation. Filestack caches results, so asking for the same URL twice is cheap, but a slider drag from 400 to 1600 px passes through dozens of widths, and each one is a new URL.

So the preview only follows the settings once they've been still for 450 ms:

```ts
// src/components/features/Editor.tsx
const tasks = useMemo(() => buildTasks(settings), [settings]); // the chips: every change
const settled = useDebounced(settings);                         // the image: once you stop
const url = useMemo(() => fsUrl(source, buildTasks(settled)), [source, settled]);
```

The URL chips follow every change, so the editor still feels instant. Only the image request waits. The width slider also moves in steps of 50 px, which limits how many different widths exist in the first place.

The preview keeps the old image up until the new one has loaded, so a change never flashes an empty frame. **Hold to compare** swaps in the original at the same size.

This matters more than it looks. We timed seven different chains on a sample photo, each one requested for the first time: they took between 2.7 and 7.7 seconds. A cached URL comes back quickly, but every new combination of settings is new work for the CDN. Without the debounce, a drag would queue dozens of multi-second requests, most of them for images nobody waits to see.

## Saving a Copy, Safely

**Save a copy** stores the transformed image as a new file, with its own handle. The obvious implementation is to send the URL to the server and store it. That turns the server into a tool that copies *any* URL on the internet into your Filestack account.

So the browser sends the settings instead, and the server rebuilds the chain itself with the same `buildTasks`:

```ts
// src/lib/actions/save.ts
const allowed = HANDLE.test(source) || SAMPLES.some((s) => s.source === source);
if (!allowed) return { ok: false, error: 'That image is not one this editor knows.' };

const tasks = buildTasks(settings); // clamps every number, rejects unknown values
```

`buildTasks` runs every value through `normalise` first, which clamps numbers to their ranges and replaces anything unexpected with a default. Whatever the browser sends, the server only ever stores a chain the editor could have produced.

![The URL bar showing resize, sepia, border and output chips, "Saved as a new file", and the saved copy in a strip below](article-images/03-saved-copy.jpg)
*Save a copy took 3.4 seconds in our production run. The new handle appears under the URL and in the strip.*

Saved copies appear in a strip under the editor. Each one is a separate file, so deleting the original upload doesn't affect it.

## Things to Sort Out Before Production

**Uploads pile up.** The demo never deletes what people upload. Delete uploads after a day, or use the approach in the Corkboard demo, which deletes files on a schedule with a signed `remove` call.

**Turn Security on.** The demo assumes it's off. With it on, every preview URL needs a policy, so you'd sign a short-lived one on the server when an image is picked.

**Watch the Transform tab.** Even with the debounce, an editor makes many more transformations than a page that shows fixed sizes. The Transform tab in Filestack Analytics shows how many.

## Further reading

| Topic | Link |
|---|---|
| Processing API: every image task | [Image transformations API](https://www.filestack.com/docs/api/processing/image-transformations/) |
| Image transformations: concepts | [Image transformations docs](https://www.filestack.com/docs/concepts/transform/) |
| Image transformations with a workflow and by URL | [Read the article](../../articles/how-to-transform-images-with-filestack/article.md) |
| What Filestack Analytics tells you about your uploads | [Read the article](../../articles/what-filestack-analytics-tells-you-about-your-uploads/article.md) |

## Wrapping Up

Retouch is a settings object, one function that turns it into tasks in a fixed order, and a debounce. Filestack does all the image work, and the URL bar makes it visible.

- [Live demo: fs-retouch.netlify.app](https://fs-retouch.netlify.app)
- [Code: apps/fs-imagetransform](https://github.com/Fileschool/filestack-use-cases/tree/main/apps/fs-imagetransform)
- [Processing API docs](https://www.filestack.com/docs/api/processing/)
- [Get a free Filestack API key](https://dev.filestack.com/signup/free/)

Happy coding.
