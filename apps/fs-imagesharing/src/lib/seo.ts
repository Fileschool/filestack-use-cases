import type { IDemoSite } from '@repo/seo';

export const SITE: IDemoSite = {
  slug: 'image-sharing',
  name: 'Public image sharing board with expiring uploads',
  brand: 'Corkboard',
  vertical: 'User-generated content',
  title: 'Image Sharing Board Demo with Expiring Uploads',
  description:
    'A public photo board built on Filestack. Visitors post without an account, location data is stripped, and every upload is deleted after 48 hours.',
  keywords: [
    'image sharing app',
    'photo sharing board',
    'remove exif metadata api',
    'expiring uploads',
    'delete file api',
    'masonry image grid',
    'user generated content uploads',
  ],
  intro:
    'Anyone can pin a photo to Corkboard without signing in. The Filestack picker uploads it from the browser, the server stores a copy with its EXIF data removed (rotate=deg:exif, then output=strip:true), reads its size with imagesize so the grid can reserve space, and deletes the original. Every tile is a resized WebP from the Filestack CDN. After 48 hours a signed remove call deletes the file from storage.',
  screenshot: '',
  screenshotAlt: 'Public image sharing board built on Filestack, with a masonry grid of photos',
  sourcePath: 'apps/fs-imagesharing',
  features: [
    { name: 'Uploads', task: 'File Picker', what: 'Sends the photo from the browser to Filestack, shrunk to 2400 px first.' },
    { name: 'Metadata stripping', task: 'rotate=deg:exif/output=strip:true', what: 'Removes GPS and camera data from the copy that goes on the board.' },
    { name: 'Image size', task: 'imagesize', what: 'Returns width and height so the grid reserves space before the photo loads.' },
    { name: 'Delivery', task: 'resize + output=format:webp', what: 'Serves each tile at the width the browser asks for.' },
    { name: 'Expiry', task: 'DELETE /api/file (signed)', what: 'Deletes every visitor photo from storage after 48 hours.' },
  ],
  steps: [
    { name: 'Pick a photo', text: 'The Filestack picker uploads it straight from the browser.' },
    { name: 'Add a caption', text: 'An optional caption and name, then post.' },
    { name: 'Clean copy', text: 'The server stores a copy without EXIF data and deletes the original.' },
    { name: 'Gone in 48 hours', text: 'A sweep deletes the file from Filestack and the board after 48 hours.' },
  ],
  faq: [
    {
      question: 'Why store a new copy instead of stripping metadata in the URL?',
      answer:
        'A processing URL contains the original handle. Anyone can remove the tasks from the URL and download the original, GPS data included. Storing a cleaned copy and deleting the original means the file with location data no longer exists.',
    },
    {
      question: 'How are photos deleted after 48 hours?',
      answer:
        'Each visitor photo is saved with an expiry time. Expired photos are hidden from the board straight away, and a sweep deletes them from Filestack storage with a remove call signed by the app secret on the server.',
    },
    {
      question: 'Is Corkboard a real product?',
      answer:
        'No. Corkboard is a fictional board, created to show how Filestack works for user-generated images. It runs on the real Filestack API.',
    },
    {
      question: 'Can I see the code behind the Corkboard demo?',
      answer: 'Yes. It is in the filestack-use-cases repository on GitHub, under apps/fs-imagesharing.',
    },
  ],
  limits: [
    'There is no moderation: anything posted is public until it expires or its poster removes it.',
    'Without FILESTACK_APP_SECRET, expired photos leave the board but stay in Filestack storage.',
    'Only the browser that posted a photo can take it down early.',
    'The demo assumes Security is off for the Filestack application.',
    'The sample photos are from Unsplash, copied into Filestack on first run.',
  ],
  pages: [{ path: '/', title: 'Image Sharing Board Demo with Expiring Uploads' }],
  themeColor: '#17120e',
  gaId: 'G-H9K2ZBZRFL',
};
