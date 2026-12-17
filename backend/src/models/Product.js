import mongoose from 'mongoose';

const productSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  description: { type: String, default: '' },
  category: { type: String, default: 'Membership' },
  price: { type: Number, required: true, default: 0 },
  currency: { type: String, default: 'INR' }, // INR or USD
  billingType: {
    type: String,
    enum: ['RECURRING', 'ONE_TIME', 'FREE'],
    default: 'RECURRING'
  },
  billingInterval: {
    type: String,
    enum: ['WEEK', 'MONTH', 'QUARTER', 'YEAR', 'LIFETIME'],
    default: 'MONTH'
  },
  trialDays: { type: Number, default: 0 },
  features: [{ type: String }],
  isBundle: { type: Boolean, default: false },
  bundledProducts: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product'
  }],
  protectedResources: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ProtectedResource'
  }],
  paymentLink: { type: String, trim: true, default: '' },
  customQrCodeUrl: { type: String, trim: true, default: '' },
  retailPrice: { type: Number, default: 0 },
  showOnLanding: { type: Boolean, default: true },
  displayType: {
    type: String,
    enum: ['PACKAGE', 'TOOL', 'BOTH'],
    default: 'PACKAGE'
  },
  isActive: { type: Boolean, default: true },
  isPopular: { type: Boolean, default: false },
  sortOrder: { type: Number, default: 0 }
}, {
  timestamps: true
});

export default mongoose.model('Product', productSchema);
