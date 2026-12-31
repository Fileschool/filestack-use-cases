# How to Blur Children Without Photo Consent in a School Photo Gallery

![A camera with an orange lens beside a photo card with one face blurred](banner.png)

Every school photographer has a list. It's the children whose parents said no to photos, and it decides what can be published. A child on that list can appear in the background of a class photo, at the edge of a sports-day shot, or next to a friend whose parents *did* say yes. Every one of those photos needs that child blurred, except in the copy that goes to the child's own family.

We built a demo studio for this on Filestack and called it **Shutterline**. The photographer uploads a shoot, Filestack finds the faces, the photographer says whose child each face is, and the app works out which faces to blur in which copy. Each family gets a gallery with watermarked proofs, headshots of their child and one zip.

This walkthrough covers the face tasks, the rule that decides who sees whom, and what we found when we ran face detection on the eight photos in the demo shoot.

You can try the live demo at [fs-shutterline.netlify.app](https://fs-shutterline.netlify.app).

## Key takeaways

- **detect_faces returns numbered boxes.** `export:true` gives JSON: an `id`, `x`, `y`, `width` and `height` per face, in pixels of the image it ran on.
- **Run every face task at the same size.** blur_faces and crop_faces take face numbers, so they must see the same image detect_faces saw.
- **Detection misses faces.** It found one face in a photo with several children. Review every photo, not just the faces found.
- **Store blurred copies as files.** A blurred URL still contains the original's handle. Store the result and deliver only that.
- **Deliver nothing unchecked.** A photo without face detection, or without its release copy, isn't delivered.
- **A localhost 403 can be your own allowlist.** Check the application's allowed domains when images fail only in development.

## What We're Building

| Filestack task | What it does here |
|---|---|
| `detect_faces=export:true` | Returns every face in a photo as a numbered box, as JSON |
| `blur_faces=faces:[…]` | Blurs chosen faces by number |
| `crop_faces=faces:N,mode:thumb` | Cuts a headshot of one face out of a group photo |
| `watermark=file:…` | Lays a stored PROOF mark over every proof |
| `collage=files:[…]` | Builds a contact sheet from many photos |
| `zip/[…]` | Bundles a family's photos into one download |
| `storeURL` (filestack-js) | Stores each blurred version as a file of its own |

The stack is the same as the other demos in this series: Next.js 16 with Server Actions, libSQL (a local file in dev, Turso when hosted), Tailwind v4 and Zustand. There's no image code in the repo.

## Step 1: Finding the Faces

Face detection runs on the server, through one URL:

```ts
export const WORK = 'resize=width:1600,fit:max';

export function detectFacesUrl(source: string): string {
  return fsUrl(source, [WORK, 'detect_faces=export:true']);
}
```

With `export:true`, Filestack returns JSON instead of an image. This is the real response for the first photo in the demo shoot:

```json
[
  { "id": 1, "x": 685, "y": 381, "width": 201, "height": 291 },
  { "id": 2, "x": 560, "y": 112, "width": 152, "height": 187 },
  { "id": 3, "x": 911, "y": 435, "width": 148, "height": 190 }
]
```

Each face has a number and a box, in pixels of the image the task ran on. The numbers are what matter: `blur_faces` and `crop_faces` take them.

![The first photo with three numbered boxes: a baby, a father and a child](article-images/01-detect-faces.jpg)
*detect_faces on a family photo. We drew the numbered boxes from the JSON above.*

That's why every face task runs on the same working size, `WORK`. Face 2 at 1600 pixels wide is face 2 for `blur_faces` too, because it sees the same image. Resize between the tasks and you risk the numbers pointing at different faces.

## What Detection Found in the Demo Shoot

We ran `detect_faces` on all eight photos. Each call took between 0.3 and 2 seconds.

| Photo | Faces found |
|---|---|
| Family arriving | 3 |
| Art table | 1 |
| Playground portrait | 1 |
| Face paint | 1 |
| Writing table | 2 |
| Parents on a bench | 5 |
| PTA volunteers | 3 |
| Volunteer desk | 3 |

Two things stood out.

**It doesn't find every face.** The art table photo shows several children around a table, and detection returned one face. Children looking down at their work, or turned away, weren't found. A face that isn't found can't be blurred. So the studio can't treat "no face detected" as "nobody to hide": the photographer still has to look at every photo, and leave out any photo with a child on the no-consent list that detection missed.

**Boxes can run off the edge.** On the writing table photo, one face came back with `"x": -7`. The face is cut by the edge of the frame, and the box starts outside the image. Anything that draws boxes over the photo has to clamp them.

## Step 2: Saying Whose Child Each Face Is

Filestack finds faces. It doesn't identify people, and the demo doesn't try. The photographer clicks a face and picks a family from the consent list. That's stored as a map from face number to family:

```json
{ "1": "fam_okafor", "2": "fam_reyes", "3": "fam_brennan" }
```

Assigning a face to a family also adds the photo to that family's gallery, since a family whose child is in a photo should get it.

![The studio's face review: the family photo with three numbered boxes, face 1 green and faces 2 and 3 red, next to the consent list](article-images/05-studio-face-review.jpg)
*The studio on its home page. Face 1 is the Okafor father (consent), faces 2 and 3 are assigned to the Brennan and Lindqvist families (no consent). The badge reads "3 release copies to make". Detection took 1.8 seconds.*

## Step 3: The Rule That Decides Who Sees Whom

The whole privacy logic is one pure function in `src/lib/release.ts`:

```ts
/** Faces to blur for one viewer. `viewerId` null means the public contact sheet. */
export function hiddenFaces(photo: IPhoto, families: IFamily[], viewerId: string | null): number[] {
  const noConsent = new Set(families.filter((f) => !f.consent).map((f) => f.id));
  return Object.entries(photo.faceFamilies)
    .filter(([, familyId]) => noConsent.has(familyId) && familyId !== viewerId)
    .map(([face]) => Number(face))
    .sort((a, b) => a - b);
}
```

A face is hidden from a viewer when its family said no *and* the viewer isn't that family. The contact sheet hides every no-consent child. The Brennan family's gallery hides every no-consent child except the Brennans' own.

So one photo can need several versions. If faces 2 and 3 both belong to no-consent families, the contact sheet needs `[2,3]` blurred, family 2 needs `[3]`, and family 3 needs `[2]`.

## Step 4: Blurred Copies Are Files, Not URLs

Here's `blur_faces` on the same photo, with faces 2 and 3 blurred:

```plaintext
https://cdn.filestackcontent.com/resize=width:1600,fit:max/blur_faces=faces:[2,3],type:oval,amount:20,blur:20/HANDLE
```

![The same family photo with the baby and the child blurred and the father sharp](article-images/02-blur-faces-2-3.jpg)
*Faces 2 and 3 blurred. Face 1, the father, is untouched.*

It's tempting to serve that URL in the gallery and be done. The problem is the end of it: the original's handle. Anyone who has the URL can delete the tasks and fetch the photo unblurred.

So when the photographer publishes, the studio stores every blurred version it needs as a new file:

```ts
for (const item of missingCopies(photos, families, copies)) {
  const handle = await storeProcessedUrl(blurFacesUrl(item.photo.source, item.faces));
  await saveReleaseCopy(item.photo.id, item.key, handle);
}
```

`storeProcessedUrl` calls `client.storeURL` in filestack-js. Each "release copy" is recorded against its photo and the set of faces it hides (`"2,3"`, `"3"`). Galleries, the contact sheet and the zip only ever point at release copies, or at originals that have nothing to hide:

```ts
export function deliverable(photo, families, copies, viewerId): string | null {
  if (photo.faces === null) return null; // never checked, never delivered
  const key = facesKey(hiddenFaces(photo, families, viewerId));
  if (key === '') return photo.source;
  return copies.find((c) => c.photoId === photo.id && c.facesKey === key)?.handle ?? null;
}
```

Two `null`s do the safety work. A photo nobody has run detection on is never delivered. And a photo whose release copy hasn't been made yet isn't delivered either, so nothing unblurred can slip out between assigning faces and publishing.

**Publish galleries** makes every release copy that's missing. With the one reviewed photo, it took 12.8 seconds in our production run. The **Public copy** toggle then shows what the contact sheet gets:

![The same photo in the studio with "Public copy" selected: the two children's faces blurred, the father sharp](article-images/06-studio-public-copy.jpg)
*The public copy after publishing. "Published. Galleries are up to date."*

## Step 5: Headshots, Proofs, the Contact Sheet and the Zip

**Headshots.** `crop_faces` cuts one face out of a group photo, with room around it:

```plaintext
https://cdn.filestackcontent.com/resize=width:1600,fit:max/crop_faces=faces:1,mode:thumb,width:360,height:450/HANDLE
```

![A headshot of the father cropped from the family photo](article-images/03-crop-face-1.jpg)
*Face 1 as a headshot. We asked for 360 by 450 and got 359 by 450.*

**Proofs.** The studio draws a PROOF mark on a canvas once, uploads it, and `watermark` lays it over every proof by handle. We checked the task on a stored test photo, and it returned the composited image in about 3 seconds.

**Contact sheet.** `collage` takes the photo in the path first, then the handles in `files`:

```plaintext
https://cdn.filestackcontent.com/collage=files:[HANDLE_2,HANDLE_3,HANDLE_4],width:1600,height:1200,margin:12,color:white,fit:crop/HANDLE_1
```

![A collage of four photos in an uneven grid with white margins](article-images/04-collage.jpg)
*collage with four stored test photos. Filestack chose the layout; the tiles aren't equal.*

Our test collage took 12.9 seconds, from full-size originals. Building it from photos already resized to 1600 pixels, as the studio does, should be faster. Either way, it's not something to build on every page load.

**The zip.** One URL bundles a family's photos, handles and URLs together:

```plaintext
https://cdn.filestackcontent.com/YOUR_API_KEY/zip/content=filename:"okafor-family.zip"/[HANDLE_1,HANDLE_2]
```

Our two-photo test zip came back in 3.2 seconds. `filename` names the archive; the files inside keep their stored names. Ours were called `photo-1509042239860-f550ce710b93.jpg`, because that's what they were stored as. If the names inside matter, set filenames when you store the release copies.

Parents open their gallery from **Find a gallery** on the home page, with the code from their child's card:

![The Okafor family gallery: a headshot of the father and a watermarked proof with the two other children blurred](article-images/07-family-gallery.jpg)
*The Okafor gallery for code OKA-2741. Faces 2 and 3 belong to other families without consent, so they stay blurred in the Okafor proof.*

## A Problem We Hit: 403 From Localhost

When we ran the apps in this series locally, images on the page failed while the same URLs worked in curl. The difference was the `Referer` header. With a `localhost` referer, any transformation that wasn't already cached came back `403 Forbidden`. With no referer, or a filestack.com referer, it came back `200`.

That points at a domain allowlist on the Filestack application. If your images fail locally but work everywhere else, check the application's allowed domains before you debug your code, and add `localhost` for development.

## Things to Sort Out Before Production

**Review every photo, not just every face.** Detection missed children in our shoot. A child on the no-consent list whose face wasn't found won't be blurred. Give the photographer a way to leave a whole photo out.

**Re-publish after any change.** Changing a family's consent or a face assignment changes which copies are needed. The studio shows how many release copies are missing, and nothing is delivered until they exist.

**Turn Security on.** The demo assumes it's off, so CDN URLs are unsigned. For a real school, sign every gallery URL with a short policy, so a forwarded link stops working.

**Put downloads behind whatever the gallery sells.** The demo's zip is free. A real gallery would sell prints or downloads first.

## Further reading

| Topic | Link |
|---|---|
| Processing API: face detection, blur, crop, watermark, collage | [Processing API docs](https://www.filestack.com/docs/api/processing/) |
| Storing processed files with filestack-js | [File Picker and SDK docs](https://www.filestack.com/docs/concepts/pickers/web/) |
| Signing URLs with policies | [Security policies docs](https://www.filestack.com/docs/security/policies/) |
| Blurring faces on every upload with a workflow template | [Read the article](../../articles/how-to-blur-faces-on-upload-with-a-workflow-template/article.md) |

## Wrapping Up

Shutterline is mostly Filestack plus one function of our own. Filestack finds, blurs and crops faces, watermarks proofs, builds the contact sheet and the zip. The app decides who sees whom, stores every blurred version as a file, and refuses to deliver anything it hasn't checked.

- [Live demo: fs-shutterline.netlify.app](https://fs-shutterline.netlify.app)
- [Code: apps/fs-photography](https://github.com/Fileschool/filestack-use-cases/tree/main/apps/fs-photography)
- [Processing API docs](https://www.filestack.com/docs/api/processing/)
- [Get a free Filestack API key](https://www.filestack.com/signup-free/)

Happy coding.
