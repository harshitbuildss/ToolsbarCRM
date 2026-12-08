import { clerkClient } from '@clerk/express';
import User from '../models/User.js';
import Product from '../models/Product.js';
import Subscription from '../models/Subscription.js';
import Order from '../models/Order.js';
import Ticket from '../models/Ticket.js';
import ActivityLog from '../models/ActivityLog.js';
import { logActivity, generateInvoiceNumber } from '../utils/logger.js';
import { hashPassword } from '../utils/crypto.js';
import { isClerkConfigured } from '../middleware/auth.middleware.js';

export const getUsers = async (req, res) => {
  try {
    const { search = '', status = '', crmStage = '', role = '' } = req.query;
    const filter = {};

    if (status) filter.status = status;
    if (crmStage) filter.crmStage = crmStage;
    if (role) filter.role = role;
    if (search) {
      filter.$or = [
        { email: { $regex: search, $options: 'i' } },
        { name: { $regex: search, $options: 'i' } },
        { username: { $regex: search, $options: 'i' } },
        { tags: { $regex: search, $options: 'i' } }
      ];
    }

    const users = await User.find(filter).sort({ createdAt: -1 }).select('-passwordHash');
    res.json({ users });
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve users.' });
  }
};

export const getUserCrmDetail = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id).select('-passwordHash');
    if (!user) return res.status(404).json({ error: 'User not found.' });

    const [subscriptions, orders, tickets, activities] = await Promise.all([
      Subscription.find({ user: id }).populate('product', 'title price currency billingInterval').sort({ createdAt: -1 }),
      Order.find({ user: id }).populate('product', 'title').sort({ createdAt: -1 }),
      Ticket.find({ user: id }).sort({ createdAt: -1 }),
      ActivityLog.find({ user: id }).sort({ createdAt: -1 }).limit(20)
    ]);

    res.json({
      user,
      subscriptions,
      orders,
      tickets,
      activities
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load user CRM profile.' });
  }
};

export const createUserAdmin = async (req, res) => {
  try {
    const { email, name, username, phone, company, role = 'CUSTOMER', status = 'ACTIVE', crmStage = 'LEAD', tags = [], password } = req.body;
    if (!email) return res.status(400).json({ error: 'Email is required.' });

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) return res.status(409).json({ error: 'A user with this email already exists.' });

    const passwordHash = password ? await hashPassword(password) : undefined;

    const user = await User.create({
      email: email.toLowerCase(),
      name: name || email.split('@')[0],
      username: username || email.split('@')[0],
      phone,
      company,
      role,
      status,
      crmStage,
      tags,
      passwordHash
    });

    await logActivity({
      userId: user._id,
      actorEmail: req.user.email,
      module: 'USER_CRM',
      action: 'ADMIN_CREATED_USER',
      details: `Created user ${user.email} (${user.crmStage})`
    });

    res.status(201).json({ user });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create user.' });
  }
};

export const importUsersBulk = async (req, res) => {
  try {
    const { rows } = req.body; // Array of { email, name, username, status, crmStage }
    if (!Array.isArray(rows) || rows.length === 0) {
      return res.status(400).json({ error: 'Provide an array of users to import.' });
    }

    let imported = 0;
    let skipped = 0;

    for (const row of rows) {
      if (!row.email) {
        skipped++;
        continue;
      }
      const email = row.email.trim().toLowerCase();
      const exists = await User.findOne({ email });
      if (exists) {
        skipped++;
        continue;
      }
      await User.create({
        email,
        name: row.name || email.split('@')[0],
        username: row.username || email.split('@')[0],
        status: row.status || 'ACTIVE',
        crmStage: row.crmStage || 'LEAD',
        role: 'CUSTOMER'
      });
      imported++;
    }

    await logActivity({
      actorEmail: req.user.email,
      module: 'USER_CRM',
      action: 'BULK_IMPORT_USERS',
      details: `Imported ${imported} users, skipped ${skipped} duplicates`
    });

    res.json({ imported, skipped });
  } catch (err) {
    res.status(500).json({ error: 'Bulk import failed.' });
  }
};

export const updateUserCrm = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, username, phone, company, country, role, status, crmStage, tags, maxAllowedIps } = req.body;

    const user = await User.findByIdAndUpdate(
      id,
      {
        ...(name !== undefined && { name }),
        ...(username !== undefined && { username }),
        ...(phone !== undefined && { phone }),
        ...(company !== undefined && { company }),
        ...(country !== undefined && { country }),
        ...(role !== undefined && { role }),
        ...(status !== undefined && { status }),
        ...(crmStage !== undefined && { crmStage }),
        ...(maxAllowedIps !== undefined && { maxAllowedIps: maxAllowedIps === '' || maxAllowedIps === null ? null : Number(maxAllowedIps) }),
        ...(Array.isArray(tags) && { tags })
      },
      { new: true }
    ).select('-passwordHash');

    if (!user) return res.status(404).json({ error: 'User not found.' });

    await logActivity({
      userId: user._id,
      actorEmail: req.user.email,
      module: 'USER_CRM',
      action: 'UPDATED_CRM_PROFILE',
      details: `Updated status=${user.status}, stage=${user.crmStage}`
    });

    res.json({ user });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update user CRM profile.' });
  }
};

export const resetUserIps = async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { $set: { allowedIps: [], lastIp: '' } },
      { new: true }
    ).select('-passwordHash');
    if (!user) return res.status(404).json({ error: 'User not found.' });
    res.json({ user, message: 'Member IP slots reset.' });
  } catch {
    res.status(500).json({ error: 'Failed to reset member IPs.' });
  }
};

export const addUserNote = async (req, res) => {
  try {
    const { id } = req.params;
    const { content } = req.body;
    if (!content) return res.status(400).json({ error: 'Note content is required.' });

    const user = await User.findById(id);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    user.notes.unshift({
      authorName: req.user.name || req.user.email,
      authorEmail: req.user.email,
      content
    });
    await user.save();

    await logActivity({
      userId: user._id,
      actorEmail: req.user.email,
      module: 'USER_CRM',
      action: 'ADDED_CRM_NOTE',
      details: content.slice(0, 80)
    });

    res.json({ notes: user.notes });
  } catch (err) {
    res.status(500).json({ error: 'Failed to add CRM note.' });
  }
};

export const grantManualSubscription = async (req, res) => {
  try {
    const { userId, productId, durationDays = 30, recordZeroOrder = true } = req.body;

    const [user, product] = await Promise.all([
      User.findById(userId),
      Product.findById(productId)
    ]);

    if (!user || !product) {
      return res.status(404).json({ error: 'User or Product not found.' });
    }

    const start = new Date();
    const end = new Date();
    end.setDate(end.getDate() + parseInt(durationDays, 10));

    const subscription = await Subscription.create({
      user: user._id,
      product: product._id,
      status: 'ACTIVE',
      currentPeriodStart: start,
      currentPeriodEnd: end,
      gateway: 'ADMIN_MANUAL'
    });

    if (recordZeroOrder) {
      await Order.create({
        invoiceNumber: generateInvoiceNumber(),
        user: user._id,
        product: product._id,
        subtotal: 0,
        discountAmount: 0,
        amount: 0,
        currency: product.currency,
        status: 'COMPLETED',
        paymentMethod: 'manual'
      });
    }

    user.status = 'ACTIVE';
    if (user.crmStage === 'LEAD' || user.crmStage === 'CHURNED') {
      user.crmStage = 'ACTIVE_CUSTOMER';
    }
    await user.save();

    await logActivity({
      userId: user._id,
      actorEmail: req.user.email,
      module: 'SUBSCRIPTION',
      action: 'MANUAL_SUBSCRIPTION_GRANTED',
      details: `Granted ${product.title} for ${durationDays} days`
    });

    res.status(201).json({ subscription });
  } catch (err) {
    res.status(500).json({ error: 'Failed to grant subscription.' });
  }
};

export const revokeSubscription = async (req, res) => {
  try {
    const { subId } = req.params;
    const sub = await Subscription.findByIdAndUpdate(subId, { status: 'CANCELED' }, { new: true });
    if (!sub) return res.status(404).json({ error: 'Subscription not found.' });

    await logActivity({
      userId: sub.user,
      actorEmail: req.user.email,
      module: 'SUBSCRIPTION',
      action: 'SUBSCRIPTION_REVOKED',
      details: `Revoked subscription ${subId}`
    });

    res.json({ subscription: sub });
  } catch (err) {
    res.status(500).json({ error: 'Failed to revoke subscription.' });
  }
};

// Set / Reset Password for any Client or Admin (syncs with Clerk + local bcrypt)
export const setUserPassword = async (req, res) => {
  try {
    const { id } = req.params;
    const { password } = req.body;
    if (!password || password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    }

    const user = await User.findById(id);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    if (['SUPER_ADMIN'].includes(user.role) && req.user.role !== 'SUPER_ADMIN') {
      return res.status(403).json({ error: 'Only Super Admin can change a Super Admin password.' });
    }

    if (isClerkConfigured() && user.clerkId) {
      await clerkClient.users.updateUser(user.clerkId, { password });
    }

    user.passwordHash = await hashPassword(password);
    await user.save();

    await logActivity({
      userId: user._id,
      actorEmail: req.user.email,
      module: 'USER_CRM',
      action: 'PASSWORD_UPDATED',
      details: `Updated password for ${user.email}`
    });

    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    console.error('Set password error:', err);
    res.status(400).json({ error: err.errors?.[0]?.message || 'Failed to update password.' });
  }
};

// Temporary or Permanent Account Blocking / Unblocking (syncs with Clerk ban/unban)
export const blockOrUnblockUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { action, blockType = 'PERMANENT', durationHours = 24, reason = '' } = req.body;
    const user = await User.findById(id);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    if (String(user._id) === String(req.user._id)) {
      return res.status(400).json({ error: 'You cannot block your own account.' });
    }
    if (user.role === 'SUPER_ADMIN' && req.user.role !== 'SUPER_ADMIN') {
      return res.status(403).json({ error: 'Cannot block a Super Admin.' });
    }

    if (action === 'UNBLOCK') {
      user.status = 'ACTIVE';
      user.blockType = 'NONE';
      user.blockedUntil = null;
      user.blockReason = '';
      if (isClerkConfigured() && user.clerkId) {
        try { await clerkClient.users.unbanUser(user.clerkId); } catch {}
      }
    } else {
      user.status = 'SUSPENDED';
      user.blockType = blockType === 'TEMPORARY' ? 'TEMPORARY' : 'PERMANENT';
      user.blockReason = reason;
      if (user.blockType === 'TEMPORARY') {
        const until = new Date();
        until.setHours(until.getHours() + Number(durationHours || 24));
        user.blockedUntil = until;
      } else {
        user.blockedUntil = null;
      }
      if (isClerkConfigured() && user.clerkId) {
        try { await clerkClient.users.banUser(user.clerkId); } catch {}
      }
    }

    await user.save();

    await logActivity({
      userId: user._id,
      actorEmail: req.user.email,
      module: 'USER_CRM',
      action: action === 'UNBLOCK' ? 'ACCOUNT_UNBLOCKED' : `ACCOUNT_BLOCKED_${user.blockType}`,
      details: `${user.email}${reason ? ` - ${reason}` : ''}`
    });

    res.json({ user });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update block status.' });
  }
};

// Delete User (CRUD Delete + optional Clerk deletion)
export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    if (String(user._id) === String(req.user._id)) {
      return res.status(400).json({ error: 'Cannot delete your own account.' });
    }
    if (user.role === 'SUPER_ADMIN' && req.user.role !== 'SUPER_ADMIN') {
      return res.status(403).json({ error: 'Only Super Admin can delete a Super Admin.' });
    }

    if (isClerkConfigured() && user.clerkId) {
      try { await clerkClient.users.deleteUser(user.clerkId); } catch {}
    }

    await Subscription.deleteMany({ user: user._id });
    await User.findByIdAndDelete(id);

    await logActivity({
      actorEmail: req.user.email,
      module: 'USER_CRM',
      action: 'USER_DELETED',
      details: `Deleted account ${user.email}`
    });

    res.json({ message: 'User deleted permanently.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete user.' });
  }
};
