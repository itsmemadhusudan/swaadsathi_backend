// routes/reviewRoutes.js
import express from 'express';
import {
  createReview,
  getProductReviews,
  getProductReviewSummary,
} from '../controllers/reviewController.js';

const router = express.Router();
router.post('/products/:productId/reviews', createReview);
router.get('/products/:productId/reviews', getProductReviews);
router.get('/products/:productId/reviews/summary', getProductReviewSummary);
export default router;
