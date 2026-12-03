import path from 'path';
import fs from 'fs';

export const UPLOAD_ROOT = path.join(process.cwd(), 'uploads');
export const CIRCULAR_DIR = path.join(UPLOAD_ROOT, 'circulars');
export const ATTACHMENT_DIR = path.join(UPLOAD_ROOT, 'circulars', 'attachments');
export const BIRTHDAY_DIR = path.join(UPLOAD_ROOT, 'birthday-wishes');
export const ANNIVERSARY_DIR = path.join(UPLOAD_ROOT, 'work-anniversaries');

[CIRCULAR_DIR, ATTACHMENT_DIR, BIRTHDAY_DIR, ANNIVERSARY_DIR].forEach((dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

/** Delete a stored file. Never throws and never escapes the given directory. */
export const removeFile = (dir: string, filename?: string | null) => {
  if (!filename) return;
  const target = path.join(dir, path.basename(filename));
  try {
    if (fs.existsSync(target) && fs.statSync(target).isFile()) fs.unlinkSync(target);
  } catch (err) {
    console.error('Failed to remove file', target, err);
  }
};
