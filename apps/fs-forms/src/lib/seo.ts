import type { IDemoSite } from '@repo/seo';

export const SITE: IDemoSite = {
  slug: 'forms',
  name: 'Form builder with file uploads',
  brand: 'Stack Forms',
  vertical: 'Forms and data collection',
  title: 'Form Builder With File Uploads Demo',
  description:
    'A form builder built on Filestack. Create a form, share its link, and every response arrives with its photos or documents, previewed and ready to download.',
  keywords: [
    'form builder with file upload',
    'file upload form',
    'collect files from customers',
    'image upload form',
    'form responses with attachments',
    'shareable form link',
    'filestack picker',
  ],
  intro:
    'Stack Forms lets anyone build a form, share it by link and read the responses. Every form ends with a file input. The Filestack picker uploads each file from the respondent’s browser, and the server checks every handle with Filestack’s file metadata before saving the response, so the name, type and size on the response page are Filestack’s, not the browser’s. Images are measured with imagesize and shown as resized WebP; PDFs show their first page; a zip task bundles a response’s files into one download.',
  screenshot: '',
  screenshotAlt: 'Form builder with file uploads built on Filestack, showing a response with an attached photo',
  sourcePath: 'apps/fs-forms',
  features: [
    { name: 'Uploads', task: 'File Picker', what: 'Sends each file from the respondent’s browser, with the form’s own type and count limits.' },
    { name: 'File checks', task: 'File API metadata', what: 'Confirms each handle is a fresh upload and reads its real name, type and size.' },
    { name: 'Image size', task: 'imagesize', what: 'Records the pixel size of every image that arrives.' },
    { name: 'Previews', task: 'resize + output', what: 'Thumbnails and large previews for images, and the first page of a PDF.' },
    { name: 'Downloads', task: 'zip', what: 'Bundles all of a response’s files into one zip.' },
  ],
  steps: [
    { name: 'Build the form', text: 'Add questions, then set what the file input accepts and how many files it takes.' },
    { name: 'Share the link', text: 'Copy the form’s link and send it to the people who should fill it in.' },
    { name: 'Collect files', text: 'Respondents answer and upload through the Filestack picker.' },
    { name: 'Review responses', text: 'Each response has its own page with the answers and previews of every file.' },
  ],
  faq: [
    {
      question: 'Why check every file with Filestack when the form is submitted?',
      answer:
        'The browser sends a list of handles, and anyone can edit that list. The server asks Filestack for each file’s metadata, rejects files that were not uploaded in the last 30 minutes or are already attached to another response, and saves the name, type and size Filestack reports.',
    },
    {
      question: 'How are PDF attachments previewed?',
      answer:
        'The response page asks the Filestack CDN to render the first page of the PDF as an image with output=format:jpg,page:1, then resizes it. Nothing is converted on the app’s own server.',
    },
    {
      question: 'Is Stack Forms a real product?',
      answer: 'No. Stack Forms is a fictional form builder, created to show how Filestack works for collecting files. It runs on the real Filestack API.',
    },
    {
      question: 'Can I see the code behind the Stack Forms demo?',
      answer: 'Yes. It is in the filestack-use-cases repository on GitHub, under apps/fs-forms.',
    },
  ],
  limits: [
    'There are no accounts: the browser that creates a form is the only one that can read its responses.',
    'Deleting a form removes its responses from the database, but the files stay in Filestack storage unless an app secret is set up to sign deletes.',
    'Files are public to anyone who has their URL, because the demo assumes Security is off for the Filestack application.',
    'The sample form’s photos are from Unsplash.',
  ],
  pages: [
    { path: '/', title: 'Form Builder With File Uploads Demo' },
    { path: '/new', title: 'Create a Form With a File Upload' },
  ],
  themeColor: '#14161f',
  gaId: 'G-HESDT9GN2G',
};
