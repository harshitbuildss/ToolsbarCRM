import jwt from 'jsonwebtoken';
import { Webhook } from 'svix';
import User from '../models/User.js';
import { isClerkConfigured } from '../middleware/auth.middleware.js';
import { getDbStatus } from '../config/db.js';
import { logActivity } from '../utils/logger.js';
import { hashPassword, verifyPassword } from '../utils/crypto.js';

export const getSystemAuthStatus = async (req, res) => {
  res.json({
    clerkConfigured: isClerkConfigured(),
    db: getDbStatus()
  });
};

export const getMe = async (req, res) => {
  res.json({ user: req.user });
};

// Local preview login (only used if CLERK_SECRET_KEY is not set)
export const localLogin = async (req, res) => {
  try {
    if (isClerkConfigured()) {
      return res.status(400).json({ error: 'Clerk is enabled. Please authenticate via Clerk.' });
    }

    const { email, password } = req.body;
    const user = await User.findOne({ email: email?.toLowerCase() }).select('+passwordHash');

    if (!user || !user.passwordHash) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const match = await verifyPassword(password, user.passwordHash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    user.lastLoginAt = new Date();
    await user.save();

    const token = jwt.sign(
      { userId: user._id, role: user.role },
      process.env.JWT_SECRET || 'toolsbar-cms-dev-secret-2026',
      { expiresIn: '7d' }
    );

    const safeUser = user.toObject();
    delete safeUser.passwordHash;
    res.json({ user: safeUser, token });
  } catch (err) {
    res.status(500).json({ error: 'Login failed.' });
  }
};

export const localRegister = async (req, res) => {
  try {
    if (isClerkConfigured()) {
      return res.status(400).json({ error: 'Clerk is enabled. Please sign up via Clerk.' });
    }

    const { email, password, name } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ error: 'Email is already registered.' });
    }

    const count = await User.countDocuments();
    const role = count === 0 ? 'ADMIN' : 'CUSTOMER';
    const passwordHash = await hashPassword(password);

    const user = await User.create({
      email: email.toLowerCase(),
      username: email.split('@')[0],
      name: name || email.split('@')[0],
      passwordHash,
      role,
      status: 'ACTIVE',
      crmStage: role === 'ADMIN' ? 'VIP' : 'LEAD',
      lastLoginAt: new Date()
    });

    await logActivity({
      userId: user._id,
      actorEmail: user.email,
      module: 'AUTH',
      action: 'USER_REGISTERED',
      details: `New ${role} account registered`
    });

    const token = jwt.sign(
      { userId: user._id, role: user.role },
      process.env.JWT_SECRET || 'toolsbar-cms-dev-secret-2026',
      { expiresIn: '7d' }
    );

    res.status(201).json({ user, token });
  } catch (err) {
    res.status(500).json({ error: 'Registration failed.' });
  }
};

// Clerk Webhook Sync Endpoint (/api/auth/webhook/clerk)
export const handleClerkWebhook = async (req, res) => {
  try {
    const webhookSecret = process.env.CLERK_WEBHOOK_SECRET;
    if (!webhookSecret || webhookSecret.includes('YOUR_')) {
      return res.status(400).json({ error: 'Clerk webhook secret not configured.' });
    }

    const svixId = req.headers['svix-id'];
    const svixTimestamp = req.headers['svix-timestamp'];
    const svixSignature = req.headers['svix-signature'];

    if (!svixId || !svixTimestamp || !svixSignature) {
      return res.status(400).json({ error: 'Missing Svix webhook headers.' });
    }

    const wh = new Webhook(webhookSecret);
    const payloadString = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : JSON.stringify(req.body);
    const evt = wh.verify(payloadString, {
      'svix-id': svixId,
      'svix-timestamp': svixTimestamp,
      'svix-signature': svixSignature
    });

    const { type, data } = evt;
    const primaryEmail =
      data.email_addresses?.find(e => e.id === data.primary_email_address_id)?.email_address ||
      data.email_addresses?.[0]?.email_address;

    if (type === 'user.created' || type === 'user.updated') {
      const adminEmails = (process.env.ADMIN_EMAILS || '')
        .split(',')
        .map(e => e.trim().toLowerCase())
        .filter(Boolean);

      const fullName = `${data.first_name || ''} ${data.last_name || ''}`.trim();
      const existing = await User.findOne({ clerkId: data.id });

      if (existing) {
        existing.email = primaryEmail ? primaryEmail.toLowerCase() : existing.email;
        existing.name = fullName || existing.name;
        existing.username = data.username || existing.username;
        existing.avatarUrl = data.image_url || existing.avatarUrl;
        await existing.save();
      } else if (primaryEmail) {
        const isAdmin = adminEmails.includes(primaryEmail.toLowerCase());
        await User.create({
          clerkId: data.id,
          email: primaryEmail.toLowerCase(),
          username: data.username || primaryEmail.split('@')[0],
          name: fullName || primaryEmail.split('@')[0],
          avatarUrl: data.image_url || '',
          role: isAdmin ? 'ADMIN' : 'CUSTOMER',
          status: 'ACTIVE',
          crmStage: isAdmin ? 'VIP' : 'LEAD'
        });
      }
    } else if (type === 'user.deleted') {
      await User.findOneAndUpdate({ clerkId: data.id }, { status: 'SUSPENDED' });
    }

    res.json({ received: true });
  } catch (err) {
    console.error('Clerk webhook error:', err.message);
    res.status(400).json({ error: 'Webhook verification failed.' });
  }
};
