import mongoose from 'mongoose';

const activityLogSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  actorEmail: { type: String, default: 'system' },
  module: {
    type: String,
    enum: ['AUTH', 'USER_CRM', 'PRODUCT', 'ORDER', 'SUBSCRIPTION', 'COUPON', 'RESOURCE', 'HELPDESK', 'AFFILIATE', 'SETTINGS'],
    default: 'USER_CRM'
  },
  action: { type: String, required: true },
  details: { type: String, default: '' },
  ipAddress: { type: String, default: '' }
}, {
  timestamps: true
});

// Auto-prune logs after 30 days to keep MongoDB M0 storage well below 512MB
activityLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 });

export default mongoose.model('ActivityLog', activityLogSchema);
