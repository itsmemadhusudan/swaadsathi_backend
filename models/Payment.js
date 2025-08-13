// backend/models/Payment.js
import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    orderId: { type: mongoose.Types.ObjectId, ref: 'Order', index: true, required: true },
    userId:  { type: mongoose.Types.ObjectId, ref: 'User',  index: true },
    vendorId:{ type: mongoose.Types.ObjectId, ref: 'User',  index: true },

    gateway: { type: String, default: 'KHALTI' },
    pidx:    { type: String, index: true },
    amount:  { type: Number, required: true }, 
    status:  { type: String, default: 'INITIATED' }, 
    rawInitiate: Object,
    rawVerify:   Object,
  },
  { timestamps: true }
);

export default mongoose.model('Payment', paymentSchema);
