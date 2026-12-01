import type { IDemoSite } from '@repo/seo';

/** Everything search engines and answer engines are told about this demo. */
export const SITE: IDemoSite = {
  slug: 'photography',
  name: 'Event and school photo galleries with face blurring',
  brand: 'Shutterline',
  vertical: 'Events and photography',
  title: 'School Photo Gallery Demo with Face Blurring',
  description:
    'An event and school photo gallery built on Filestack. Faces are detected and numbered, children without consent are blurred, and families get one zip.',
  keywords: [
    'school photo gallery software',
    'blur faces API',
    'face detection API',
    'photo consent blurring',
    'event photography gallery',
    'watermark proofs',
    'photo contact sheet',
    'zip download API',
  ],
  intro:
    'A photographer uploads a whole shoot. detect_faces numbers every face, and the photographer says whose child each one is. Children whose families did not give photo consent are blurred with blur_faces, and each blurred version is stored as its own file. crop_faces cuts headshots, watermark marks the proofs, collage builds a contact sheet, and zip bundles a family’s photos into one download.',
  screenshot: '',
  screenshotAlt: 'School photo gallery demo built on Filestack, with numbered faces and a blurred child',
  sourcePath: 'apps/fs-photography',
  features: [
    { name: 'Face detection', task: 'detect_faces=export:true', what: 'Returns every face as a numbered box, as JSON.' },
    { name: 'Face blurring', task: 'blur_faces=faces:[…]', what: 'Blurs the chosen faces by number and nothing else.' },
    { name: 'Headshots', task: 'crop_faces=faces:N,mode:thumb', what: 'Cuts a framed portrait of one face out of a group photo.' },
    { name: 'Proof watermark', task: 'watermark=file:…', what: 'Lays a stored PROOF mark over every proof.' },
    { name: 'Contact sheet', task: 'collage=files:[…]', what: 'Combines many photos into one sheet.' },
    { name: 'Family download', task: 'zip/[…]', what: 'Bundles a family’s photos into a single zip.' },
  ],
  steps: [
    { name: 'Upload the shoot', text: 'The photographer adds every photo through the Filestack picker.' },
    { name: 'Detect faces', text: 'detect_faces returns the faces in each photo as numbered boxes.' },
    { name: 'Match faces to families', text: 'Each face is assigned to a family; families without consent are flagged.' },
    { name: 'Publish', text: 'Blurred release copies are stored, and each family gets proofs, headshots and a zip.' },
  ],
  faq: [
    {
      question: 'How does the demo decide which faces to blur?',
      answer:
        'detect_faces numbers every face in a photo. The photographer assigns each face to a family, and any face belonging to a family without photo consent is blurred with blur_faces in every copy except the ones delivered to that family.',
    },
    {
      question: 'Why are blurred photos stored as new files?',
      answer:
        'A blurred version that only exists as a URL is one edit away from the original. Storing it gives it its own handle, so the zip, the contact sheet and the gallery all point at a file that has no unblurred pixels in it.',
    },
    {
      question: 'Does Filestack recognise who is in a photo?',
      answer:
        'No. detect_faces finds faces and gives their positions; it does not identify people. In this demo the photographer says whose child each face is.',
    },
    {
      question: 'Is Shutterline a real company or a Filestack customer?',
      answer:
        'Shutterline is a fictional company, created to show how Filestack works for event and school photography. The studio, families and figures are invented, and the demo runs on the real Filestack API.',
    },
    {
      question: 'Can I see the code behind the Shutterline demo?',
      answer:
        'Yes. Shutterline is open source on GitHub in the filestack-use-cases repository, under apps/fs-photography. It is a Next.js app with the face review screen, the release copies and the family gallery.',
    },
  ],
  limits: [
    'Faces are matched to families by the photographer; nothing is identified automatically.',
    'Faces that are not assigned to a family are not blurred, so every face has to be reviewed.',
    'Release copies are stored at 1600 pixels wide, the size the face tasks run at.',
    'Downloads are not behind a payment step, as they would be in a real gallery.',
    'The demo assumes Security is off for the Filestack application; signed URLs are not built.',
  ],
  pages: [
    { path: '/', title: 'School Photo Gallery Demo with Face Blurring' },
    {
      path: '/demo',
      title: 'Review Faces and Publish a School Photo Shoot',
      description:
        'Detect faces in a school event shoot, match them to families, blur children without consent and publish watermarked galleries with Filestack.',
    },
  ],
  themeColor: '#16130f',
};
