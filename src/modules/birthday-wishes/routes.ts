import { Router } from 'express';
import {
  getTodayWishes,
  listWishes,
  listWishesAdmin,
  getWish,
  createWish,
  updateWish,
  deleteWish,
} from './controller';
import { protect } from '../../middlewares/auth';
import { uploadCakePhoto } from '../../middlewares/upload';

const router = Router();

// ---- PUBLIC (static paths first, before "/:id") ----
router.get('/today', getTodayWishes);

// ---- ADMIN ----
router.get('/admin', protect, listWishesAdmin);

// SEARCH / DATE RANGE (public)
router.get('/', listWishes);

// CREATE (cakePhoto optional)
router.post('/', protect, uploadCakePhoto, createWish);

// GET SINGLE
router.get('/:id', protect, getWish);

// UPDATE (add/replace photo or removePhoto=true)
router.put('/:id', protect, uploadCakePhoto, updateWish);

// DELETE
router.delete('/:id', protect, deleteWish);

export default router;
