import mongoose from 'mongoose';
import { encryptPayload } from '../utils/crypto.js';

const cloudProxySettingSchema = new mongoose.Schema({
  provider: {
    type: String,
    enum: ['webshare', 'iproyal', 'custom'],
    required: true,
    unique: true
  },
  apiToken: { type: String, required: true }, // AES-256-GCM encrypted
  updatedBy: { type: String, default: '' }
}, {
  timestamps: true
});

cloudProxySettingSchema.pre('save', function (next) {
  if (this.isModified('apiToken') && this.apiToken) {
    this.apiToken = encryptPayload(this.apiToken);
  }
  next();
});

export default mongoose.model('CloudProxySetting', cloudProxySettingSchema);
