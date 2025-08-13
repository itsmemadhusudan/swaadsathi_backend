// models/Product.js
import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },

    quantity: { type: Number, required: true, min: 0 },
    price: { type: Number, required: true, min: 0 },

    category: {
      type: String,
      enum: [
        'Common Meal',
        'Thalaki set',
        'Fast Food items',
        'Drinks',
        'Snaks', 
        'Naan Roti',
        'Resturant items',
        'Combo Set',
        'Our Special',
      ],
      required: true,
    },

    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    image: { type: String, required: true },
    isAvailable: { type: Boolean, default: true },
    isApproved: { type: Boolean, default: false }, 
    averageRating: { type: Number, default: 0 },
    numReviews: { type: Number, default: 0 },
  },
  { timestamps: true }
);
productSchema.index({ name: 'text', description: 'text', category: 'text' });
const Product =
  mongoose.models.Product || mongoose.model('Product', productSchema);

export default Product;
