import mongoose from 'mongoose';

const buyButtonSchema = new mongoose.Schema({
  buttonId: { type: String, required: true, unique: true, index: true },
  title: { type: String, required: true, trim: true },
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  buttonText: { type: String, default: 'Buy Now' },
  bgColor: { type: String, default: '#7c3aed' },
  textColor: { type: String, default: '#ffffff' },
  borderRadius: { type: Number, default: 10 },
  successUrl: { type: String, default: '/portal' },
  allowCoupons: { type: Boolean, default: true },
  clicks: { type: Number, default: 0 },
  conversions: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true }
}, {
  timestamps: true
});

export default mongoose.model('BuyButton', buyButtonSchema);
