# Shutterline: event and school photo galleries

A Filestack use case. A photographer uploads a whole shoot, and Shutterline delivers a private gallery to each family, with children whose families didn't give photo consent blurred everywhere except in their own family's copies.

| Filestack task | What it does here |
|---|---|
| `detect_faces=export:true` | Returns every face in a photo as a numbered box (JSON), read on the server |
| `blur_faces=faces:[…]` | Blurs the faces of children without consent, by number |
| `crop_faces=faces:N,mode:thumb` | Cuts a headshot of one child out of a group photo |
| `watermark=file:…` | Lays a stored PROOF mark over every proof |
| `collage=files:[…]` | Builds the contact sheet from the cleared photos |
| `zip/[…]` | Bundles a family's photos into one download |
| `storeURL` (filestack-js) | Stores each blurred version as its own file, a "release copy" |

## Pages

- `/`: the studio. Review faces, set consent, publish, and find a family's gallery below it. (`/demo` redirects here.)
- `/gallery/<code>`: one family's gallery (try `OKA-2741` or `LIN-5180` after publishing).

## How consent works

1. **Find faces.** `detect_faces` numbers the faces. Every face task runs on the same 1600 px working size (`WORK` in `src/lib/filestack.ts`), so the numbers mean the same thing to `blur_faces` and `crop_faces`.
2. **Say whose child each face is.** Filestack finds faces; it doesn't identify people. The photographer assigns each face to a family from the consent list.
3. **Publish.** For each photo, the app works out which faces each viewer must not see (`src/lib/release.ts`): the contact sheet hides every no-consent child, and a family's gallery hides every no-consent child except their own. Each distinct set becomes a stored, blurred copy.
4. **Deliver.** Galleries, the contact sheet and the zip only ever point at those copies, or at originals with nothing to hide. A photo nobody has run face detection on is never delivered.

## Run it

```bash
cp .env.example .env   # add NEXT_PUBLIC_FILESTACK_API_KEY
npm install            # from the repo root
npm run dev            # http://localhost:3016
```

With no key, the app still runs and shows the seeded shoot unprocessed. Data lives in a local libSQL file at `.data/shutterline.db`, seeded on first run; set `TURSO_DATABASE_URL` to use Turso. "Reset demo" in the studio restores the seed.

## Limits

- Faces that aren't assigned to a family aren't blurred, so every face needs reviewing.
- Release copies are stored at the 1600 px working size.
- Downloads aren't behind payment, as they would be in a real gallery.
- Assumes Security is off for the Filestack application.
- The seeded photos are from Unsplash, processed through Filestack by URL.
