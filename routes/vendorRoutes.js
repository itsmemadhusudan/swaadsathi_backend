// routes/vendorRoutes.js
import express from 'express';
import multer from 'multer';
import path from 'path';
import protect from '../middleware/authMiddleware.js';
import {
  getVendorProfile,
  updateVendorProfile,
  getVendorProducts,
  getVendorOrders
} from '../controllers/vendorController.js';
import {
  submitVendorKyc,
  getMyKyc,
} from '../controllers/vendorKycController.js';

const router = express.Router();
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, path.join(process.cwd(), 'uploads')),
  filename: (_req, file, cb) =>
    cb(null, Date.now() + '-' + file.originalname.replace(/\s+/g, '_')),
});
const upload = multer({ storage, limits: { fileSize: 20 * 1024 * 1024 } });
router.get('/profile', protect, getVendorProfile);
router.put('/profile', protect, upload.single('image'), updateVendorProfile);
router.get('/products', protect, getVendorProducts);
router.get('/orders', protect, getVendorOrders);
router.post(
  '/kyc',
  protect,
  upload.fields([
    { name: 'photo', maxCount: 1 },
    { name: 'citizenship', maxCount: 1 },
  ]),
  submitVendorKyc
);
router.get('/kyc/me', protect, getMyKyc);
export default router;
