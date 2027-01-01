import { v2 as cloudinary } from 'cloudinary';
import { env } from './env';
import { AppError } from '../utils/AppError';

const configured = Boolean(
  env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET,
);

if (configured) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

/** The browser's stated file type can be faked, so look at the first bytes too. */
export const isImage = (b: Buffer) =>
  (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) // JPEG
  || b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) // PNG
  || (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP');

export function uploadBuffer(buffer: Buffer, folder: string): Promise<string> {
  if (!configured) {
    throw new AppError(500, 'Image upload is not configured. Set the CLOUDINARY_* variables.');
  }
  if (!isImage(buffer)) throw new AppError(400, 'That file is not a JPG, PNG or WEBP photo');
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream({ folder, allowed_formats: ['jpg', 'png', 'webp'] }, (err, result) => {
      if (err || !result) return reject(err ?? new Error('Upload failed'));
      resolve(result.secure_url);
    });
    stream.end(buffer);
  });
}

/** Deletes an uploaded photo from Cloudinary. Other URLs (e.g. seed photos) are ignored. */
export async function deleteByUrl(url: string): Promise<void> {
  const match = url.match(/^https:\/\/res\.cloudinary\.com\/.+\/upload\/(?:v\d+\/)?(taggi\/.+)\.\w+$/);
  if (!configured || !match) return;
  try {
    await cloudinary.uploader.destroy(match[1], { invalidate: true });
  } catch (err) {
    console.error('Could not delete photo from Cloudinary', err);
  }
}
