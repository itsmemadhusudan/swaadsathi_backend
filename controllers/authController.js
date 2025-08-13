// controllers/authController.js
import User from '../models/User.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const clean = (v) => (typeof v === 'string' ? v.trim() : v);

export const register = async (req, res) => {
  try {
    const name = clean(req.body.name);
    const email = clean(req.body.email);
    const password = clean(req.body.password);
    const role = clean(req.body.role) || 'user';
    const phone = clean(req.body.phone) || '';
    const address = clean(req.body.address) || '';

    const allowedRoles = ['user', 'vendor', 'admin'];
    if (!name) return res.status(400).json({ message: 'Name is required' });
    if (!email) return res.status(400).json({ message: 'Email is required' });
    if (!password) return res.status(400).json({ message: 'Password is required' });
    if (!allowedRoles.includes(role)) return res.status(400).json({ message: 'Invalid role selected.' });
    if (password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });

    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ message: 'Email already exists' });

    const hash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email,
      password: hash,
      role,
      phone,
      address,
      isBlocked: role === 'vendor', // vendors under review by default
    });

    return res.status(201).json({
      message:
        role === 'vendor'
          ? 'Vendor registered successfully. You are under review and will be activated when your data are valid.'
          : `${role.charAt(0).toUpperCase() + role.slice(1)} registered successfully`,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone || null,
        address: user.address || null,
        isBlocked: user.isBlocked,
      },
    });
  } catch (err) {
    console.error('❌ Error registering user:', err);
    if (err?.code === 11000) {
      return res.status(400).json({ message: 'Email already exists' });
    }
    return res.status(500).json({ message: 'Server error during registration' });
  }
};

export const login = async (req, res) => {
  try {
    const email = clean(req.body.email);
    const password = clean(req.body.password);

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: 'Invalid credentials' });

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(400).json({ message: 'Invalid credentials' });

    if (user.isBlocked) {
      return res.status(403).json({ message: 'You are prohibitted by admin. Please contact admin / verifying kyc.' });
    }

    if (!process.env.JWT_SECRET || !process.env.JWT_SECRET.trim()) {
      return res.status(500).json({ message: 'Server misconfigured: JWT_SECRET missing' });
    }

    const token = jwt.sign({ _id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });

    return res.json({
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone || null,
        address: user.address || null,
        isBlocked: user.isBlocked,
      },
    });
  } catch (err) {
    console.error('❌ Error logging in:', err);
    return res.status(500).json({ message: 'Server error during login' });
  }
};

// Optional (if you wire auth middleware later)
export const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    return res.json(user);
  } catch (err) {
    console.error('❌ Error fetching profile:', err);
    return res.status(500).json({ message: 'Server error' });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    user.phone = req.body.phone ?? user.phone;
    user.address = req.body.address ?? user.address;

    if (req.file) user.image = req.file.path.replace(/\\/g, '/');

    const saved = await user.save();
    return res.json({
      id: saved._id,
      name: saved.name,
      email: saved.email,
      role: saved.role,
      phone: saved.phone ?? null,
      address: saved.address ?? null,
      image: saved.image ?? null,
      isBlocked: saved.isBlocked,
    });
  } catch (err) {
    console.error('❌ Error updating profile:', err);
    return res.status(500).json({ message: 'Server error' });
  }
};
