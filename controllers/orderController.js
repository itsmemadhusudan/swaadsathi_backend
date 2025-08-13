// controllers/orderController.js
import mongoose from 'mongoose';
import Order from '../models/orderModel.js';
import Product from '../models/Product.js';

export const createOrder = async (req, res) => {
  try {
    const userId = req.user?._id;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const {
      productId,
      quantity,
      totalPrice,
      phone,
      address,
      productName,
      unitPrice,
      paymentMethod,
    } = req.body;

    if (!productId || !quantity || !totalPrice || !phone || !address) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({ message: 'Invalid productId' });
    }

    // Fetch product to get real vendorId and canonical name/price
    const productDoc = await Product.findById(productId).populate(
      'vendorId',
      'name email role'
    );
    if (!productDoc) return res.status(404).json({ message: 'Product not found' });

    const realVendorId = productDoc.vendorId?._id || productDoc.vendorId;
    if (!realVendorId) return res.status(400).json({ message: 'Product has no vendor' });

    const qtyNum = Number(quantity);
    const clientTotal = Number(totalPrice);
    if (!Number.isFinite(qtyNum) || qtyNum <= 0) {
      return res.status(400).json({ message: 'Quantity must be a positive number' });
    }
    if (!Number.isFinite(clientTotal) || clientTotal < 0) {
      return res.status(400).json({ message: 'Total price must be a valid number' });
    }

    // Snapshot fields (prefer server data)
    const snapshotName =
      typeof productName === 'string' && productName.trim()
        ? productName.trim()
        : productDoc.name;

    const snapshotPrice =
      typeof unitPrice === 'number' && Number.isFinite(unitPrice)
        ? unitPrice
        : Number(productDoc.price || 0);

    // Authoritative total
    const serverTotal = Number((snapshotPrice * qtyNum).toFixed(2));

    // Normalize payment fields if provided
    const pm = (paymentMethod || '').toString().toUpperCase();
    let initialPaymentMethod;
    let initialPaymentStatus;
    if (pm === 'KHALTI') {
      initialPaymentMethod = 'KHALTI';
      initialPaymentStatus = 'PENDING'; // waiting for gateway
    } else if (pm === 'COD') {
      initialPaymentMethod = 'COD';
      initialPaymentStatus = 'UNPAID';  // cash will be collected on delivery
    }

    const doc = await Order.create({
      userId,
      vendorId: realVendorId,
      product: productDoc._id,     // store only ObjectId
      productName: snapshotName,
      unitPrice: snapshotPrice,
      quantity: qtyNum,
      totalPrice: serverTotal,
      phone,
      address,
      status: 'Pending',
      ...(initialPaymentMethod ? { paymentMethod: initialPaymentMethod } : {}),
      ...(initialPaymentStatus ? { paymentStatus: initialPaymentStatus } : {}),
    });

    res.status(201).json({ message: 'Order created successfully', order: doc });
  } catch (error) {
    console.error('❌ createOrder:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};
export const getVendorOrders = async (req, res) => {
  try {
    let vendorId;
    if (req.user.role === 'vendor') {
      vendorId = req.user._id;
    } else if (req.user.role === 'admin') {
      vendorId = (req.query.vendorId || '').trim();
      if (!vendorId) {
        return res.status(400).json({ message: 'Vendor ID is required for admin view' });
      }
    } else {
      return res.status(403).json({ message: 'Not allowed' });
    }

    const { status = '', from = '', to = '' } = req.query;
    const filter = { vendorId };

    if (status) filter.status = status;

    if (from || to) {
      filter.createdAt = {};
      if (from) filter.createdAt.$gte = new Date(`${from}T00:00:00.000Z`);
      if (to) filter.createdAt.$lte = new Date(`${to}T23:59:59.999Z`);
    }

    const orders = await Order.find(filter)
      .sort({ createdAt: -1 })
      .populate('product', 'name price image vendorId')
      .populate('userId', 'name email');

    res.json(orders);
  } catch (error) {
    console.error('❌ getVendorOrders:', error);
    res.status(500).json({ message: 'Failed to fetch vendor orders' });
  }
};
export const getUserOrders = async (req, res) => {
  try {
    let userId;
    if (req.user.role === 'user' || req.user.role === 'vendor') {
      userId = req.user._id;
    } else if (req.user.role === 'admin') {
      userId = (req.query.userId || '').trim();
      if (!userId) return res.status(400).json({ message: 'User ID is required for admin view' });
    } else {
      return res.status(403).json({ message: 'Not allowed' });
    }

    const { status = '', from = '', to = '' } = req.query;
    const filter = { userId };

    if (status) filter.status = status;
    if (from || to) {
      filter.createdAt = {};
      if (from) filter.createdAt.$gte = new Date(`${from}T00:00:00.000Z`);
      if (to) filter.createdAt.$lte = new Date(`${to}T23:59:59.999Z`);
    }

    const orders = await Order.find(filter)
      .sort({ createdAt: -1 })
      .populate('product', 'name price image vendorId');

    res.json(orders);
  } catch (error) {
    console.error('❌ getUserOrders:', error);
    res.status(500).json({ message: 'Failed to fetch user orders' });
  }
};
export const updateOrderStatus = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status } = req.body;

    if (!orderId || !status) {
      return res.status(400).json({ message: 'Order ID and status are required' });
    }

    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    if (req.user.role === 'vendor' && String(order.vendorId) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not allowed' });
    }

    order.status = status;
    await order.save();

    res.json({ message: 'Order status updated', order });
  } catch (error) {
    console.error('❌ updateOrderStatus:', error);
    res.status(500).json({ message: 'Failed to update order status' });
  }
};
