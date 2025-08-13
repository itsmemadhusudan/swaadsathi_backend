// controllers/vendorController.js
import User from '../models/User.js';
import Product from '../models/product.js';
import Order from '../models/orderModel.js';

export const getVendorProfile = async (req, res) => {
  try {
    const vendor = await User.findById(req.user._id)
      .select('name email phone address image');

    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    res.json({
      ...vendor.toObject(),
      image: vendor.image
        ? `${req.protocol}://${req.get('host')}/${vendor.image}`
        : null,
    });
  } catch (error) {
    console.error('❌ Error fetching vendor profile:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
export const updateVendorProfile = async (req, res) => {
  try {
    const vendor = await User.findById(req.user._id);
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    vendor.phone = req.body.phone || vendor.phone;
    vendor.address = req.body.address || vendor.address;

    if (req.file) {
      vendor.image = req.file.path.replace(/\\/g, '/');
    }

    const updatedVendor = await vendor.save();

    res.json({
      _id: updatedVendor._id,
      name: updatedVendor.name,
      email: updatedVendor.email,
      phone: updatedVendor.phone,
      address: updatedVendor.address,
      image: updatedVendor.image
        ? `${req.protocol}://${req.get('host')}/${updatedVendor.image}`
        : null,
    });
  } catch (error) {
    console.error('❌ Error updating vendor profile:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get Vendor's Products
export const getVendorProducts = async (req, res) => {
  try {
    const products = await Product.find({ vendorId: req.user._id });
    res.json(products);
  } catch (error) {
    console.error('❌ Error fetching vendor products:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get Vendor's Orders
export const getVendorOrders = async (req, res) => {
  try {
    const orders = await Order.find({ vendorId: req.user._id })
      .populate('userId', 'name email')
      .populate('product', 'name price');
    res.json(orders);
  } catch (error) {
    console.error('❌ Error fetching vendor orders:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
