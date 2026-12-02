import mongoose from 'mongoose';
import { encryptPayload } from '../utils/crypto.js';

const protectedResourceSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  slug: { type: String, unique: true, sparse: true, lowercase: true, trim: true },
  description: { type: String, default: '' },
  resourceType: {
    type: String,
    enum: ['FOLDER', 'FILE', 'PAGE', 'LINK', 'VIDEO', 'INTEGRATION'],
    default: 'LINK'
  },
  category: { type: String, default: 'General' },
  payload: { type: String, required: true }, // Encrypted at rest via AES-256-GCM
  fileSizeLabel: { type: String, default: '' }, // e.g. "2.6 GB", "420 MB"
  hideFromDashboard: { type: Boolean, default: false },
  displayInsideLayout: { type: Boolean, default: true },
  template: { type: String, default: 'saas-card' }, // 'saas-card' | 'full-html' | 'minimal'
  isFreeAccess: { type: Boolean, default: false },
  noAccessUrl: { type: String, default: '' },
  isActive: { type: Boolean, default: true },
  accessCount: { type: Number, default: 0 }
}, {
  timestamps: true
});

protectedResourceSchema.pre('save', function (next) {
  if (this.isModified('payload') && this.payload) {
    this.payload = encryptPayload(this.payload);
  }
  next();
});

export default mongoose.model('ProtectedResource', protectedResourceSchema);
