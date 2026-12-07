import mongoose from 'mongoose';
import { encryptPayload } from '../utils/crypto.js';

const cloudToolSchema = new mongoose.Schema({
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  displayName: { type: String, required: true, trim: true },
  category: {
    type: String,
    enum: ['AI', 'SEO', 'Design', 'Video', 'Writing', 'Assets', 'Other'],
    default: 'Assets'
  },
  targetOrigin: { type: String, required: true, trim: true }, // e.g. https://elements.envato.com
  redirectPath: { type: String, default: '/', trim: true },
  customDomain: { type: String, default: '', lowercase: true, trim: true, index: true }, // e.g. envato.toolsbarcrm.vercel.app
  cookieData: { type: String, required: true }, // AES-256-GCM encrypted JSON at rest
  userAgent: {
    type: String,
    default: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36'
  },
  sessionTimeSeconds: { type: Number, default: 600, min: 60 },
  proxyConfig: {
    enabled: { type: Boolean, default: false },
    provider: { type: String, enum: ['none', 'webshare', 'iproyal', 'custom'], default: 'none' },
    ip: { type: String, default: '' },
    port: { type: String, default: '' },
    username: { type: String, default: '' },
    password: { type: String, default: '' }
  },
  quotas: {
    dailySearchLimit: { type: Number, default: 0, min: 0 }, // 0 = unlimited
    dailyDownloadLimit: { type: Number, default: 0, min: 0 }, // 0 = unlimited
    blockedPaths: [{ type: String, trim: true }], // e.g. ['/account', '/billing', '/logout']
    allowedFeatures: [{ type: String, trim: true }] // optional feature tags e.g. ['keyword-overview', 'domain-overview']
  },
  linkedProducts: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product'
  }],
  isActive: { type: Boolean, default: true },
  lastUpdatedBy: { type: String, default: '' }
}, {
  timestamps: true
});

cloudToolSchema.pre('save', function (next) {
  if (this.isModified('cookieData') && this.cookieData) {
    this.cookieData = encryptPayload(this.cookieData);
  }
  next();
});

export default mongoose.model('CloudTool', cloudToolSchema);
