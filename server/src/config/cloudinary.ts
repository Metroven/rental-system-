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

export function uploadBuffer(buffer: Buffer, folder: string): Promise<string> {
  if (!configured) {
    throw new AppError(500, 'Image upload is not configured. Set the CLOUDINARY_* variables.');
  }
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream({ folder }, (err, result) => {
      if (err || !result) return reject(err ?? new Error('Upload failed'));
      resolve(result.secure_url);
    });
    stream.end(buffer);
  });
}
