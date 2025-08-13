// routes/authRoutes.js
import { Router } from 'express';
import { register, login, getProfile, updateProfile } from '../controllers/authController.js';
const router = Router();
router.post('/register', register);
router.post('/login', login);
export default router;
