// controllers/adminController.js
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

import Product from '../models/Product.js';
import User from '../models/User.js';
import Order from '../models/orderModel.js';
import Review from '../models/Review.js';

const { isValidObjectId } = mongoose;

const badId = (id) => !isValidObjectId(id);
const pickUpdatable = (src, allowed) => {
  const out = {};
  for (const k of allowed) if (src[k] !== undefined) out[k] = src[k];
  return out;
};

/* ===== Dashboard ===== */
export const getAdminDashboardStats = async (_req, res) => {
  try {
    const [totalMenus, totalOrders, totalUsers, totalVendors, acceptedOrders] =
      await Promise.all([
        Product.countDocuments(),
        Order.countDocuments(),
        User.countDocuments({ role: 'user' }),
        User.countDocuments({ role: 'vendor' }),
        Order.find({ status: 'Accepted' }).select('totalPrice'),
      ]);

    const totalSales = acceptedOrders.reduce(
      (acc, o) => acc + (Number(o.totalPrice) || 0),
      0
    );
    const adminRevenue = Number((totalSales * 0.1).toFixed(2));

    res.status(200).json({
      totalMenus,
      totalOrders,
      totalUsers,
      totalVendors,
      totalRevenue: totalSales,
      totalSales,
      adminRevenue,
    });
  } catch (err) {
    console.error('❌ Error fetching admin dashboard stats:', err?.message || err);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

/* ===== Users ===== */
export const getAllUsers = async (req, res) => {
  try {
    const { q, page = 1, limit = 20 } = req.query;
    const filter = { role: 'user' };
    if (q) {
      filter.$or = [
        { name: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } },
        { phone: { $regex: q, $options: 'i' } },
      ];
    }

    const [items, total] = await Promise.all([
      User.find(filter)
        .select('-password')
        .sort({ createdAt: -1 })
        .skip((Number(page) - 1) * Number(limit))
        .limit(Number(limit)),
      User.countDocuments(filter),
    ]);

    res.status(200).json({
      items,
      page: Number(page),
      limit: Number(limit),
      total,
      pages: Math.ceil(total / Number(limit)),
    });
  } catch (err) {
    console.error('❌ Error fetching users:', err?.message || err);
    res.status(500).json({ message: 'Failed to fetch users' });
  }
};

export const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    if (badId(id)) return res.status(400).json({ message: 'Invalid user ID' });

    const { name, email, password, phone, address } = req.body;
    const data = pickUpdatable({ name, email, phone, address }, ['name', 'email', 'phone', 'address']);

    if (password && password.trim() !== '') data.password = await bcrypt.hash(password.trim(), 10);

    const updated = await User.findByIdAndUpdate(id, data, { new: true }).select('-password');
    if (!updated) return res.status(404).json({ message: 'User not found' });
    res.status(200).json(updated);
  } catch (err) {
    console.error('❌ Error updating user:', err?.message || err);
    res.status(500).json({ message: 'Failed to update user' });
  }
};

export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    if (badId(id)) return res.status(400).json({ message: 'Invalid user ID' });

    const deleted = await User.findByIdAndDelete(id);
    if (!deleted) return res.status(404).json({ message: 'User not found' });
    res.status(200).json({ message: 'User deleted successfully' });
  } catch (err) {
    console.error('❌ Error deleting user:', err?.message || err);
    res.status(500).json({ message: 'Failed to delete user' });
  }
};

/* ===== Vendors (with block toggle) ===== */
export const getAllVendors = async (req, res) => {
  try {
    const { q, page = 1, limit = 20 } = req.query;
    const filter = { role: 'vendor' };
    if (q) {
      filter.$or = [
        { name: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } },
        { phone: { $regex: q, $options: 'i' } },
      ];
    }

    const [items, total] = await Promise.all([
      User.find(filter)
        .select('-password')
        .sort({ createdAt: -1 })
        .skip((Number(page) - 1) * Number(limit))
        .limit(Number(limit)),
      User.countDocuments(filter),
    ]);

    res.status(200).json({
      items,
      page: Number(page),
      limit: Number(limit),
      total,
      pages: Math.ceil(total / Number(limit)),
    });
  } catch (err) {
    console.error('❌ Error fetching vendors:', err?.message || err);
    res.status(500).json({ message: 'Failed to fetch vendors' });
  }
};

export const updateVendor = async (req, res) => {
  try {
    const { id } = req.params;
    if (badId(id)) return res.status(400).json({ message: 'Invalid vendor ID' });

    const { name, email, password, phone, address, isBlocked } = req.body;

    const data = { role: 'vendor' };
    Object.assign(
      data,
      pickUpdatable({ name, email, phone, address, isBlocked }, [
        'name',
        'email',
        'phone',
        'address',
        'isBlocked',
      ])
    );

    if (password && password.trim() !== '') data.password = await bcrypt.hash(password.trim(), 10);

    const updated = await User.findByIdAndUpdate(id, data, { new: true }).select('-password');
    if (!updated) return res.status(404).json({ message: 'Vendor not found' });
    res.status(200).json(updated);
  } catch (err) {
    console.error('❌ Error updating vendor:', err?.message || err);
    res.status(500).json({ message: 'Failed to update vendor' });
  }
};

export const deleteVendor = async (req, res) => {
  try {
    const { id } = req.params;
    if (badId(id)) return res.status(400).json({ message: 'Invalid vendor ID' });

    const deleted = await User.findByIdAndDelete(id);
    if (!deleted) return res.status(404).json({ message: 'Vendor not found' });
    res.status(200).json({ message: 'Vendor deleted successfully' });
  } catch (err) {
    console.error('❌ Error deleting vendor:', err?.message || err);
    res.status(500).json({ message: 'Failed to delete vendor' });
  }
};

/* ===== Products ===== */
export const getAllProducts = async (req, res) => {
  try {
    const { q, vendorId, approved, page = 1, limit = 20 } = req.query;

    const filter = {};
    if (q) {
      filter.$or = [
        { name: { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } },
        { category: { $regex: q, $options: 'i' } },
      ];
    }
    if (vendorId) {
      if (badId(vendorId)) return res.status(400).json({ message: 'Invalid vendor ID' });
      filter.vendorId = vendorId;
    }
    if (approved !== undefined) filter.isApproved = String(approved).toLowerCase() === 'true';

    const [items, total] = await Promise.all([
      Product.find(filter)
        .populate({ path: 'vendorId', select: 'name email phone' })
        .sort({ createdAt: -1 })
        .skip((Number(page) - 1) * Number(limit))
        .limit(Number(limit)),
      Product.countDocuments(filter),
    ]);

    res.status(200).json({
      items,
      page: Number(page),
      limit: Number(limit),
      total,
      pages: Math.ceil(total / Number(limit)),
    });
  } catch (err) {
    console.error('❌ Error fetching products:', err?.message || err);
    res.status(500).json({ message: 'Failed to fetch products' });
  }
};

export const getProductsByVendor = async (req, res) => {
  try {
    const { vendorId } = req.params;
    if (badId(vendorId)) return res.status(400).json({ message: 'Invalid vendor ID' });

    const products = await Product.find({ vendorId }).sort({ createdAt: -1 });
    res.status(200).json(products);
  } catch (err) {
    console.error('❌ Error fetching vendor products:', err?.message || err);
    res.status(500).json({ message: 'Failed to fetch vendor products' });
  }
};

export const updateProductByAdmin = async (req, res) => {
  try {
    const { productId } = req.params;
    if (badId(productId)) return res.status(400).json({ message: 'Invalid product ID' });

    const allowed = ['name', 'price', 'quantity', 'category', 'description', 'isAvailable'];
    const data = pickUpdatable(req.body, allowed);

    if (data.price !== undefined) data.price = Number(data.price);
    if (data.quantity !== undefined) data.quantity = Number(data.quantity);

    const updated = await Product.findByIdAndUpdate(productId, data, { new: true });
    if (!updated) return res.status(404).json({ message: 'Product not found' });
    res.status(200).json(updated);
  } catch (err) {
    console.error('❌ Error updating product:', err?.message || err);
    res.status(500).json({ message: 'Failed to update product' });
  }
};

export const approveProduct = async (req, res) => {
  try {
    const { productId } = req.params;
    if (badId(productId)) return res.status(400).json({ message: 'Invalid product ID' });

    const { isApproved } = req.body;
    const updated = await Product.findByIdAndUpdate(
      productId,
      { isApproved: Boolean(isApproved) },
      { new: true }
    );
    if (!updated) return res.status(404).json({ message: 'Product not found' });
    res.status(200).json(updated);
  } catch (err) {
    console.error('❌ Error approving product:', err?.message || err);
    res.status(500).json({ message: 'Failed to update product approval' });
  }
};

export const deleteProduct = async (req, res) => {
  try {
    const { productId } = req.params;
    if (badId(productId)) return res.status(400).json({ message: 'Invalid product ID' });

    const deleted = await Product.findByIdAndDelete(productId);
    if (!deleted) return res.status(404).json({ message: 'Product not found' });
    res.status(200).json({ message: 'Product deleted successfully' });
  } catch (err) {
    console.error('❌ Error deleting product:', err?.message || err);
    res.status(500).json({ message: 'Failed to delete product' });
  }
};

/* ===== Orders (for admin page) ===== */
export const getAllOrders = async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status) filter.status = status;

    const [items, total] = await Promise.all([
      Order.find(filter)
        .populate({ path: 'userId', select: 'name email' })
        .populate({ path: 'vendorId', select: 'name email' })
        .sort({ createdAt: -1 })
        .skip((Number(page) - 1) * Number(limit))
        .limit(Number(limit)),
      Order.countDocuments(filter),
    ]);

    res.status(200).json({
      items,
      page: Number(page),
      limit: Number(limit),
      total,
      pages: Math.ceil(total / Number(limit)),
    });
  } catch (err) {
    console.error('❌ Error fetching orders:', err?.message || err);
    res.status(500).json({ message: 'Failed to fetch orders' });
  }
};

/* ===== Reviews (for admin list) ===== */
export const getAllReviewsAdmin = async (req, res) => {
  try {
    const { page = 1, limit = 20, q = '', minRating } = req.query;

    const filter = {};
    if (minRating !== undefined && minRating !== '') {
      filter.rating = { $gte: Number(minRating) };
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [items, total] = await Promise.all([
      Review.find(filter)
        .populate({ path: 'userId', select: 'name email' })
        .populate({
          path: 'productId',
          select: 'name vendorId',
          populate: { path: 'vendorId', select: 'name email' },
        })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Review.countDocuments(filter),
    ]);

    const qLower = String(q).trim().toLowerCase();
    const filtered = qLower
      ? items.filter((r) => {
          const u = (r.userId?.name || '').toLowerCase();
          const p = (r.productId?.name || '').toLowerCase();
          const v = (r.productId?.vendorId?.name || '').toLowerCase();
          return u.includes(qLower) || p.includes(qLower) || v.includes(qLower);
        })
      : items;

    res.status(200).json({
      items: filtered,
      total,
      page: Number(page),
      limit: Number(limit),
      pages: Math.ceil(total / Number(limit)),
    });
  } catch (e) {
    console.error('❌ admin reviews error:', e?.message || e);
    res.status(500).json({ message: 'Failed to fetch reviews' });
  }
};
