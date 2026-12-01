# Retouch: image transformations by URL

A Filestack use case, kept small on purpose. Pick an image, move the controls, and watch the Filestack URL change task by task.

| Control | Filestack task |
|---|---|
| Width, shape | `resize=width:W,fit:max` or `resize=width:W,height:H,fit:crop,align:center` |
| Turn | `rotate=deg:N`, `flip`, `flop` |
| Look | `monochrome`, `sepia=tone:N`, `blur=amount:N`, `sharpen=amount:N`, `vignette=amount:N` |
| Frame | `rounded_corners=radius:N`, `border=width:N,color:FFFFFF` |
| Output | `output=format:webp,quality:N` |
| Save a copy | `POST /api/store/S3` with the transformation URL |

The whole recipe is one pure function, `buildTasks` in `src/lib/recipe.ts`. The browser uses it for the preview; the server uses it again before saving, so it never stores a URL the browser wrote.

## Run it

```bash
cp .env.example .env   # add NEXT_PUBLIC_FILESTACK_API_KEY
npm install            # from the repo root
npm run dev            # http://localhost:3018
```
