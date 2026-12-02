import mongoose from 'mongoose';

const apiKeySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  platform: {
    type: String,
    enum: ['WORDPRESS', 'CUSTOM_APP', 'VIBE_CODED', 'ECOMMERCE', 'OTHER'],
    default: 'CUSTOM_APP'
  },
  keyPrefix: { type: String, required: true },
  keyHash: { type: String, required: true, unique: true },
  scopes: [{ type: String }], // ['read:products', 'check:access', 'sync:users', 'create:checkout']
  webhookUrl: { type: String, default: '' },
  webhookSecret: { type: String, default: '' },
  lastUsedAt: { type: Date, default: null },
  requestCount: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, {
  timestamps: true
});

export default mongoose.model('ApiKey', apiKeySchema);
