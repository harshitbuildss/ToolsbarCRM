import mongoose from 'mongoose';

const siteSettingsSchema = new mongoose.Schema({
  key: { type: String, default: 'global', unique: true },
  siteName: { type: String, default: 'Toolsbar CMS' },
  supportEmail: { type: String, default: 'connectoolsbar@gmail.com' },
  defaultCurrency: { type: String, default: 'INR' },
  maintenanceMode: { type: Boolean, default: false },
  cronEnabled: { type: Boolean, default: true },
  autoresponderEnabled: { type: Boolean, default: true },
  razorpayEnabled: { type: Boolean, default: true },
  stripeEnabled: { type: Boolean, default: true },
  defaultAffiliateRate: { type: Number, default: 20 },
  blockedEmails: [{ type: String }],
  blockedIps: [{ type: String }]
}, {
  timestamps: true
});

export default mongoose.model('SiteSettings', siteSettingsSchema);
