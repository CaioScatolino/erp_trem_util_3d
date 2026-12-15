import multer from 'multer';
import path from 'path';
import { AppError } from '../utils/appError';

const memoryStorage = multer.memoryStorage();

export const uploadThreeMf = multer({
  storage: memoryStorage,
  limits: {
    fileSize: 100 * 1024 * 1024, // 100 MB for sliced .gcode.3mf files
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const isThreeMf = ext === '.3mf' || file.originalname.toLowerCase().endsWith('.gcode.3mf');
    if (!isThreeMf) {
      cb(new AppError('Arquivo inválido. Envie um arquivo .3mf ou .gcode.3mf', 400, 'INVALID_FILE_TYPE'));
      return;
    }
    cb(null, true);
  },
});

export const uploadImage = multer({
  storage: memoryStorage,
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    const allowed = ['.png', '.jpg', '.jpeg', '.webp'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowed.includes(ext)) {
      cb(new AppError('Imagem inválida. Use PNG, JPG ou WEBP', 400, 'INVALID_FILE_TYPE'));
      return;
    }
    cb(null, true);
  },
});
