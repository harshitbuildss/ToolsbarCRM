import mongoose from 'mongoose';
import { encryptPayload } from '../utils/crypto.js';

const toolSessionSchema = new mongoose.Schema({
  productName: { type: String, required: true, unique: true, trim: true, index: true },
  displayName: { type: String, default: '' },
  category: {
    type: String,
    enum: ['AI', 'SEO', 'Design', 'Video', 'Writing', 'Other'],
    default: 'SEO'
  },
  redirectUrl: { type: String, required: true, trim: true },
  dataType: {
    type: String,
    enum: ['Cookies', 'LocalStorage'],
    default: 'Cookies'
  },
  sessionData: { type: String, required: true }, // AES-256-GCM encrypted JSON at rest
  linkedProducts: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product'
  }],
  isActive: { type: Boolean, default: true },
  lastUpdatedBy: { type: String, default: '' }
}, {
  timestamps: true
});

toolSessionSchema.pre('save', function (next) {
  if (this.isModified('sessionData') && this.sessionData) {
    this.sessionData = encryptPayload(this.sessionData);
  }
  next();
});

export default mongoose.model('ToolSession', toolSessionSchema);
