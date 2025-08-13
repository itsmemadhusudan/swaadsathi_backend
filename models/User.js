// models/User.js
import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['user', 'vendor', 'admin'], default: 'user', index: true },
    phone: { type: String, default: '' },
    address: { type: String, default: '' },
    image: { type: String, default: '' },
    isBlocked: { type: Boolean, default: false, index: true }, // admin can toggle
    resetOTP: String,
    resetOTPExpires: Date,
  },
  { timestamps: true }
);
userSchema.index({ name: 'text', email: 'text', phone: 'text' });
export default mongoose.models.User || mongoose.model('User', userSchema);
