import { Router } from 'express';
import { register, login, getProfile, updateProfile, deleteAccount } from './auth.controller';
import { protect } from '../../middlewares/auth';

const router = Router();

router.post('/login', login);
router.post('/register', protect, register);
router.get('/profile', protect, getProfile);
router.put('/update-profile', protect, updateProfile);
router.delete('/me', protect, deleteAccount);

export default router;
