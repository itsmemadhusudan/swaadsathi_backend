// routes/paymentRoutes.js
import express from 'express';
import protect from '../middleware/authMiddleware.js';
import {
  initiateKhalti,
  verifyKhalti,
  khaltiReturn,
} from '../controllers/paymentController.js';

const router = express.Router();
router.post('/khalti/initiate', protect, initiateKhalti);
router.post('/khalti/verify',   protect, verifyKhalti);
router.get('/khalti/return', khaltiReturn);
export default router;
