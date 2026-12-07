import crypto from 'crypto';
import net from 'net';
import CloudTool from '../models/CloudTool.js';
import CloudProxySetting from '../models/CloudProxySetting.js';
import CloudSession from '../models/CloudSession.js';
import Subscription from '../models/Subscription.js';
import { encryptPayload, decryptPayload } from '../utils/crypto.js';
import { logActivity } from '../utils/logger.js';

export function getCloudSecret() {
  return process.env.CLOUD_PROXY_SECRET || process.env.JWT_SECRET || 'toolsbar-cloud-secret-dev';
}

function getStartOfTodayUtc() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

function parseCookieCount(encryptedOrRaw) {
  try {
    const raw = decryptPayload(encryptedOrRaw);
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.length : 1;
  } catch {
    return 0;
  }
}

function sanitizeToolForAdmin(doc) {
  const obj = doc.toObject ? doc.toObject() : { ...doc };
  const cookieCount = parseCookieCount(obj.cookieData);
  const encryptedPrefix = typeof obj.cookieData === 'string' ? obj.cookieData.slice(0, 28) : '';
  return {
    ...obj,
    cookieData: undefined, // Never expose raw cookies to browser
    hasEncryptedCookies: cookieCount > 0,
    cookieCount,
    cookieMask: cookieCount > 0 ? `${encryptedPrefix}... (${cookieCount} cookies AES-256-GCM encrypted)` : 'No cookies stored'
  };
}

// --- ADMIN: CLOUD TOOLS CRUD ---
export const getCloudTools = async (req, res) => {
  try {
    const { search = '' } = req.query;
    const filter = search
      ? {
          $or: [
            { slug: { $regex: search, $options: 'i' } },
            { displayName: { $regex: search, $options: 'i' } },
            { customDomain: { $regex: search, $options: 'i' } },
            { targetOrigin: { $regex: search, $options: 'i' } }
          ]
        }
      : {};

    const tools = await CloudTool.find(filter)
      .populate('linkedProducts', 'title')
      .sort({ updatedAt: -1 });

    const now = new Date();
    const liveCounts = await CloudSession.aggregate([
      { $match: { status: 'ACTIVE', expiresAt: { $gt: now } } },
      { $group: { _id: '$tool', count: { $sum: 1 } } }
    ]);
    const liveMap = new Map(liveCounts.map(c => [String(c._id), c.count]));

    res.json({
      tools: tools.map(t => ({
        ...sanitizeToolForAdmin(t),
        liveUsers: liveMap.get(String(t._id)) || 0
      }))
    });
  } catch (err) {
    console.error('getCloudTools error:', err);
    res.status(500).json({ error: 'Failed to load cloud tools.' });
  }
};

export const createCloudTool = async (req, res) => {
  try {
    const {
      slug, displayName, category = 'Assets', targetOrigin, redirectPath = '/',
      customDomain = '', cookieData, userAgent, sessionTimeSeconds = 600,
      proxyConfig = {}, quotas = {}, linkedProducts = []
    } = req.body;

    if (!slug || !displayName || !targetOrigin || !cookieData) {
      return res.status(400).json({ error: 'Slug, Display Name, Target Origin, and Cookie JSON are required.' });
    }

    const cookieStr = typeof cookieData === 'string' ? cookieData.trim() : JSON.stringify(cookieData);
    try {
      const parsed = JSON.parse(cookieStr);
      if (!Array.isArray(parsed)) return res.status(400).json({ error: 'Cookie Data must be a JSON array.' });
    } catch {
      return res.status(400).json({ error: 'Cookie Data must be valid JSON.' });
    }

    const normalizedOrigin = /^https?:\/\//i.test(targetOrigin.trim())
      ? targetOrigin.trim().replace(/\/+$/, '')
      : `https://${targetOrigin.trim().replace(/\/+$/, '')}`;

    const tool = await CloudTool.create({
      slug: slug.trim().toLowerCase().replace(/[^a-z0-9-_]/g, ''),
      displayName: displayName.trim(),
      category,
      targetOrigin: normalizedOrigin,
      redirectPath: redirectPath || '/',
      customDomain: customDomain.trim().toLowerCase(),
      cookieData: cookieStr,
      userAgent: userAgent || undefined,
      sessionTimeSeconds: Number(sessionTimeSeconds) || 600,
      proxyConfig,
      quotas: {
        dailySearchLimit: Number(quotas.dailySearchLimit) || 0,
        dailyDownloadLimit: Number(quotas.dailyDownloadLimit) || 0,
        blockedPaths: Array.isArray(quotas.blockedPaths)
          ? quotas.blockedPaths.map(p => String(p).trim()).filter(Boolean)
          : [],
        allowedFeatures: Array.isArray(quotas.allowedFeatures)
          ? quotas.allowedFeatures.map(f => String(f).trim()).filter(Boolean)
          : []
      },
      linkedProducts,
      lastUpdatedBy: req.user.email
    });

    await logActivity({
      userId: req.user._id,
      actorEmail: req.user.email,
      module: 'RESOURCE',
      action: 'CREATED_CLOUD_TOOL',
      details: `${tool.slug} -> ${tool.customDomain || 'local'}`
    });

    res.status(201).json({ tool: sanitizeToolForAdmin(tool) });
  } catch (err) {
    console.error('createCloudTool error:', err);
    res.status(500).json({ error: 'Failed to create cloud tool. Slug may already exist.' });
  }
};

export const updateCloudTool = async (req, res) => {
  try {
    const { id } = req.params;
    const body = { ...req.body };
    const patch = { lastUpdatedBy: req.user.email };

    if (body.displayName !== undefined) patch.displayName = body.displayName.trim();
    if (body.category !== undefined) patch.category = body.category;
    if (body.targetOrigin !== undefined) {
      const t = body.targetOrigin.trim().replace(/\/+$/, '');
      patch.targetOrigin = /^https?:\/\//i.test(t) ? t : `https://${t}`;
    }
    if (body.redirectPath !== undefined) patch.redirectPath = body.redirectPath || '/';
    if (body.customDomain !== undefined) patch.customDomain = body.customDomain.trim().toLowerCase();
    if (body.userAgent !== undefined) patch.userAgent = body.userAgent;
    if (body.sessionTimeSeconds !== undefined) patch.sessionTimeSeconds = Number(body.sessionTimeSeconds) || 600;
    if (body.isActive !== undefined) patch.isActive = Boolean(body.isActive);
    if (body.proxyConfig !== undefined) patch.proxyConfig = body.proxyConfig;
    if (body.linkedProducts !== undefined) patch.linkedProducts = body.linkedProducts;
    if (body.quotas !== undefined) {
      patch.quotas = {
        dailySearchLimit: Number(body.quotas.dailySearchLimit) || 0,
        dailyDownloadLimit: Number(body.quotas.dailyDownloadLimit) || 0,
        blockedPaths: Array.isArray(body.quotas.blockedPaths)
          ? body.quotas.blockedPaths.map(p => String(p).trim()).filter(Boolean)
          : [],
        allowedFeatures: Array.isArray(body.quotas.allowedFeatures)
          ? body.quotas.allowedFeatures.map(f => String(f).trim()).filter(Boolean)
          : []
      };
    }
    if (body.cookieData !== undefined && String(body.cookieData).trim()) {
      const cookieStr = typeof body.cookieData === 'string' ? body.cookieData.trim() : JSON.stringify(body.cookieData);
      try {
        const parsed = JSON.parse(cookieStr);
        if (!Array.isArray(parsed)) return res.status(400).json({ error: 'Cookie Data must be a JSON array.' });
      } catch {
        return res.status(400).json({ error: 'Cookie Data must be valid JSON.' });
      }
      patch.cookieData = encryptPayload(cookieStr);
    }

    const updated = await CloudTool.findByIdAndUpdate(id, patch, { new: true })
      .populate('linkedProducts', 'title');
    if (!updated) return res.status(404).json({ error: 'Cloud tool not found.' });

    await logActivity({
      userId: req.user._id,
      actorEmail: req.user.email,
      module: 'RESOURCE',
      action: 'UPDATED_CLOUD_TOOL',
      details: `${updated.slug} (${updated.customDomain || 'local'})`
    });

    res.json({ tool: sanitizeToolForAdmin(updated) });
  } catch (err) {
    console.error('updateCloudTool error:', err);
    res.status(500).json({ error: 'Failed to update cloud tool.' });
  }
};

export const deleteCloudTool = async (req, res) => {
  try {
    await CloudTool.findByIdAndDelete(req.params.id);
    await CloudSession.deleteMany({ tool: req.params.id });
    res.json({ message: 'Cloud tool deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete cloud tool.' });
  }
};

// --- ADMIN: PROXY CHECK & PROVIDER SETTINGS ---
export const checkProxyConnection = async (req, res) => {
  const { ip, port } = req.body || {};
  if (!ip || !port) {
    return res.status(400).json({ ok: false, error: 'Incomplete proxy IP or port.' });
  }
  const portNum = Number(port);
  if (!portNum || portNum < 1 || portNum > 65535) {
    return res.status(400).json({ ok: false, error: 'Invalid port number.' });
  }

  try {
    await new Promise((resolve, reject) => {
      const socket = net.createConnection({ host: ip.trim(), port: portNum, timeout: 4500 }, () => {
        socket.end();
        resolve();
      });
      socket.on('timeout', () => {
        socket.destroy();
        reject(new Error('Proxy connection timed out'));
      });
      socket.on('error', (err) => reject(err));
    });
    res.json({ ok: true, message: `Proxy reachable at ${ip}:${portNum}` });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message || 'Proxy unreachable.' });
  }
};

export const getProxySettings = async (req, res) => {
  try {
    const items = await CloudProxySetting.find({}).sort({ provider: 1 });
    res.json({
      settings: items.map(s => {
        let partial = '***';
        try {
          const dec = decryptPayload(s.apiToken);
          partial = dec.length > 6 ? `${dec.slice(0, 4)}...` : '***';
        } catch {}
        return {
          _id: s._id,
          provider: s.provider,
          tokenPartial: partial,
          updatedAt: s.updatedAt
        };
      })
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load proxy settings.' });
  }
};

export const saveProxySetting = async (req, res) => {
  try {
    const { provider, apiToken } = req.body;
    if (!provider || !apiToken) {
      return res.status(400).json({ error: 'Provider and API Token are required.' });
    }
    const encrypted = encryptPayload(apiToken.trim());
    const doc = await CloudProxySetting.findOneAndUpdate(
      { provider },
      { provider, apiToken: encrypted, updatedBy: req.user.email },
      { upsert: true, new: true }
    );
    res.json({
      setting: {
        _id: doc._id,
        provider: doc.provider,
        tokenPartial: `${apiToken.trim().slice(0, 4)}...`
      }
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save proxy token.' });
  }
};

export const deleteProxySetting = async (req, res) => {
  try {
    await CloudProxySetting.findByIdAndDelete(req.params.id);
    res.json({ message: 'Proxy token removed.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete proxy token.' });
  }
};

export const fetchProviderProxy = async (req, res) => {
  try {
    const { provider = 'webshare' } = req.body;
    const setting = await CloudProxySetting.findOne({ provider });
    if (!setting) {
      return res.status(404).json({ error: `No API token saved for ${provider}. Add it in Proxy Settings first.` });
    }
    const token = decryptPayload(setting.apiToken);
    if (provider === 'webshare') {
      const resp = await fetch('https://proxy.webshare.io/api/v2/proxy/list/?mode=direct&page=1&page_size=10', {
        headers: { Authorization: `Token ${token}` }
      });
      if (!resp.ok) return res.status(400).json({ error: `Webshare API error (${resp.status})` });
      const data = await resp.json();
      const first = (data.results || []).find(p => p.valid) || data.results?.[0];
      if (!first) return res.status(404).json({ error: 'No proxies returned by Webshare.' });
      return res.json({
        proxy: {
          enabled: true,
          provider: 'webshare',
          ip: first.proxy_address,
          port: String(first.port),
          username: first.username,
          password: first.password
        }
      });
    }
    res.status(400).json({ error: `Auto-fetch is configured for webshare; enter ${provider} proxy details manually.` });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to fetch proxy.' });
  }
};

// --- ADMIN: ANALYTICS (LIVE USERS & HISTORY) ---
export const getCloudAnalytics = async (req, res) => {
  try {
    const { toolId } = req.params;
    const now = new Date();
    await CloudSession.updateMany(
      { tool: toolId, status: 'ACTIVE', expiresAt: { $lte: now } },
      { $set: { status: 'EXPIRED' } }
    );

    const [live, history] = await Promise.all([
      CloudSession.find({ tool: toolId, status: 'ACTIVE', expiresAt: { $gt: now } })
        .sort({ startedAt: -1 })
        .lean(),
      CloudSession.find({ tool: toolId })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean()
    ]);

    res.json({ live, history });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load analytics.' });
  }
};

// --- CLIENT: LAUNCH CLOUD TOOL (SIGNED HMAC HANDOFF, ZERO COOKIES EXPOSED) ---
export const launchCloudTool = async (req, res) => {
  try {
    const slug = String(req.params.slug || '').trim().toLowerCase();
    const tool = await CloudTool.findOne({ slug, isActive: true });
    if (!tool) return res.status(404).json({ error: 'Cloud tool not found or inactive.' });

    const isAdminUser = ['SUPER_ADMIN', 'ADMIN'].includes(req.user.role);
    if (!isAdminUser && (tool.linkedProducts || []).length > 0) {
      const subs = await Subscription.find({
        user: req.user._id,
        status: 'ACTIVE',
        currentPeriodEnd: { $gte: new Date() }
      }).populate('product', 'isBundle bundledProducts');

      const activeIds = new Set();
      for (const s of subs) {
        if (!s.product) continue;
        activeIds.add(String(s.product._id));
        if (s.product.isBundle && s.product.bundledProducts?.length) {
          s.product.bundledProducts.forEach(bp => activeIds.add(String(bp)));
        }
      }
      const allowed = tool.linkedProducts.some(pid => activeIds.has(String(pid)));
      if (!allowed) {
        return res.status(403).json({ error: 'Active subscription required to access this cloud tool.' });
      }
    }

    const token = crypto.randomBytes(16).toString('hex');
    const hmac = crypto.createHmac('sha256', getCloudSecret()).update(token).digest('hex');
    const sessionToken = crypto.randomBytes(24).toString('hex');
    const expiresAt = new Date(Date.now() + (tool.sessionTimeSeconds || 600) * 1000);

    await CloudSession.create({
      tool: tool._id,
      toolSlug: tool.slug,
      user: req.user._id,
      username: req.user.username || req.user.name || req.user.email,
      email: req.user.email,
      sessionToken,
      handoffToken: token,
      status: 'PENDING',
      expiresAt
    });

    const localProxyBase = process.env.CLOUD_PROXY_PUBLIC_URL || 'http://localhost:8000';
    const baseUrl = tool.customDomain
      ? (tool.customDomain.startsWith('http') ? tool.customDomain : `https://${tool.customDomain}`)
      : `${localProxyBase}/__tb/${tool.slug}`;

    const qs = new URLSearchParams({
      token,
      hmac,
      username: req.user.username || req.user.name || '',
      email: req.user.email || '',
      user_id: String(req.user._id),
      tool: tool.slug
    });

    res.json({
      launchUrl: `${baseUrl.replace(/\/+$/, '')}/loading?${qs.toString()}`,
      localLaunchUrl: `${localProxyBase.replace(/\/+$/, '')}/__tb/${tool.slug}/loading?${qs.toString()}`,
      toolSlug: tool.slug,
      displayName: tool.displayName,
      expiresAt
    });
  } catch (err) {
    console.error('launchCloudTool error:', err);
    res.status(500).json({ error: 'Failed to initialize cloud tool session.' });
  }
};

// --- INTERNAL PYTHON PROXY BRIDGE (X-Cloud-Secret REQUIRED) ---
export const requireCloudProxySecret = (req, res, next) => {
  const provided = req.headers['x-cloud-secret'] || '';
  const expected = getCloudSecret();
  if (!provided || provided !== expected) {
    return res.status(401).json({ error: 'Invalid Cloud Proxy Secret.' });
  }
  next();
};

function buildProxyToolPayload(tool) {
  let cookies = [];
  try {
    cookies = JSON.parse(decryptPayload(tool.cookieData));
  } catch {
    cookies = [];
  }
  return {
    id: String(tool._id),
    slug: tool.slug,
    displayName: tool.displayName,
    targetOrigin: tool.targetOrigin,
    redirectPath: tool.redirectPath || '/',
    customDomain: tool.customDomain,
    userAgent: tool.userAgent,
    sessionTimeSeconds: tool.sessionTimeSeconds,
    proxyConfig: tool.proxyConfig,
    quotas: tool.quotas,
    cookies
  };
}

export const internalResolveTool = async (req, res) => {
  try {
    const host = String(req.query.host || '').split(':')[0].trim().toLowerCase();
    const slug = String(req.query.slug || '').trim().toLowerCase();

    let tool = null;
    if (slug) {
      tool = await CloudTool.findOne({ slug, isActive: true });
    } else if (host) {
      tool = await CloudTool.findOne({ customDomain: host, isActive: true });
    }
    if (!tool) return res.status(404).json({ error: 'No active CloudTool mapped to this host/slug.' });

    res.json({
      slug: tool.slug,
      displayName: tool.displayName,
      targetOrigin: tool.targetOrigin,
      customDomain: tool.customDomain
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to resolve cloud tool.' });
  }
};

export const internalVerifyHandoff = async (req, res) => {
  try {
    const { token, hmac } = req.body || {};
    if (!token || !hmac) return res.status(400).json({ error: 'Missing token or hmac.' });

    const expectedHmac = crypto.createHmac('sha256', getCloudSecret()).update(String(token)).digest('hex');
    if (hmac !== expectedHmac) {
      return res.status(403).json({ error: 'Invalid HMAC signature.' });
    }

    const session = await CloudSession.findOne({
      handoffToken: token,
      status: 'PENDING',
      expiresAt: { $gt: new Date() }
    });
    if (!session) {
      return res.status(404).json({ error: 'Handoff token expired or already used.' });
    }

    const tool = await CloudTool.findById(session.tool);
    if (!tool || !tool.isActive) {
      return res.status(404).json({ error: 'Cloud tool is inactive.' });
    }

    session.status = 'ACTIVE';
    session.handoffToken = '';
    session.startedAt = new Date();
    session.expiresAt = new Date(Date.now() + (tool.sessionTimeSeconds || 600) * 1000);
    session.lastActivityAt = new Date();
    await session.save();

    res.json({
      sessionToken: session.sessionToken,
      expiresAt: session.expiresAt,
      user: { id: String(session.user), username: session.username, email: session.email },
      tool: buildProxyToolPayload(tool)
    });
  } catch (err) {
    console.error('internalVerifyHandoff error:', err);
    res.status(500).json({ error: 'Handoff verification failed.' });
  }
};

export const internalValidateSession = async (req, res) => {
  try {
    const { sessionToken, slug, host } = req.body || {};
    if (!sessionToken) return res.status(401).json({ error: 'Missing sessionToken.' });

    const session = await CloudSession.findOne({ sessionToken }).lean();
    if (!session) return res.status(401).json({ error: 'Session not found.' });

    if (session.status !== 'ACTIVE' || session.expiresAt <= new Date()) {
      if (session.status === 'ACTIVE') {
        CloudSession.updateOne({ _id: session._id }, { $set: { status: 'EXPIRED' } }).catch(() => {});
      }
      return res.status(401).json({ error: 'Cloud session expired. Relaunch from Members Dashboard.' });
    }

    const tool = await CloudTool.findById(session.tool).lean();
    if (!tool || !tool.isActive) return res.status(404).json({ error: 'Cloud tool inactive.' });

    const cleanHost = String(host || '').split(':')[0].trim().toLowerCase();
    if (slug && tool.slug !== slug.toLowerCase()) {
      return res.status(403).json({ error: 'Session does not match this tool.' });
    }
    if (!slug && cleanHost && tool.customDomain && tool.customDomain !== cleanHost) {
      return res.status(403).json({ error: 'Session does not match this custom domain.' });
    }

    if (!session.lastActivityAt || Date.now() - new Date(session.lastActivityAt).getTime() > 30000) {
      CloudSession.updateOne({ _id: session._id }, { $set: { lastActivityAt: new Date() } }).catch(() => {});
    }

    const startOfDay = getStartOfTodayUtc();
    const todayAgg = await CloudSession.aggregate([
      { $match: { user: session.user, tool: tool._id, createdAt: { $gte: startOfDay } } },
      { $group: { _id: null, searches: { $sum: '$searchCount' }, downloads: { $sum: '$downloadCount' } } }
    ]);

    res.json({
      sessionId: String(session._id),
      expiresAt: session.expiresAt,
      usageToday: {
        searches: todayAgg[0]?.searches || 0,
        downloads: todayAgg[0]?.downloads || 0
      },
      tool: buildProxyToolPayload(tool)
    });
  } catch (err) {
    res.status(500).json({ error: 'Session validation failed.' });
  }
};

export const internalTrackUsage = async (req, res) => {
  try {
    const { sessionToken, type } = req.body || {};
    if (!sessionToken || !['search', 'download'].includes(type)) {
      return res.status(400).json({ error: 'Invalid usage tracking payload.' });
    }

    const session = await CloudSession.findOne({ sessionToken, status: 'ACTIVE', expiresAt: { $gt: new Date() } });
    if (!session) return res.status(401).json({ error: 'Session expired.' });

    const tool = await CloudTool.findById(session.tool);
    if (!tool) return res.status(404).json({ error: 'Tool not found.' });

    const limit = type === 'download'
      ? (tool.quotas?.dailyDownloadLimit || 0)
      : (tool.quotas?.dailySearchLimit || 0);

    const startOfDay = getStartOfTodayUtc();
    const todayAgg = await CloudSession.aggregate([
      { $match: { user: session.user, tool: tool._id, createdAt: { $gte: startOfDay } } },
      { $group: { _id: null, searches: { $sum: '$searchCount' }, downloads: { $sum: '$downloadCount' } } }
    ]);

    const currentUsed = type === 'download' ? (todayAgg[0]?.downloads || 0) : (todayAgg[0]?.searches || 0);
    if (limit > 0 && currentUsed >= limit) {
      return res.status(429).json({
        allowed: false,
        error: `Daily ${type} limit reached (${currentUsed}/${limit}).`,
        used: currentUsed,
        limit
      });
    }

    if (type === 'download') session.downloadCount += 1;
    else session.searchCount += 1;
    session.lastActivityAt = new Date();
    await session.save();

    res.json({ allowed: true, used: currentUsed + 1, limit });
  } catch (err) {
    res.status(500).json({ error: 'Failed to track usage.' });
  }
};
