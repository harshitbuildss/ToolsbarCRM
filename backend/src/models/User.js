import mongoose from 'mongoose';

const crmNoteSchema = new mongoose.Schema({
  authorName: { type: String, required: true },
  authorEmail: { type: String },
  content: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
}, { _id: true });

const userSchema = new mongoose.Schema({
  clerkId: { type: String, unique: true, sparse: true, index: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  username: { type: String, trim: true, index: true },
  name: { type: String, default: '' },
  avatarUrl: { type: String, default: '' },
  passwordHash: { type: String, select: false }, // Never returned in queries by default
  role: {
    type: String,
    enum: ['SUPER_ADMIN', 'ADMIN', 'SUPPORT', 'CUSTOMER'],
    default: 'CUSTOMER'
  },
  permissions: {
    manageUsers: { type: Boolean, default: true },
    manageProducts: { type: Boolean, default: true },
    manageContent: { type: Boolean, default: true },
    manageOrders: { type: Boolean, default: true },
    manageApiKeys: { type: Boolean, default: false },
    manageSettings: { type: Boolean, default: false },
    manageAdmins: { type: Boolean, default: false }
  },
  status: {
    type: String,
    enum: ['PENDING', 'ACTIVE', 'EXPIRED', 'SUSPENDED'],
    default: 'PENDING'
  },
  blockType: {
    type: String,
    enum: ['NONE', 'TEMPORARY', 'PERMANENT'],
    default: 'NONE'
  },
  blockedUntil: { type: Date, default: null },
  blockReason: { type: String, default: '' },
  // Integrated CRM fields
  crmStage: {
    type: String,
    enum: ['LEAD', 'TRIAL', 'ACTIVE_CUSTOMER', 'VIP', 'CHURNED'],
    default: 'LEAD'
  },
  phone: { type: String, default: '' },
  company: { type: String, default: '' },
  country: { type: String, default: '' },
  tags: [{ type: String, trim: true }],
  notes: [crmNoteSchema],
  lifetimeValue: { type: Number, default: 0 },
  totalPayments: { type: Number, default: 0 },
  referredByCode: { type: String, default: null },
  lastLoginAt: { type: Date },
  lastIp: { type: String, default: '' },
  maxAllowedIps: { type: Number, default: null }, // null = use global SiteSettings.defaultMemberMaxIps (2 or 3)
  allowedIps: [{
    ip: { type: String, required: true },
    lastSeenAt: { type: Date, default: Date.now }
  }]
}, {
  timestamps: true
});

export default mongoose.model('User', userSchema);
