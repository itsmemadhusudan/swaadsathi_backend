// routes/productRoutes.js
import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import protect from '../middleware/authMiddleware.js';

import {
  addProduct,
  getProducts,
  getVendorProducts,
  updateProduct,
  deleteProduct,
} from '../controllers/productController.js';

import {
  createReview,
  getProductReviews,
  getProductReviewSummary,
} from '../controllers/reviewController.js';

const router = express.Router();
const uploadsDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
const storage = multer.diskStorage({
  destination: function (_req, _file, cb) {
    cb(null, uploadsDir);
  },
  filename: function (_req, file, cb) {
    cb(null, Date.now() + '-' + file.originalname.replace(/\s+/g, '_'));
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 }, // 20 MB
});
router.post('/add', protect, upload.single('image'), addProduct);
router.get('/', getProducts);
router.get('/vendor', protect, getVendorProducts);
router.put('/:id', protect, updateProduct);

router.delete('/:id', protect, deleteProduct);
router.get('/:productId/reviews', getProductReviews);
router.get('/:productId/reviews/summary', getProductReviewSummary);
router.post('/:productId/reviews', protect, createReview);
export default router;
