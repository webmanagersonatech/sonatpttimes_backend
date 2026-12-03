import multer from 'multer';
import path from 'path';
import { Request, Response, NextFunction, RequestHandler } from 'express';
import { ANNIVERSARY_DIR, ATTACHMENT_DIR, BIRTHDAY_DIR, CIRCULAR_DIR } from '../config/uploads';

const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25 MB

const DOCUMENT_EXT = ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx'];
const IMAGE_EXT = ['.jpg', '.jpeg', '.png', '.webp', '.jfif'];

const makeUploader = (resolveDir: (fieldname: string) => string, allowedExt: string[]) =>
  multer({
    storage: multer.diskStorage({
      destination: (req, file, cb) => cb(null, resolveDir(file.fieldname)),
      filename: (req, file, cb) => {
        const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
        cb(null, `${file.fieldname}-${unique}${path.extname(file.originalname).toLowerCase()}`);
      },
    }),
    fileFilter: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      if (allowedExt.includes(ext)) return cb(null, true);
      cb(new Error(`File type "${ext || 'unknown'}" is not allowed`));
    },
    limits: { fileSize: MAX_FILE_SIZE },
  });

/** Turns multer errors into a clean 400 JSON response. */
const safe =
  (mw: RequestHandler): RequestHandler =>
  (req: Request, res: Response, next: NextFunction) =>
    mw(req, res, (err?: any) => {
      if (err) {
        const message =
          err.code === 'LIMIT_FILE_SIZE'
            ? 'File is too large (max 25 MB)'
            : err.message || 'File upload failed';
        return res.status(400).json({ success: false, message });
      }
      next();
    });

const circularUploader = makeUploader(
  (field) => (field === 'attachments' ? ATTACHMENT_DIR : CIRCULAR_DIR),
  [...DOCUMENT_EXT, ...IMAGE_EXT]
);

const birthdayUploader = makeUploader(() => BIRTHDAY_DIR, IMAGE_EXT);
const anniversaryUploader = makeUploader(() => ANNIVERSARY_DIR, IMAGE_EXT);

// POST/PUT /circular  -> circularFile (1) + attachments (up to 10)
export const uploadCircularFiles = safe(
  circularUploader.fields([
    { name: 'circularFile', maxCount: 1 },
    { name: 'attachments', maxCount: 10 },
  ])
);

// POST /circular/:id/attachments -> attachments (up to 10)
export const uploadAttachments = safe(circularUploader.array('attachments', 10));

// POST/PUT /birthday-wishes -> cakePhoto (1, optional, images only)
export const uploadCakePhoto = safe(birthdayUploader.single('cakePhoto'));

// POST/PUT /work-anniversaries -> photo (1, optional, images only)
export const uploadAnniversaryPhoto = safe(anniversaryUploader.single('photo'));
