import type { IDemoSite } from '@repo/seo';

export const SITE: IDemoSite = {
  slug: 'photo-book',
  name: 'Photo book builder with print quality checks',
  brand: 'Foliobound',
  vertical: 'Print and personalised products',
  title: 'Photo Book Builder Demo With Print Checks',
  description:
    'A photo book builder on Filestack. It flags photos too small to print at 300 dpi, upscales them, lays out pages with collage and builds a print-ready PDF.',
  keywords: [
    'photo book builder',
    'print on demand photo book',
    'image dpi check',
    'upscale image api',
    'image collage api',
    'create pdf from images api',
    'print ready pdf',
  ],
  intro:
    'Foliobound is a fictional photo book printer. Photos are uploaded at full size with the Filestack picker and measured with imagesize, and each one is checked against the page it will fill at 300 dpi. Photos that fall short can be upscaled, which stores a copy at twice the resolution. Pages are rendered by the Filestack CDN at print size, one photo cropped to the page or several laid out with collage, then stored and joined into one PDF with pdfcreate.',
  screenshot: '',
  screenshotAlt: 'Photo book builder built on Filestack, flagging a photo that is too small to print',
  sourcePath: 'apps/fs-photobook',
  features: [
    { name: 'Uploads', task: 'File Picker', what: 'Full-size photos from the device, Google Drive or a link.' },
    { name: 'Print check', task: 'imagesize', what: 'Measures each photo and works out its print resolution on the page.' },
    { name: 'Rescue', task: 'upscale', what: 'Doubles the resolution of a photo that is too small, as a new file.' },
    { name: 'Layout', task: 'resize + collage', what: 'Renders each page at exact print size.' },
    { name: 'Print file', task: 'pdfcreate', what: 'Joins the stored pages into one PDF.' },
  ],
  steps: [
    { name: 'Add photos', text: 'Upload the photos for the book, at full size.' },
    { name: 'Check print quality', text: 'Each photo shows its print resolution for the chosen size and layout.' },
    { name: 'Fix small photos', text: 'Upscale the ones that would print soft.' },
    { name: 'Download the PDF', text: 'Pages are rendered, stored and joined into a print-ready PDF.' },
  ],
  faq: [
    {
      question: 'How does the app decide a photo is too small?',
      answer:
        'It reads the photo’s pixel size with imagesize and divides it by the size of the space it will fill on the page, in inches. Below 300 pixels per inch it prints a little soft, and below 200 the app warns that it is too small.',
    },
    {
      question: 'Why not resize photos in the browser before uploading?',
      answer: 'Shrinking a photo in the browser throws away the pixels a print needs. The picker uploads full-size files, and every resize happens later, at the exact print size.',
    },
    {
      question: 'Is Foliobound a real printer?',
      answer: 'No. Foliobound is fictional, created to show how Filestack works for print products. It runs on the real Filestack API.',
    },
    {
      question: 'Can I see the code behind the Foliobound demo?',
      answer: 'Yes. It is in the filestack-use-cases repository on GitHub, under apps/fs-photobook.',
    },
  ],
  limits: [
    'The print check is per cell: with several photos per page, collage decides the exact cell sizes, so the dpi shown is an estimate.',
    'There is no colour management or bleed; a real printer would ask for both.',
    'The draft is kept in this browser’s local storage, and there are no accounts or orders.',
    'Sample photos are from Unsplash, copied into Filestack when added.',
  ],
  pages: [{ path: '/', title: 'Photo Book Builder Demo With Print Checks' }],
  themeColor: '#2b1d14',
  gaId: 'G-37TD9X36X6',
};
