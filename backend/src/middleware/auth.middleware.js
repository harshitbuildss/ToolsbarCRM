import jwt from 'jsonwebtoken';
import { getAuth, clerkClient } from '@clerk/express';
import User from '../models/User.js';
import SiteSettings from '../models/SiteSettings.js';

let _cachedDefaultMaxIps = 2;
let _cachedIpFetchAt = 0;

async function getDefaultMemberMaxIps() {
  if (Date.now() - _cachedIpFetchAt < 60000) return _cachedDefaultMaxIps;
  try {
    const s = await SiteSettings.findOne({ key: 'global' }).select('defaultMemberMaxIps').lean();
    _cachedDefaultMaxIps = s?.defaultMemberMaxIps || 2;
    _cachedIpFetchAt = Date.now();
  } catch {}
  return _cachedDefaultMaxIps;
}

async function enforceMemberIpLimit(req, user) {
  if (['SUPER_ADMIN', 'ADMIN'].includes(user.role)) return null;
  const rawIp = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip || '';
  const ip = rawIp.replace(/^::ffff:/, '').trim();
  if (!ip) return null;

  const list = Array.isArray(user.allowedIps) ? user.allowedIps : [];
  const existing = list.find(entry => entry.ip === ip);
  if (existing) {
    if (!existing.lastSeenAt || Date.now() - new Date(existing.lastSeenAt).getTime() > 300000) {
      User.updateOne(
        { _id: user._id, 'allowedIps.ip': ip },
        { $set: { 'allowedIps.$.lastSeenAt': new Date(), lastIp: ip } }
      ).catch(() => {});
    }
    return null;
  }

  const maxIps = user.maxAllowedIps || (await getDefaultMemberMaxIps());
  if (list.length >= maxIps) {
    return `IP limit reached (max ${maxIps} IPs allowed for your account). Contact support or ask Admin to reset your IPs.`;
  }

  await User.updateOne(
    { _id: user._id },
    { $push: { allowedIps: { ip, lastSeenAt: new Date() } }, $set: { lastIp: ip } }
  );
  return null;
}

export const isClerkConfigured = () => {
  const key = process.env.CLERK_SECRET_KEY || '';
  return Boolean(key && !key.includes('YOUR_'));
};

/**
 * Verifies the incoming request via Clerk JWT (when configured) or fallback dev JWT.
 * Automatically provisions/syncs the User in MongoDB on first Clerk login.
 */
export const requireAuth = async (req, res, next) => {
  try {
    // 1. Clerk Authentication Path
    if (isClerkConfigured()) {
      const auth = getAuth(req);
      if (!auth || !auth.userId) {
        return res.status(401).json({ error: 'Unauthorized. Valid Clerk session required.' });
      }

      let user = await User.findOne({ clerkId: auth.userId });

      // Auto-sync user from Clerk if they haven't been synced via webhook yet
      if (!user) {
        const clerkUser = await clerkClient.users.getUser(auth.userId);
        const primaryEmail =
          clerkUser.emailAddresses?.find(e => e.id === clerkUser.primaryEmailAddressId)?.emailAddress ||
          clerkUser.emailAddresses?.[0]?.emailAddress ||
          `${auth.userId}@clerk.local`;

        const adminEmails = (process.env.ADMIN_EMAILS || '')
          .split(',')
          .map(e => e.trim().toLowerCase())
          .filter(Boolean);

        const totalUsers = await User.countDocuments();
        const emailLower = primaryEmail.toLowerCase();
        const isSuperAdminEmail = adminEmails[0] === emailLower || totalUsers === 0;
        const isAdminEmail = adminEmails.includes(emailLower);

        user = await User.findOne({ email: emailLower });
        if (user) {
          user.clerkId = auth.userId;
          user.avatarUrl = clerkUser.imageUrl || user.avatarUrl;
          user.name = `${clerkUser.firstName || ''} ${clerkUser.lastName || ''}`.trim() || user.name;
          if (isSuperAdminEmail) {
            user.role = 'SUPER_ADMIN';
            user.permissions = { manageUsers: true, manageProducts: true, manageContent: true, manageOrders: true, manageApiKeys: true, manageSettings: true, manageAdmins: true };
          } else if (isAdminEmail && user.role === 'CUSTOMER') {
            user.role = 'ADMIN';
          }
          user.lastLoginAt = new Date();
          await user.save();
        } else {
          user = await User.create({
            clerkId: auth.userId,
            email: emailLower,
            username: clerkUser.username || primaryEmail.split('@')[0],
            name: `${clerkUser.firstName || ''} ${clerkUser.lastName || ''}`.trim() || primaryEmail.split('@')[0],
            avatarUrl: clerkUser.imageUrl || '',
            role: isSuperAdminEmail ? 'SUPER_ADMIN' : isAdminEmail ? 'ADMIN' : 'CUSTOMER',
            permissions: isSuperAdminEmail
              ? { manageUsers: true, manageProducts: true, manageContent: true, manageOrders: true, manageApiKeys: true, manageSettings: true, manageAdmins: true }
              : undefined,
            status: 'ACTIVE',
            crmStage: (isSuperAdminEmail || isAdminEmail) ? 'VIP' : 'LEAD',
            lastLoginAt: new Date()
          });
        }
      }

      if (user.status === 'SUSPENDED') {
        if (user.blockType === 'TEMPORARY' && user.blockedUntil && new Date(user.blockedUntil) <= new Date()) {
          user.status = 'ACTIVE';
          user.blockType = 'NONE';
          user.blockedUntil = null;
          user.blockReason = '';
          await user.save();
          try { await clerkClient.users.unbanUser(auth.userId); } catch {}
        } else {
          const until = user.blockedUntil ? ` until ${new Date(user.blockedUntil).toLocaleString()}` : '';
          return res.status(403).json({ error: `Account blocked${until}. ${user.blockReason || ''}`.trim() });
        }
      }

      const ipErr = await enforceMemberIpLimit(req, user);
      if (ipErr) {
        return res.status(403).json({ error: ipErr });
      }

      req.user = user;
      return next();
    }

    // 2. Local Preview JWT Fallback (only active when CLERK_SECRET_KEY is not yet configured)
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized. No token provided.' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'toolsbar-cms-dev-secret-2026');
    const user = await User.findById(decoded.userId);

    if (!user) {
      return res.status(401).json({ error: 'User not found.' });
    }
    if (user.status === 'SUSPENDED') {
      return res.status(403).json({ error: 'Account is suspended.' });
    }

    const ipErr = await enforceMemberIpLimit(req, user);
    if (ipErr) {
      return res.status(403).json({ error: ipErr });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('Auth middleware error:', error.message);
    return res.status(401).json({ error: 'Invalid or expired authentication session.' });
  }
};
