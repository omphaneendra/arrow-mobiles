/**
 * Compresses a data URL image using an offscreen <canvas>
 * so photos stay small enough for single-phone localStorage.
 * Defaults: max width 800px, JPEG quality 0.65.
 */
export function compressImageDataUrl(dataUrl, maxWidth = 800, quality = 0.65) {
  return new Promise((resolve, reject) => {
    if (!dataUrl || typeof dataUrl !== 'string') {
      resolve('');
      return;
    }

    const img = new Image();
    img.onload = () => {
      try {
        const ratio = img.width > maxWidth ? maxWidth / img.width : 1;
        const targetWidth = Math.max(1, Math.round(img.width * ratio));
        const targetHeight = Math.max(1, Math.round(img.height * ratio));

        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, targetWidth, targetHeight);
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

        const compressed = canvas.toDataURL('image/jpeg', quality);
        resolve(compressed);
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => reject(new Error('Failed to load image for compression'));
    img.src = dataUrl;
  });
}

export function getDataUrlSizeKB(dataUrl) {
  if (!dataUrl) return 0;
  const base64Part = dataUrl.split(',')[1] || '';
  return Math.round((base64Part.length * 0.75) / 1024);
}
