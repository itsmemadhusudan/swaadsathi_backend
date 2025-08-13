// controllers/reviewController.js
import mongoose from 'mongoose';
import Review from '../models/Review.js';
import Product from '../models/Product.js';
import Order from '../models/orderModel.js';

const { isValidObjectId } = mongoose;

async function recomputeProductRating(productId) {
  const agg = await Review.aggregate([
    { $match: { productId: new mongoose.Types.ObjectId(productId) } },
    { $group: { _id: '$productId', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);

  const stats = agg[0] || { avg: 0, count: 0 };
  await Product.findByIdAndUpdate(productId, {
    averageRating: Number(stats.avg || 0),
    numReviews: stats.count || 0,
  });
}

async function validateOrder(userId, orderId, productId) {
  if (!isValidObjectId(orderId)) {
    const e = new Error('Invalid orderId'); e.status = 400; throw e;
  }
  const order = await Order.findById(orderId);
  if (!order) {
    const e = new Error('Order not found'); e.status = 404; throw e;
  }
  if (order.userId?.toString?.() !== userId) {
    const e = new Error('This order does not belong to the user'); e.status = 403; throw e;
  }
  const items = Array.isArray(order.items) ? order.items : [];
  if (items.length > 0) {
    const hasProduct = items.some((it) => {
      const pid = (it.productId || it.product || it._id || '').toString();
      return pid === productId;
    });
    if (!hasProduct) {
      const singlePid = (order.productId || order.product?._id || '').toString();
      if (!singlePid || singlePid !== productId) {
        const e = new Error('Product is not part of this order'); e.status = 400; throw e;
      }
    }
  }
  return order;
}
export const createReview = async (req, res) => {
  try {
    const { productId } = req.params;
    const { userId, orderId, rating, comment } = req.body;

    if (!isValidObjectId(productId)) return res.status(400).json({ message: 'Invalid productId' });
    if (!isValidObjectId(userId))    return res.status(400).json({ message: 'Invalid userId' });
    if (typeof rating !== 'number' || rating < 1 || rating > 5) {
      return res.status(400).json({ message: 'Rating must be 1..5' });
    }

    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    await validateOrder(userId, orderId, productId);

    const review = await Review.create({
      productId,
      userId,
      orderId,
      rating,
      comment: comment || '',
    });
    try {
      await Order.findByIdAndUpdate(orderId, { $set: { reviewed: true } });
    } catch (_) {}

    await recomputeProductRating(productId);

    res.status(201).json(review);
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ message: 'You already reviewed this order for this product.' });
    }
    const status = err.status || 500;
    console.error('❌ createReview error:', err);
    res.status(status).json({ message: err.message || 'Failed to submit review' });
  }
};
export const getProductReviews = async (req, res) => {
  try {
    const { productId } = req.params;
    if (!isValidObjectId(productId)) return res.status(400).json({ message: 'Invalid productId' });

    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 20);
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      Review.find({ productId })
        .populate({ path: 'userId', select: 'name email' })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Review.countDocuments({ productId }),
    ]);

    res.json({ items, page, limit, total, pages: Math.ceil(total / limit) });
  } catch (err) {
    console.error('❌ getProductReviews error:', err);
    res.status(500).json({ message: 'Failed to fetch reviews' });
  }
};
export const getProductReviewSummary = async (req, res) => {
  try {
    const { productId } = req.params;
    if (!isValidObjectId(productId)) return res.status(400).json({ message: 'Invalid productId' });

    const product = await Product.findById(productId).select('averageRating numReviews');
    if (!product) return res.status(404).json({ message: 'Product not found' });

    res.json({
      averageRating: product.averageRating || 0,
      numReviews: product.numReviews || 0,
    });
  } catch (err) {
    console.error('❌ getProductReviewSummary error:', err);
    res.status(500).json({ message: 'Failed to fetch review summary' });
  }
};
