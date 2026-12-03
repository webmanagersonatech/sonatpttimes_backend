import { Router } from 'express';
import {
  getTodayAnniversaries,
  listAnniversaries,
  listAnniversariesAdmin,
  getAnniversary,
  createAnniversary,
  updateAnniversary,
  deleteAnniversary,
} from './controller';
import { protect } from '../../middlewares/auth';
import { uploadAnniversaryPhoto } from '../../middlewares/upload';

const router = Router();

// ---- PUBLIC (static paths first, before "/:id") ----
router.get('/today', getTodayAnniversaries);

// ---- ADMIN ----
router.get('/admin', protect, listAnniversariesAdmin);

// SEARCH / DATE RANGE (public)
router.get('/', listAnniversaries);

// CREATE (photo optional)
router.post('/', protect, uploadAnniversaryPhoto, createAnniversary);

// GET SINGLE
router.get('/:id', protect, getAnniversary);

// UPDATE (add/replace photo or removePhoto=true)
router.put('/:id', protect, uploadAnniversaryPhoto, updateAnniversary);

// DELETE
router.delete('/:id', protect, deleteAnniversary);

export default router;
