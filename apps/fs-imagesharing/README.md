# Corkboard: a public image board with expiring uploads

A Filestack use case. Anyone can pin a photo without an account; everyone sees it; it is deleted after 48 hours. Twelve sample photos stay up permanently.

| Filestack | What it does here |
|---|---|
| File Picker | Uploads from the browser, shrunk to 2400 px with `imageMax` |
| `rotate=deg:exif/no_metadata` + store | The server stores a copy without EXIF (GPS included) and deletes the original |
| `/file/<handle>/metadata?uploaded=true` | Proves an upload is minutes old before the server posts or deletes it |
| `imagesize` | Width and height, so the masonry grid reserves space |
| `resize=width:N,fit:max/output=format:webp` | Each tile at the width the browser asks for (`srcset`) |
| `DELETE /api/file/<handle>` (signed) | Removes the file from storage when it expires |
| `POST /api/store/S3?url=` | Copies the Unsplash samples into Filestack on first run |

## Run it

```bash
cp .env.example .env   # add NEXT_PUBLIC_FILESTACK_API_KEY and FILESTACK_APP_SECRET
npm install            # from the repo root
npm run dev            # http://localhost:3017
```

With no key, the board shows the samples unprocessed and the share button explains what's missing. Data lives in `.data/corkboard.db` (libSQL), or Turso when `TURSO_DATABASE_URL` is set.

## How expiry works

Every visitor photo gets `expires_at = now + 48h`. The board query hides anything past that straight away. After each board render, `sweepExpired()` (in `next/server`'s `after`) deletes expired files from Filestack and then their rows. `GET /api/cron/sweep` with `Authorization: Bearer $CRON_SECRET` does the same for a scheduler.

## Limits

- No moderation. Add SFW detection or a report button before running this in public.
- Without `FILESTACK_APP_SECRET`, expired photos leave the board but stay in storage.
- Only the browser that posted a photo can take it down early.
- Assumes Security is off for the Filestack application.
