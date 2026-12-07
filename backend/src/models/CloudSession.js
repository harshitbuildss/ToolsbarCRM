import mongoose from 'mongoose';

const cloudSessionSchema = new mongoose.Schema({
  tool: { type: mongoose.Schema.Types.ObjectId, ref: 'CloudTool', required: true, index: true },
  toolSlug: { type: String, required: true, index: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  username: { type: String, default: '' },
  email: { type: String, default: '' },
  sessionToken: { type: String, required: true, unique: true, index: true },
  handoffToken: { type: String, default: '', index: true },
  status: {
    type: String,
    enum: ['PENDING', 'ACTIVE', 'EXPIRED', 'REVOKED'],
    default: 'PENDING',
    index: true
  },
  searchCount: { type: Number, default: 0 },
  downloadCount: { type: Number, default: 0 },
  accountLabel: { type: String, default: 'Account 1' },
  startedAt: { type: Date, default: null },
  expiresAt: { type: Date, required: true, index: true },
  lastActivityAt: { type: Date, default: Date.now }
}, {
  timestamps: true
});

export default mongoose.model('CloudSession', cloudSessionSchema);
