import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema({
  invoiceNumber: { type: String, required: true, unique: true }, // e.g., 12619/EVB66
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  coupon: { type: mongoose.Schema.Types.ObjectId, ref: 'Coupon', default: null },
  subtotal: { type: Number, required: true },
  discountAmount: { type: Number, default: 0 },
  amount: { type: Number, required: true },
  currency: { type: String, default: 'INR' },
  status: {
    type: String,
    enum: ['PENDING', 'COMPLETED', 'FAILED', 'REFUNDED'],
    default: 'COMPLETED'
  },
  paymentMethod: {
    type: String,
    enum: ['razorpay', 'stripe', 'paypal', 'manual', 'free', 'mock'],
    default: 'razorpay'
  },
  isRebill: { type: Boolean, default: false },
  gatewayOrderId: { type: String, default: '' },
  rawGatewayPayload: { type: mongoose.Schema.Types.Mixed, default: null }
}, {
  timestamps: true
});

export default mongoose.model('Order', orderSchema);
