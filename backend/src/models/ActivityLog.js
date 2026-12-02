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

export default mongoose.model('ActivityLog', activityLogSchema);
