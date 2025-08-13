// models/VendorKyc.js
import mongoose from 'mongoose';

const vendorKycSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true, 
      index: true,
    },

    fullName: { type: String, required: true, trim: true },
    dob: { type: Date, required: true },
    motherName: { type: String, required: true, trim: true },
    fatherName: { type: String, required: true, trim: true },
    citizenshipNo: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },

    address: {
      province: { type: String, required: true },
      district: { type: String, required: true },
      municipality: { type: String, required: true },
      area: { type: String, required: true },
    },

    photo: { type: String, required: true },         
    citizenshipImage: { type: String, required: true }, 

    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
    reviewedAt: { type: Date },
    reviewerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  {
    timestamps: true,
    collection: 'vendorkycs', 
  }
);

export default mongoose.model('VendorKyc', vendorKycSchema);
