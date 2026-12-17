export const BRAND = {
  name: 'Halden Health',
  legal: 'Halden Health',
  tagline: 'Family practice · Check-in',
  filestack: {
    features: 'Picker · detect_faces · partial_pixelate · output strip · ocr (signed)',
    blurb:
      'Halden Health is a fictional clinic built to show Filestack for patient intake. Uploads, face detection, pixelation and storage are real Filestack calls. Use the sample files, not real documents.',
    chain:
      'The picker uploads from the patient’s phone or computer. The server counts faces on the ID with detect_faces, pixelates padded face boxes on clinical photos with partial_pixelate, strips EXIF data, and stores that safe copy. With an app secret, doc_detection and ocr read the insurance card under a signed policy.',
  },
};
