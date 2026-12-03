import { Router } from 'express';
import {
  getTodayBirthdays,
  listBirthdays,
  listBirthdaysAdmin,
  getBirthday,
  createBirthday,
  updateBirthday,
  deleteBirthday,
} from './controller';
import { protect } from '../../middlewares/auth';
import { uploadBirthdayFile } from '../../middlewares/upload';

const router = Router();

// ---- PUBLIC (static paths first, before "/:id") ----
router.get('/today', getTodayBirthdays);

// ---- ADMIN ----
router.get('/admin', protect, listBirthdaysAdmin);

// SEARCH / DATE RANGE (public)
router.get('/', listBirthdays);

// CREATE
router.post('/', protect, uploadBirthdayFile, createBirthday);

// GET SINGLE
router.get('/:id', protect, getBirthday);

// UPDATE
router.put('/:id', protect, uploadBirthdayFile, updateBirthday);

// DELETE
router.delete('/:id', protect, deleteBirthday);

export default router;
