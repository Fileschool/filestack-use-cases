# Stack Forms: a form builder where every form collects files

A Filestack use case. Build a form, share its link, and every response arrives with the photos or documents you asked for, each on its own page.

| Filestack | What it does here |
|---|---|
| File Picker | Uploads from the respondent's browser, with the form's own accept and maxFiles |
| `/api/file/<handle>/metadata` | On submit: is the upload fresh, what type is it, how big is it, what is it called |
| `imagesize` | Pixel size of every image that arrives |
| `resize` + `output=format:webp` | Thumbnails and large previews of images |
| `output=format:jpg,page:1` | The first page of a PDF, as a preview |
| `zip/[…]` | All of a response's files in one download |
| `/api/file/<handle>?dl=true` | Download with the original filename |

## Run it

```bash
cp .env.example .env   # add NEXT_PUBLIC_FILESTACK_API_KEY
npm install            # from the repo root
npx next dev -H 127.0.0.1 -p 3000
```

Run it on `127.0.0.1:3000` if your Filestack application has an allowed-domains list: uploads from other origins get a 403. `npm run dev` uses port 3020.

Data lives in `.data/stackforms.db` (libSQL), or Turso when `TURSO_DATABASE_URL` is set. On Vercel without Turso it falls back to `/tmp`, which is wiped on a cold start.

## Pages

- `/`: your forms (this browser's), plus the example form.
- `/new`: the builder.
- `/f/<slug>`: the shared form.
- `/forms/<id>`: the share link and the responses.
- `/forms/<id>/responses/<id>`: one response.

## Ownership

There are no accounts. The browser that creates a form gets an httpOnly `sf_owner` cookie, and only that browser can open the form's console. The example form (`/forms/frm_sample`) is open to everyone and read-only.
