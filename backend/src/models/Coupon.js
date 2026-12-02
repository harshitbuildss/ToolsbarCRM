import mongoose from 'mongoose';

const couponSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, uppercase: true, trim: true },
  description: { type: String, default: '' },
  discountType: {
    type: String,
    enum: ['PERCENT', 'FIXED'],
    default: 'PERCENT'
  },
  discountValue: { type: Number, required: true },
  maxUses: { type: Number, default: 0 }, // 0 = unlimited
  usedCount: { type: Number, default: 0 },
  expiresAt: { type: Date, default: null },
  applicableProducts: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
  isActive: { type: Boolean, default: true }
}, {
  timestamps: true
});

export default mongoose.model('Coupon', couponSchema);
