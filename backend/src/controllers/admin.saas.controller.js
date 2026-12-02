import crypto from 'crypto';
import User from '../models/User.js';
import BuyButton from '../models/BuyButton.js';
import ApiKey from '../models/ApiKey.js';
import Product from '../models/Product.js';
import { logActivity } from '../utils/logger.js';

// --- SUPER ADMIN: ADMIN & ROLE CONTROLS ---
export const getAdmins = async (req, res) => {
  try {
    const admins = await User.find({ role: { $in: ['SUPER_ADMIN', 'ADMIN', 'SUPPORT'] } })
      .sort({ role: -1, createdAt: 1 })
      .select('-passwordHash');
    res.json({ admins });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load administrators.' });
  }
};

export const promoteOrCreateAdmin = async (req, res) => {
  try {
    const { email, name, role = 'ADMIN', permissions } = req.body;
    if (!email) return res.status(400).json({ error: 'Email is required.' });
    if (!['ADMIN', 'SUPPORT', 'SUPER_ADMIN'].includes(role)) {
      return res.status(400).json({ error: 'Invalid admin role.' });
    }

    let user = await User.findOne({ email: email.toLowerCase() });
    if (user) {
      user.role = role;
      if (permissions) user.permissions = { ...user.permissions, ...permissions };
      user.status = 'ACTIVE';
      await user.save();
    } else {
      user = await User.create({
        email: email.toLowerCase(),
        username: email.split('@')[0],
        name: name || email.split('@')[0],
        role,
        permissions: permissions || {
          manageUsers: true,
          manageProducts: true,
          manageContent: true,
          manageOrders: true,
          manageApiKeys: role === 'SUPER_ADMIN',
          manageSettings: role === 'SUPER_ADMIN',
          manageAdmins: role === 'SUPER_ADMIN'
        },
        status: 'ACTIVE',
        crmStage: 'VIP'
      });
    }

    await logActivity({
      userId: user._id,
      actorEmail: req.user.email,
      module: 'USER_CRM',
      action: 'ADMIN_ROLE_ASSIGNED',
      details: `Assigned ${role} to ${user.email}`
    });

    res.status(201).json({ admin: user });
  } catch (err) {
    res.status(500).json({ error: 'Failed to assign administrator.' });
  }
};

export const updateAdminPermissions = async (req, res) => {
  try {
    const { id } = req.params;
    const { role, permissions, status } = req.body;
    if (String(id) === String(req.user._id) && role && role !== 'SUPER_ADMIN') {
      return res.status(400).json({ error: 'You cannot demote your own Super Admin account.' });
    }

    const updated = await User.findByIdAndUpdate(
      id,
      {
        ...(role && { role }),
        ...(permissions && { permissions }),
        ...(status && { status })
      },
      { new: true }
    ).select('-passwordHash');

    if (!updated) return res.status(404).json({ error: 'Administrator not found.' });

    await logActivity({
      userId: updated._id,
      actorEmail: req.user.email,
      module: 'SETTINGS',
      action: 'UPDATED_ADMIN_PERMISSIONS',
      details: `Updated ${updated.email} (${updated.role})`
    });

    res.json({ admin: updated });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update admin permissions.' });
  }
};

export const demoteAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    if (String(id) === String(req.user._id)) {
      return res.status(400).json({ error: 'Cannot demote yourself.' });
    }
    const user = await User.findByIdAndUpdate(id, { role: 'CUSTOMER' }, { new: true }).select('-passwordHash');
    res.json({ user });
  } catch (err) {
    res.status(500).json({ error: 'Failed to demote admin.' });
  }
};

// --- BUY NOW BUTTONS ---
export const getBuyButtons = async (req, res) => {
  try {
    const buttons = await BuyButton.find()
      .populate('product', 'title price currency billingInterval isBundle')
      .sort({ createdAt: -1 });
    res.json({ buttons });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load BuyNow buttons.' });
  }
};

export const createBuyButton = async (req, res) => {
  try {
    const { title, productId, buttonText = 'Buy Now', bgColor = '#7c3aed', textColor = '#ffffff', borderRadius = 10, successUrl = '/portal', allowCoupons = true } = req.body;
    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ error: 'Product not found.' });

    const buttonId = `btn_${crypto.randomBytes(5).toString('hex')}`;
    const button = await BuyButton.create({
      buttonId,
      title: title || `${product.title} Checkout`,
      product: product._id,
      buttonText,
      bgColor,
      textColor,
      borderRadius: Number(borderRadius),
      successUrl,
      allowCoupons
    });

    const populated = await BuyButton.findById(button._id).populate('product', 'title price currency billingInterval isBundle');
    res.status(201).json({ button: populated });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create BuyNow button.' });
  }
};

export const deleteBuyButton = async (req, res) => {
  try {
    await BuyButton.findByIdAndDelete(req.params.id);
    res.json({ message: 'Button deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete button.' });
  }
};

// --- SAAS API KEYS & WEBHOOKS ---
export const getApiKeys = async (req, res) => {
  try {
    const keys = await ApiKey.find().select('-keyHash -webhookSecret').sort({ createdAt: -1 });
    res.json({ keys });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load API keys.' });
  }
};

export const createApiKey = async (req, res) => {
  try {
    const { name, platform = 'CUSTOM_APP', scopes = ['read:products', 'check:access', 'sync:users', 'create:checkout'], webhookUrl = '' } = req.body;
    if (!name) return res.status(400).json({ error: 'Integration name is required.' });

    const rawKey = `tb_live_${crypto.randomBytes(24).toString('hex')}`;
    const keyHash = crypto.createHash('sha256').update(rawKey).digest('hex');
    const webhookSecret = webhookUrl ? `whsec_${crypto.randomBytes(16).toString('hex')}` : '';

    const apiKey = await ApiKey.create({
      name,
      platform,
      keyPrefix: rawKey.slice(0, 14) + '...',
      keyHash,
      scopes,
      webhookUrl,
      webhookSecret,
      createdBy: req.user._id
    });

    await logActivity({
      userId: req.user._id,
      actorEmail: req.user.email,
      module: 'SETTINGS',
      action: 'CREATED_API_KEY',
      details: `${name} [${platform}]`
    });

    res.status(201).json({
      apiKey: {
        _id: apiKey._id,
        name: apiKey.name,
        platform: apiKey.platform,
        keyPrefix: apiKey.keyPrefix,
        scopes: apiKey.scopes,
        webhookUrl: apiKey.webhookUrl,
        isActive: apiKey.isActive,
        createdAt: apiKey.createdAt
      },
      plainTextKey: rawKey,
      webhookSecret
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create API key.' });
  }
};

export const revokeApiKey = async (req, res) => {
  try {
    await ApiKey.findByIdAndDelete(req.params.id);
    res.json({ message: 'API key revoked.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to revoke API key.' });
  }
};
