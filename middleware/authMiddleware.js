// middleware/authMiddleware.js
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
function readToken(req) {
  const h = req.headers['authorization'] || req.headers['Authorization'] || '';
  if (!h) return null;
  const parts = h.trim().split(/\s+/);
  return parts.length === 2 ? parts[1] : parts[0]; // "Bearer x" or raw "x"
}

const protect = async (req, res, next) => {
  try {
    const token = readToken(req);
    if (!token) return res.status(401).json({ message: 'No token' });

    const secret = process.env.JWT_SECRET;
    if (!secret) return res.status(500).json({ message: 'JWT not configured' });

    const decoded = jwt.verify(token, secret); // {_id, role, iat, exp}
    const user = await User.findById(decoded._id).select('_id role isBlocked name email');
    if (!user) return res.status(401).json({ message: 'User not found' });
    if (user.isBlocked) return res.status(403).json({ message: 'User is blocked by admin' });
    req.user = { _id: String(user._id), role: user.role, name: user.name, email: user.email, isBlocked: !!user.isBlocked };
    next();
  } catch (e) {
    console.error('protect() error:', e.message);
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
};

export const verifyAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin only' });
  }
  next();
};

export default protect;
