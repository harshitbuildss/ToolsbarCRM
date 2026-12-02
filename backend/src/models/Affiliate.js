import mongoose from 'mongoose';

const affiliateSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  referralCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
  commissionRate: { type: Number, default: 20 }, // Percentage e.g. 20%
  totalClicks: { type: Number, default: 0 },
  totalConversions: { type: Number, default: 0 },
  totalEarned: { type: Number, default: 0 },
  pendingPayout: { type: Number, default: 0 },
  paidOut: { type: Number, default: 0 },
  payoutMethod: { type: String, default: 'UPI / Bank Transfer' },
  payoutDetails: { type: String, default: '' },
  isActive: { type: Boolean, default: true }
}, {
  timestamps: true
});

const affiliateCommissionSchema = new mongoose.Schema({
  affiliate: { type: mongoose.Schema.Types.ObjectId, ref: 'Affiliate', required: true },
  referredUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
  orderAmount: { type: Number, required: true },
  commissionAmount: { type: Number, required: true },
  status: {
    type: String,
    enum: ['PENDING', 'APPROVED', 'PAID', 'REJECTED'],
    default: 'APPROVED'
  }
}, {
  timestamps: true
});

export const Affiliate = mongoose.model('Affiliate', affiliateSchema);
export const AffiliateCommission = mongoose.model('AffiliateCommission', affiliateCommissionSchema);
