import type { IDemoSite } from '@repo/seo';

export const SITE: IDemoSite = {
  slug: 'image-transformations',
  name: 'Image transformations by URL',
  brand: 'Retouch',
  vertical: 'Image processing',
  title: 'Image Transformation API Demo',
  description:
    'Upload an image and resize, crop, rotate, filter and convert it with Filestack. Every change builds a CDN URL you can copy or save as a new file.',
  keywords: ['image transformation api', 'resize image by url', 'image cdn', 'convert image to webp', 'rounded corners image api', 'sepia filter api'],
  intro:
    'Retouch is a one-page image editor with no image code in it. The controls build a chain of Filestack processing tasks (rotate, flip, resize, a filter, rounded corners, a border, output), the CDN runs them and caches the result, and the page shows the URL task by task. Save a copy stores the result as a new file.',
  screenshot: '',
  screenshotAlt: 'Image transformation demo built on Filestack, with controls and the URL shown task by task',
  sourcePath: 'apps/fs-imagetransform',
  features: [
    { name: 'Resize and crop', task: 'resize=width:W,height:H,fit:crop', what: 'Any width, in the original shape or cropped to 1:1, 4:5 or 16:9.' },
    { name: 'Rotate and flip', task: 'rotate, flip, flop', what: 'Quarter turns, mirror and upside down.' },
    { name: 'Filters', task: 'monochrome, sepia, blur, sharpen, vignette', what: 'One look at a time, with a strength.' },
    { name: 'Frames', task: 'rounded_corners, border', what: 'Rounded corners and a white border.' },
    { name: 'Output', task: 'output=format:webp,quality:80', what: 'WebP, JPG or PNG, with a quality setting.' },
    { name: 'Save a copy', task: 'store', what: 'Stores the transformed image as a new file with its own handle.' },
  ],
  steps: [
    { name: 'Pick an image', text: 'A sample, or your own through the Filestack picker.' },
    { name: 'Move the controls', text: 'Each change builds a new task chain.' },
    { name: 'Copy or save', text: 'Copy the URL, or store the result as a new file.' },
  ],
  faq: [
    {
      question: 'Does Retouch process images in the browser?',
      answer: 'No. The page only builds URLs. Filestack runs the tasks on its CDN and caches each result.',
    },
    {
      question: 'Why does the preview wait before updating?',
      answer: 'Each distinct URL is a new transformation. The preview waits until the controls have been still for a moment, so dragging a slider makes one request instead of dozens.',
    },
    { question: 'Is Retouch a real product?', answer: 'No. It is a small demo of Filestack image transformations, running on the real API.' },
    { question: 'Can I see the code?', answer: 'Yes. It is in the filestack-use-cases repository on GitHub, under apps/fs-imagetransform.' },
  ],
  limits: [
    'One filter at a time.',
    'Uploaded images are not deleted by the demo.',
    'The demo assumes Security is off for the Filestack application.',
  ],
  pages: [{ path: '/', title: 'Image Transformation API Demo' }],
  themeColor: '#121417',
  gaId: 'G-MJNE1BRVN6',
};
