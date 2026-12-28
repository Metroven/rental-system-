/** Makes a photo small before it is uploaded, so phones use less data. Falls back to the original file. */
export async function shrink(file: File, max = 2048, quality = 0.9): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.fillStyle = '#fff'; // JPEG has no transparency
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', quality));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' });
  } catch {
    return file;
  }
}

/** Asks Cloudinary for a smaller copy of a stored photo. Other links are returned unchanged. */
export function sized(url: string, width: number, extra = 'f_auto,q_auto,c_limit') {
  if (!url.startsWith('https://res.cloudinary.com/')) return url;
  return url.replace('/image/upload/', `/image/upload/${extra},w_${width}/`);
}

/**
 * House photos, automatically improved by Cloudinary: better colour and light, then sharpened.
 * The stored original is never changed.
 */
export function enhanced(url: string, width: number) {
  if (!url.startsWith('https://res.cloudinary.com/')) return url;
  return url.replace('/image/upload/', `/image/upload/c_limit,w_${width}/e_improve/e_sharpen:60/f_auto,q_auto:good/`);
}
