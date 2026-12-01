/**
 * Draws the "PROOF" mark that the watermark task lays over every proof. It is
 * made once per shoot in the browser, uploaded to Filestack, and referenced by
 * handle from then on; watermark composites one stored file over another.
 */
export function drawProofOverlay(studio: string): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 300;
  const ctx = canvas.getContext('2d');
  if (!ctx) return Promise.reject(new Error('Canvas is not available.'));

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = '700 150px Georgia, serif';
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.strokeText('PROOF', 450, 130);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.fillText('PROOF', 450, 130);

  ctx.font = '600 30px Helvetica, Arial, sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.fillText(studio.toUpperCase(), 450, 245);

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not draw the proof mark.'))), 'image/png'),
  );
}
