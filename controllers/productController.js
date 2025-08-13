// controllers/productController.js
import path from 'path';
import Product from '../models/Product.js';

/** Make an absolute URL from a stored relative path like "uploads/xyz.jpg" */
const absUrl = (req, relPath) => {
  if (!relPath) return null;
  const clean = String(relPath).replace(/^\/+/, '').replace(/\\/g, '/');
  return `${req.protocol}://${req.get('host')}/${clean}`;
};

export const addProduct = async (req, res) => {
  try {
    const { name, description = '', quantity, category, price } = req.body;
    const vendorId = req.user._id;

    if (!name || quantity == null || !category || price == null) {
      return res
        .status(400)
        .json({ message: 'All required fields (name, quantity, category, price) must be filled.' });
    }

    const qtyNum = Number(quantity);
    const priceNum = Number(price);
    if (Number.isNaN(qtyNum) || Number.isNaN(priceNum)) {
      return res.status(400).json({ message: 'Quantity and price must be numbers.' });
    }

    const file = req.file;
    if (!file) return res.status(400).json({ message: 'Image is required.' });

    const imagePath = path.posix.join('uploads', file.filename);

    const doc = new Product({
      name: name.trim(),
      description: String(description || '').trim(),
      quantity: qtyNum,
      category,
      price: priceNum,
      vendorId,
      image: imagePath,
    });

    const saved = await doc.save();
    const populated = await saved.populate('vendorId', 'name email');

    return res.status(201).json({
      ...populated.toObject(),
      image: absUrl(req, populated.image), // return absolute URL for frontend
    });
  } catch (err) {
    console.error('❌ Error saving product:', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
};
export const getProducts = async (req, res) => {
  try {
    const { category, sort } = req.query;
    const filter = {};
    let sortOption = { createdAt: -1 };
    if (category) filter.category = category;
    if (sort === 'highest') sortOption = { price: -1 };
    if (sort === 'lowest') sortOption = { price: 1 };

    const products = await Product.find(filter)
      .populate('vendorId', 'name email')
      .sort(sortOption);

    return res.json(
      products.map((p) => ({ ...p.toObject(), image: absUrl(req, p.image) }))
    );
  } catch (err) {
    console.error('❌ Error fetching products:', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
};
export const getVendorProducts = async (req, res) => {
  try {
    const products = await Product.find({ vendorId: req.user._id }).sort({ createdAt: -1 });
    return res.json(
      products.map((p) => ({ ...p.toObject(), image: absUrl(req, p.image) }))
    );
  } catch (err) {
    console.error('❌ Error fetching vendor products:', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
};
export const updateProduct = async (req, res) => {
  try {
    const updates = {};
    if (req.body.price != null) {
      const n = Number(req.body.price);
      if (Number.isNaN(n)) return res.status(400).json({ message: 'Price must be a number.' });
      updates.price = n;
    }
    if (req.body.quantity != null) {
      const n = Number(req.body.quantity);
      if (Number.isNaN(n)) return res.status(400).json({ message: 'Quantity must be a number.' });
      updates.quantity = n;
    }

    const product = await Product.findOneAndUpdate(
      { _id: req.params.id, vendorId: req.user._id },
      updates,
      { new: true }
    );
    if (!product) return res.status(404).json({ message: 'Product not found or unauthorized' });

    return res.json({ ...product.toObject(), image: absUrl(req, product.image) });
  } catch (err) {
    console.error('❌ Error updating product:', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
};
export const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findOneAndDelete({
      _id: req.params.id,
      vendorId: req.user._id,
    });
    if (!product) return res.status(404).json({ message: 'Product not found or unauthorized' });
    return res.json({ message: 'Deleted successfully ✅' });
  } catch (err) {
    console.error('❌ Error deleting product:', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
};
