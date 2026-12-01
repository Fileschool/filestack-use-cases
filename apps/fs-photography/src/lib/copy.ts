export const BRAND = {
  name: 'Shutterline',
  legal: 'Shutterline Studio',
  tagline: 'School & event photography',
  nav: ['School portraits', 'Events', 'Pricing', 'For schools'],

  hero: {
    eyebrow: 'Galleries the same week',
    headline: 'Every family gets their photos. Only the photos they should.',
    sub: 'We photograph school days, sports days and family events, then deliver a private gallery to each household. Children whose parents said no to photos are blurred before anything leaves the studio, except in their own family’s copies.',
    primaryCta: 'Open the studio',
    galleryCta: 'Find your gallery',
  },

  how: {
    title: 'From the shoot to your inbox',
    steps: [
      {
        title: 'We upload the whole shoot',
        body: 'Straight from the card, the same evening. Nothing is resized or exported by hand.',
      },
      {
        title: 'We find every face',
        body: 'Each photo is checked for faces, and every face is matched to a family on the consent list.',
      },
      {
        title: 'We blur who must not be shown',
        body: 'A child without photo consent is blurred in every copy except the ones that go to their own family.',
      },
      {
        title: 'You get one link and one download',
        body: 'Watermarked proofs to choose from, headshots of your child, and the full set in a single zip.',
      },
    ],
  },

  stats: [
    { value: '3 days', label: 'From shoot to gallery' },
    { value: '0', label: 'Unconsented faces published' },
    { value: '1 zip', label: 'Per family, every photo' },
  ],

  gallery: {
    title: 'Looking for your photos?',
    body: 'Your gallery code is on the card your child brought home. It looks like OKA-2741.',
  },

  studio: {
    title: 'The studio',
    body: 'Where the photographer reviews faces, sets consent and publishes galleries. Open it to see how a shoot is processed.',
    cta: 'Open the studio',
  },

  filestack: {
    features: 'detect_faces · crop_faces · blur_faces · watermark · collage · zip',
    blurb:
      'Uploads, face detection, blurring, headshots, proof watermarks, contact sheets and family downloads all run on Filestack. There is no image processing code in this app.',
    chain:
      'detect_faces finds and numbers the faces. blur_faces hides the children without consent, and each blurred copy is stored as its own file. crop_faces cuts headshots, watermark marks proofs, collage builds the contact sheet and zip bundles a family’s photos.',
  },
} as const;
