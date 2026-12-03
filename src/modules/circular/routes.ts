import { Router } from 'express';
import {
  getLatestCirculars,
  listCirculars,
  getArchive,
  getArchiveYears,
  listCircularsAdmin,
  getCircular,
  createCircular,
  updateCircular,
  deleteCircular,
  addAttachments,
  deleteAttachment,
} from './controller';
import { protect } from '../../middlewares/auth';
import { uploadAttachments, uploadCircularFiles } from '../../middlewares/upload';

const router = Router();

// ---- PUBLIC (static paths first, before "/:id") ----
router.get('/latest', getLatestCirculars);
router.get('/archive/years', getArchiveYears);
router.get('/archive', getArchive);

// ---- ADMIN ----
router.get('/admin', protect, listCircularsAdmin);

// SEARCH / DATE RANGE (public)
router.get('/', listCirculars);

// CREATE CIRCULAR (circularFile + attachments)
router.post('/', protect, uploadCircularFiles, createCircular);

// GET SINGLE CIRCULAR
router.get('/:id', protect, getCircular);

// UPDATE CIRCULAR
router.put('/:id', protect, uploadCircularFiles, updateCircular);

// DELETE CIRCULAR
router.delete('/:id', protect, deleteCircular);

// ATTACHMENTS
router.post('/:id/attachments', protect, uploadAttachments, addAttachments);
router.delete('/:id/attachments/:attachmentId', protect, deleteAttachment);

export default router;
