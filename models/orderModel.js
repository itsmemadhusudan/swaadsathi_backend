// models/orderModel.js
import mongoose from 'mongoose';

const { Schema } = mongoose;

const orderSchema = new Schema(
  {
    userId:   { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    vendorId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    product:  { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    productName: { type: String },
    unitPrice:   { type: Number },
    quantity:   { type: Number, required: true, min: 1 },
    totalPrice: { type: Number, required: true, min: 0 },
    phone:   { type: String, required: true },
    address: { type: String, required: true },
    status: {
      type: String,
      enum: ['Pending', 'Accepted', 'Preparing', 'Delivering', 'Completed', 'Cancelled'],
      default: 'Pending',
      index: true,
    },
    reviewed: { type: Boolean, default: false },
   paymentMethod: {
      type: String,
      enum: ['COD', 'KHALTI'],
      default: 'COD',
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: ['UNPAID', 'PENDING', 'PAID', 'FAILED'],
      default: 'PENDING',
      index: true,
    },
    khalti: {
      pidx:       { type: String },
      paymentUrl: { type: String },       
      expiresAt:  { type: Date },         
      raw:        { type: Schema.Types.Mixed }, 
    },
    paymentVerifiedAt: { type: Date },   
  },
  { timestamps: true }
);

export default mongoose.model('Order', orderSchema);
