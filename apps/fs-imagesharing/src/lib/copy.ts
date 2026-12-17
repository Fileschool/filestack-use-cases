export const BRAND = {
  name: 'Corkboard',
  legal: 'Corkboard',
  tagline: 'Pin a photo. It’s gone in 48 hours.',
  hero: {
    headline: 'Pin a photo for everyone to see.',
    sub: 'No account. Pick a photo, add a caption, and it lands on the board for everyone. Anything you post comes down on its own after 48 hours.',
  },
  rules: [
    'Photos you post are public and come down after 48 hours.',
    'Location and camera data are stripped before anyone sees them.',
    'You can take your own photo down early from this browser.',
  ],
  filestack: {
    features: 'Picker · output strip · resize · output · imagesize · delete',
    blurb:
      'Corkboard is a fictional board built to show Filestack for user-generated images. Uploads, storage, processing and deletion are real Filestack calls.',
    chain:
      'The picker uploads from the browser. The server stores a copy with EXIF stripped, reads its size with imagesize, and deletes the original. Every tile is a resized WebP from the CDN, and after 48 hours a signed remove call deletes the file.',
  },
};
