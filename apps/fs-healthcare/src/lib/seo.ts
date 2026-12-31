import type { IDemoSite } from '@repo/seo';

export const SITE: IDemoSite = {
  slug: 'healthcare',
  name: 'Patient intake with insurance card capture and photo de-identification',
  brand: 'Halden Health',
  vertical: 'Healthcare',
  title: 'Patient Intake Demo With Photo De-identification',
  description:
    'A clinic check-in built on Filestack. Patients photograph their insurance card and ID, and faces in clinical photos are pixelated before staff see them.',
  keywords: [
    'patient intake software',
    'insurance card capture',
    'insurance card ocr',
    'de-identify patient photos',
    'pixelate faces api',
    'healthcare file upload',
    'telemedicine photo upload',
  ],
  intro:
    'Halden Health is a fictional clinic check-in. A patient uploads a photo of their insurance card and ID with the Filestack picker, and can add photos of the problem. The server counts faces on the ID with detect_faces, finds faces in clinical photos and pixelates padded boxes around them with partial_pixelate, strips EXIF data, and stores that copy as a new file, so staff never open the original. Staff can hide any other region by dragging a box. With an app secret set, doc_detection and ocr read the member ID and group number from the card under a signed policy.',
  screenshot: '',
  screenshotAlt: 'Patient intake demo built on Filestack, showing a check-in with a pixelated clinical photo',
  sourcePath: 'apps/fs-healthcare',
  features: [
    { name: 'Uploads', task: 'File Picker', what: 'Photos from the patient’s camera or files, resized to 2000 px in the browser.' },
    { name: 'ID check', task: 'detect_faces', what: 'Counts the faces on the photo ID.' },
    { name: 'Face hiding', task: 'detect_faces + partial_pixelate', what: 'Pixelates a padded box around every face in a clinical photo.' },
    { name: 'Metadata', task: 'output=strip', what: 'Removes GPS and device data from the copy staff see.' },
    { name: 'Card reading', task: 'doc_detection + ocr (signed)', what: 'Reads the member ID and group number, when the app secret is set.' },
  ],
  steps: [
    { name: 'Check in', text: 'The patient enters their details and photographs their insurance card and ID.' },
    { name: 'Add photos', text: 'Optional photos of the problem, with faces hidden by default.' },
    { name: 'Safe copies', text: 'The server pixelates faces, strips metadata and stores a new copy.' },
    { name: 'Front desk', text: 'Staff see the check-in, hide anything else by dragging a box, and mark it checked in.' },
  ],
  faq: [
    {
      question: 'Why not use pixelate_faces directly?',
      answer:
        'In our test, pixelate_faces covered the middle of a face and left the chin, mouth and one eye visible. detect_faces returned the whole face, so the app pads each detected box by 25% and pixelates it with partial_pixelate.',
    },
    {
      question: 'Why store a new copy instead of pixelating in the URL?',
      answer:
        'A processing URL contains the original handle, and anyone who sees it can remove the tasks and load the original. Storing the pixelated version as its own file means the front desk only ever has the safe copy’s handle.',
    },
    {
      question: 'Is Halden Health a real clinic?',
      answer: 'No. Halden Health is fictional, created to show how Filestack works for patient intake. It runs on the real Filestack API. It is not a HIPAA-compliant system.',
    },
    {
      question: 'Can I see the code behind the Halden Health demo?',
      answer: 'Yes. It is in the filestack-use-cases repository on GitHub, under apps/fs-healthcare.',
    },
  ],
  limits: [
    'This is a demo, not a compliant medical system: there are no staff accounts, audit log or business associate agreement.',
    'Insurance card reading needs FILESTACK_APP_SECRET, because ocr and doc_detection reject unsigned requests.',
    'Original uploads stay in Filestack storage; deleting them needs a signed policy.',
    'Check-ins are hidden and removed from the database after 24 hours.',
    'The sample card and ID are fictional; the photos are from Unsplash.',
  ],
  pages: [{ path: '/', title: 'Patient Intake Demo With Photo De-identification' }],
  themeColor: '#0e3b33',
  gaId: 'G-7NJHGXEXX9',
};
