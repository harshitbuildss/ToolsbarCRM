import Ticket from '../models/Ticket.js';
import { Affiliate, AffiliateCommission } from '../models/Affiliate.js';
import User from '../models/User.js';
import SiteSettings from '../models/SiteSettings.js';
import ActivityLog from '../models/ActivityLog.js';
import { logActivity } from '../utils/logger.js';

// --- HELPDESK ---
export const getAdminTickets = async (req, res) => {
  try {
    const { status } = req.query;
    const filter = status ? { status } : {};
    const tickets = await Ticket.find(filter)
      .populate('user', 'name email username avatarUrl')
      .sort({ updatedAt: -1 });
    res.json({ tickets });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load tickets.' });
  }
};

export const replyToTicketAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const { body, status } = req.body;
    const ticket = await Ticket.findById(id);
    if (!ticket) return res.status(404).json({ error: 'Ticket not found.' });

    if (body) {
      ticket.messages.push({
        senderRole: 'ADMIN',
        senderName: req.user.name || 'Support Team',
        senderEmail: req.user.email,
        body
      });
    }
    if (status) {
      ticket.status = status;
    } else if (body && ticket.status === 'OPEN') {
      ticket.status = 'WAITING_CUSTOMER';
    }
    await ticket.save();

    await logActivity({
      userId: ticket.user,
      actorEmail: req.user.email,
      module: 'HELPDESK',
      action: 'TICKET_REPLIED',
      details: `${ticket.ticketNumber} -> ${ticket.status}`
    });

    const populated = await Ticket.findById(id).populate('user', 'name email username avatarUrl');
    res.json({ ticket: populated });
  } catch (err) {
    res.status(500).json({ error: 'Failed to reply to ticket.' });
  }
};

// --- AFFILIATES ---
export const getAdminAffiliates = async (req, res) => {
  try {
    const [affiliates, commissions] = await Promise.all([
      Affiliate.find().populate('user', 'name email username').sort({ totalEarned: -1 }),
      AffiliateCommission.find()
        .populate({ path: 'affiliate', populate: { path: 'user', select: 'name email' } })
        .populate('referredUser', 'name email')
        .populate('order', 'invoiceNumber amount currency')
        .sort({ createdAt: -1 })
        .limit(50)
    ]);
    res.json({ affiliates, commissions });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load affiliates.' });
  }
};

export const createAffiliateAdmin = async (req, res) => {
  try {
    const { userId, referralCode, commissionRate = 20, payoutMethod = 'UPI / Bank' } = req.body;
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    const code = (referralCode || user.username || user.email.split('@')[0]).toUpperCase().replace(/[^A-Z0-9]/g, '');
    const affiliate = await Affiliate.create({
      user: user._id,
      referralCode: code,
      commissionRate: Number(commissionRate),
      payoutMethod
    });

    res.status(201).json({ affiliate });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create affiliate. User or code may already exist.' });
  }
};

export const markCommissionPaid = async (req, res) => {
  try {
    const commission = await AffiliateCommission.findById(req.params.id);
    if (!commission) return res.status(404).json({ error: 'Commission not found.' });
    if (commission.status === 'PAID') return res.json({ commission });

    commission.status = 'PAID';
    await commission.save();

    await Affiliate.findByIdAndUpdate(commission.affiliate, {
      $inc: {
        pendingPayout: -commission.commissionAmount,
        paidOut: commission.commissionAmount
      }
    });

    await logActivity({
      actorEmail: req.user.email,
      module: 'AFFILIATE',
      action: 'PAID_COMMISSION',
      details: `Paid ${commission.commissionAmount} for commission ${commission._id}`
    });

    res.json({ commission });
  } catch (err) {
    res.status(500).json({ error: 'Failed to mark commission paid.' });
  }
};

// --- SETTINGS & LOGS ---
export const getSiteSettings = async (req, res) => {
  try {
    let settings = await SiteSettings.findOne({ key: 'global' });
    if (!settings) {
      settings = await SiteSettings.create({ key: 'global' });
    }
    res.json({ settings });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load site settings.' });
  }
};

export const updateSiteSettings = async (req, res) => {
  try {
    const settings = await SiteSettings.findOneAndUpdate(
      { key: 'global' },
      req.body,
      { new: true, upsert: true }
    );

    await logActivity({
      actorEmail: req.user.email,
      module: 'SETTINGS',
      action: 'UPDATED_SITE_SETTINGS',
      details: `Updated global configuration`
    });

    res.json({ settings });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update settings.' });
  }
};

export const getActivityLogs = async (req, res) => {
  try {
    const logs = await ActivityLog.find().sort({ createdAt: -1 }).limit(100);
    res.json({ logs });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load logs.' });
  }
};
