import mongoose from 'mongoose';

const subscriptionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  status: {
    type: String,
    enum: ['ACTIVE', 'TRIALING', 'PAST_DUE', 'CANCELED', 'EXPIRED'],
    default: 'ACTIVE'
  },
  currentPeriodStart: { type: Date, default: Date.now },
  currentPeriodEnd: { type: Date, required: true },
  cancelAtPeriodEnd: { type: Boolean, default: false },
  gateway: {
    type: String,
    enum: ['RAZORPAY', 'STRIPE', 'PAYPAL', 'ADMIN_MANUAL', 'FREE', 'MOCK'],
    default: 'ADMIN_MANUAL'
  },
  gatewaySubId: { type: String, default: null }
}, {
  timestamps: true
});

export default mongoose.model('Subscription', subscriptionSchema);
