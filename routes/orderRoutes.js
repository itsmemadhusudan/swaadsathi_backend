// routes/orderRoutes.js
import express from 'express';
import protect from '../middleware/authMiddleware.js';
import {
  createOrder,
  getVendorOrders,
  getUserOrders,
  updateOrderStatus,
} from '../controllers/orderController.js';

const router = express.Router();
router.post('/create', protect, createOrder);
router.get('/vendor', protect, getVendorOrders);
router.get('/user', protect, getUserOrders);
router.param('orderId', (req, res, next, val) => {
  // crude sanity check to fail fast on obviously invalid ids
  if (typeof val !== 'string' || val.length < 12) {
    return res.status(400).json({ message: 'Invalid orderId parameter' });
  }
  next();
});

router.put('/:orderId/status', protect, updateOrderStatus);
// routes/orderRoutes.js
router.get('/vendor', protect, getVendorOrders);

router.options('/:orderId/status', (_req, res) => res.sendStatus(204));

export default router;
