# Use case demos: live URLs and GA4 data streams

As of 2026-12-31.

15 of the 17 use case demos are live: 10 on Vercel and 5 on Netlify. Each live site needs one GA4 web data stream, so there are 15 streams to create in one GA4 property. Two apps were not found live, and two demos have duplicate Vercel projects to sort out first.

## Live sites and data streams

Enter the live URL as the stream's website URL and give the stream the name shown. Paste each stream's Measurement ID into the last column once it's created.

| # | Stream name | App | Repo folder | Host | Live URL | Measurement ID |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Stack Forms | Form builder with file uploads | `apps/fs-forms` | Vercel | https://filestack-use-cases-vb2l.vercel.app | G-HESDT9GN2G (stream 16663575243). Tag added in code, live after the next deploy. |
| 2 | Halden Health | Patient intake with photo de-identification | `apps/fs-healthcare` | Netlify | https://fs-halden-health.netlify.app | G-7NJHGXEXX9 (stream 16663595089). Tag added in code, live after the next deploy. |
| 3 | Foliobound | Photo book builder with print checks | `apps/fs-photobook` | Netlify | https://fs-foliobound.netlify.app | G-37TD9X36X6 (stream 16663614041). Tag added in code, live after the next deploy. |
| 4 | Corkboard | Image sharing board with expiring uploads | `apps/fs-imagesharing` | Netlify | https://fs-corkboard.netlify.app | G-H9K2ZBZRFL (stream 16663645582). Tag added in code, live after the next deploy. |
| 5 | Retouch | Image editor built on URL transformations | `apps/fs-imagetransform` | Netlify | https://fs-retouch.netlify.app | G-MJNE1BRVN6 (stream 16663647827). Tag added in code, live after the next deploy. |
| 6 | Shutterline | School photo galleries with face blurring | `apps/fs-photography` | Netlify | https://fs-shutterline.netlify.app | G-NY3VCZXSX5 (stream 16663629715). Tag added in code, live after the next deploy. |
| 7 | Claims Intake | Claims intake automation (insurance) | `apps/fs-insurance` | Vercel | https://filestack-use-cases-insure.vercel.app | G-QE0QM0CT5K (stream 16663657129). Tag added in code, live after the next deploy. |
| 8 | Secure Document Sharing | Expiring, watermarked document links (legal) | `apps/fs-legal` | Vercel | https://filestack-use-cases-eslo.vercel.app | |
| 9 | CV Virus Scanning | CV virus scanning (recruitment) | `apps/fs-recruitment` | Vercel | https://filestack-use-cases-recruitment.vercel.app | G-9SJW87VNHK (stream 16663654950). Tag added in code, live after the next deploy. |
| 10 | Receipt OCR | Receipt OCR with bounding boxes (expenses) | `apps/fs-expenses` | Vercel | https://filestack-use-cases.vercel.app | G-GHJPHCTCZR (stream 16663681996). Tag added in code, live after the next deploy. |
| 11 | Digital Mailroom | Digital mailroom with envelope OCR | `apps/fs-mailroom` | Vercel | https://filestack-use-cases-5321.vercel.app | G-EFDTYZRWTN (stream 16663624986). Tag added in code, live after the next deploy. |
| 12 | Product Photo Enhancement | Seller photo enhancement and upscaling (marketplace) | `apps/fs-marketplace` | Vercel | https://filestack-use-cases-rrtc.vercel.app | G-4B6HBVGCMY (stream 16663684139). Tag added in code, live after the next deploy. |
| 13 | Construction Drawing Viewer | Construction drawing viewer | `apps/fs-construction` | Vercel | https://filestack-use-cases-rd7u.vercel.app | G-2E46V2P101 (stream 16663658956). Tag added in code, live after the next deploy. |
| 14 | Coursework Annotation | Coursework marking and PDF annotation (education) | `apps/fs-education` | Vercel | https://filestack-use-cases-fs-filesharing.vercel.app | G-3N0P68FL54 (stream 16663682009). Tag added in code, live after the next deploy. |
| 15 | Real Estate Listing Images | Real estate listing images | `apps/fs-realestate` | Vercel | https://filestack-use-cases-fs-realestate.vercel.app | G-DSNGRRP5XL (stream 16663645666). Tag added in code, live after the next deploy. |

Every URL above returned HTTP 200 with the matching page title when checked on 2026-12-31. The Vercel URLs come from the repo's GitHub deployment records, so the Vercel dashboard may also have custom domains, or projects that aren't connected to GitHub.

## To sort out before creating streams

| Item | Repo folder | What was found | Action |
| --- | --- | --- | --- |
| Claims intake duplicate | `apps/fs-insurance` | Live at both https://filestack-use-cases-insure.vercel.app and https://filestack-use-cases-tibf.vercel.app | Keep one project and track only that one. The table above uses `-insure`. |
| Secure document sharing duplicate | `apps/fs-legal` | Live at both https://filestack-use-cases-eslo.vercel.app and https://filestack-use-cases-sp6l.vercel.app | Keep one project and track only that one. The table above uses `-eslo`. |
| File sharing | `apps/fs-filesharing` | Vercel project `filestack-use-cases-fs-filesharing-dmyq` shows a Vercel login page, so it isn't public | Make it public or find its live URL, then add a 16th stream. |
| Directory | `apps/fs-directory` | No deployment found | Deploy it if it should be live, then add a stream. |
| Misnamed project | `apps/fs-education` | Vercel project `filestack-use-cases-fs-filesharing` serves the education demo, not file sharing | Consider renaming it in Vercel. This changes its URL. |

Before deleting a duplicate project, check that no article or page links to it.

## Creating a data stream

1. In Google Analytics, open the GA4 property and go to **Admin → Data streams → Add stream → Web**.
2. Enter the site's live URL from the table and the stream name.
3. Keep **Enhanced measurement** on. It tracks page views, scrolls, outbound clicks and file downloads.
4. Click **Create stream** and copy the **Measurement ID** (`G-XXXXXXXXXX`) into the table.

Adding streams requires Editor or Administrator access on the property. Streams cost nothing: standard GA4 is free, and a property holds up to 50 data streams.

## Next: adding the GA tag to the apps

None of the apps loads Google Analytics yet. All 17 use the shared `@repo/seo` package (`packages/seo`), so the tag can be added once:

1. Add a GA component to `packages/seo` that loads the tag only when `NEXT_PUBLIC_GA_ID` is set, so local development isn't tracked.
2. Render it in each app's root layout (`src/app/layout.tsx`).
3. In each site's Netlify or Vercel settings, set `NEXT_PUBLIC_GA_ID` to that stream's Measurement ID, then redeploy.
4. Open each live site and check it shows up in GA4 under **Reports → Realtime**.
