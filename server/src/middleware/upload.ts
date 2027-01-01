import multer from 'multer';
import { AppError } from '../utils/AppError';

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 8, fields: 10, fieldSize: 10 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (/^image\/(jpeg|png|webp)$/.test(file.mimetype)) return cb(null, true);
    cb(new AppError(400, 'Only JPG, PNG or WEBP images up to 5 MB are allowed'));
  },
});
