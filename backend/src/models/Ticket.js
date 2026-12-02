import mongoose from 'mongoose';

const ticketMessageSchema = new mongoose.Schema({
  senderRole: { type: String, enum: ['CUSTOMER', 'ADMIN', 'SUPPORT'], required: true },
  senderName: { type: String, required: true },
  senderEmail: { type: String },
  body: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
}, { _id: true });

const ticketSchema = new mongoose.Schema({
  ticketNumber: { type: String, required: true, unique: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  subject: { type: String, required: true, trim: true },
  category: {
    type: String,
    enum: ['GENERAL', 'BILLING', 'ACCESS_ISSUE', 'TECHNICAL', 'REFUND'],
    default: 'GENERAL'
  },
  priority: {
    type: String,
    enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'],
    default: 'MEDIUM'
  },
  status: {
    type: String,
    enum: ['OPEN', 'IN_PROGRESS', 'WAITING_CUSTOMER', 'RESOLVED', 'CLOSED'],
    default: 'OPEN'
  },
  messages: [ticketMessageSchema]
}, {
  timestamps: true
});

export default mongoose.model('Ticket', ticketSchema);
