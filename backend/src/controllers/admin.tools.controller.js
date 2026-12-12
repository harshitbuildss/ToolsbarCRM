import ToolSession from '../models/ToolSession.js';
import CloudTool from '../models/CloudTool.js';
import Product from '../models/Product.js';
import ProtectedResource from '../models/ProtectedResource.js';
import Subscription from '../models/Subscription.js';
import SiteSettings from '../models/SiteSettings.js';
import { encryptPayload, decryptPayload } from '../utils/crypto.js';
import { logActivity } from '../utils/logger.js';

// --- ADMIN / SUPERADMIN: COOKIES UPDATE PANEL CRUD ---
export const getAdminToolSessions = async (req, res) => {
  try {
    const { search = '' } = req.query;
    const filter = search
      ? {
          $or: [
            { productName: { $regex: search, $options: 'i' } },
            { displayName: { $regex: search, $options: 'i' } },
            { redirectUrl: { $regex: search, $options: 'i' } }
          ]
        }
      : {};

    const sessions = await ToolSession.find(filter)
      .populate('linkedProducts', 'title')
      .sort({ updatedAt: -1 });

    const decrypted = sessions.map(s => {
      const obj = s.toObject();
      try {
        obj.sessionData = decryptPayload(obj.sessionData);
      } catch {
        obj.sessionData = '[]';
      }
      return obj;
    });

    res.json({ sessions: decrypted });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load tool sessions.' });
  }
};

export const createToolSession = async (req, res) => {
  try {
    const {
      productName, displayName, category = 'SEO',
      redirectUrl, dataType = 'Cookies', sessionData, linkedProducts = []
    } = req.body;

    if (!productName || !redirectUrl || !sessionData) {
      return res.status(400).json({ error: 'Product Name, Redirect URL, and Data JSON are required.' });
    }

    const session = await ToolSession.create({
      productName: productName.trim(),
      displayName: displayName || productName.trim(),
      category,
      redirectUrl: redirectUrl.trim(),
      dataType,
      sessionData: typeof sessionData === 'string' ? sessionData : JSON.stringify(sessionData),
      linkedProducts,
      lastUpdatedBy: req.user.email
    });

    await logActivity({
      userId: req.user._id,
      actorEmail: req.user.email,
      module: 'RESOURCE',
      action: 'CREATED_TOOL_SESSION',
      details: `${session.productName} (${session.dataType})`
    });

    res.status(201).json({ session });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create tool session. Product Name may already exist.' });
  }
};

export const updateToolSession = async (req, res) => {
  try {
    const { id } = req.params;
    const patch = { ...req.body, lastUpdatedBy: req.user.email };
    if (patch.sessionData !== undefined) {
      const str = typeof patch.sessionData === 'string' ? patch.sessionData : JSON.stringify(patch.sessionData);
      patch.sessionData = encryptPayload(str);
    }

    const updated = await ToolSession.findByIdAndUpdate(id, patch, { new: true })
      .populate('linkedProducts', 'title');

    if (!updated) return res.status(404).json({ error: 'Tool session not found.' });

    await logActivity({
      userId: req.user._id,
      actorEmail: req.user.email,
      module: 'RESOURCE',
      action: 'UPDATED_TOOL_SESSION',
      details: `${updated.productName} (${updated.dataType})`
    });

    res.json({ session: updated });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update tool session.' });
  }
};

export const deleteToolSession = async (req, res) => {
  try {
    await ToolSession.findByIdAndDelete(req.params.id);
    res.json({ message: 'Tool session deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete tool session.' });
  }
};

// --- MEMBER DASHBOARD & EXTENSION ENDPOINTS ---
async function getUnlockedProductIdsForUser(user) {
  if (['SUPER_ADMIN', 'ADMIN'].includes(user.role)) {
    return null; // null = unrestricted access to all active tools
  }
  const activeSubs = await Subscription.find({
    user: user._id,
    status: 'ACTIVE',
    currentPeriodEnd: { $gte: new Date() }
  }).populate('product', 'isBundle bundledProducts');

  const ids = new Set();
  for (const sub of activeSubs) {
    if (!sub.product) continue;
    ids.add(String(sub.product._id));
    if (sub.product.isBundle && sub.product.bundledProducts?.length) {
      sub.product.bundledProducts.forEach(bp => ids.add(String(bp)));
    }
  }
  return ids;
}

export const getMemberTools = async (req, res) => {
  try {
    const now = new Date();
    const isAdminUser = ['SUPER_ADMIN', 'ADMIN'].includes(req.user.role);

    const [activeSubs, allResources, allToolSessions, allCloudTools, allProducts] = await Promise.all([
      Subscription.find({
        user: req.user._id,
        status: 'ACTIVE',
        currentPeriodEnd: { $gte: now }
      }).populate('product', 'isBundle bundledProducts protectedResources title').lean(),
      ProtectedResource.find({ isActive: true, hideFromDashboard: { $ne: true } }).select('-payload').sort({ createdAt: -1 }).lean(),
      ToolSession.find({ isActive: true }).select('-sessionData').populate('linkedProducts', 'title').sort({ productName: 1 }).lean(),
      CloudTool.find({ isActive: true }).select('-cookieData').populate('linkedProducts', 'title').sort({ displayName: 1 }).lean(),
      Product.find({ isActive: true }).select('title description price billingCycle protectedResources isBundle bundledProducts features').lean()
    ]);

    // Expand active product IDs (including bundled products) & unlocked resource IDs
    const activeProductIds = new Set();
    const unlockedResourceIds = new Set();

    for (const sub of activeSubs) {
      if (!sub.product) continue;
      activeProductIds.add(String(sub.product._id));
      (sub.product.protectedResources || []).forEach(rid => unlockedResourceIds.add(String(rid)));
      if (sub.product.isBundle && sub.product.bundledProducts?.length) {
        sub.product.bundledProducts.forEach(bp => activeProductIds.add(String(bp)));
      }
    }

    // Add resources from bundled products
    for (const prod of allProducts) {
      if (activeProductIds.has(String(prod._id))) {
        (prod.protectedResources || []).forEach(rid => unlockedResourceIds.add(String(rid)));
      }
    }

    // Map CRM Protected Pages / Resources into tool cards (strictly coordinated with granted subscriptions for everyone)
    const crmTools = allResources
      .map(r => {
        const unlocked = Boolean(r.isFreeAccess) || unlockedResourceIds.has(String(r._id));
        return {
          _id: `res_${r._id}`,
          resourceId: r._id,
          productName: r.slug || r.title,
          displayName: r.title,
          description: r.description || '',
          category: r.category || 'General',
          resourceType: r.resourceType,
          slug: r.slug || '',
          accessUrl: r.resourceType === 'PAGE' && r.slug ? `/p/${r.slug}` : `/portal`,
          source: 'CRM_PAGE',
          unlocked,
          updatedAt: r.updatedAt
        };
      })
      .filter(t => t.unlocked);

    // Map Update Panel Tool Sessions only when explicitly linked to a granted CRM product
    const existingKeys = new Set(crmTools.map(t => t.productName.toLowerCase()));
    const sessionTools = allToolSessions
      .filter(t => (t.linkedProducts || []).length > 0 && !existingKeys.has(t.productName.toLowerCase()))
      .map(t => {
        const unlocked = t.linkedProducts.some(lp => activeProductIds.has(String(lp._id)));

        return {
          _id: `ses_${t._id}`,
          productName: t.productName,
          displayName: t.displayName || t.productName,
          description: '',
          category: t.category || 'SEO',
          resourceType: t.dataType,
          slug: '',
          accessUrl: '',
          source: 'TOOL_SESSION',
          unlocked,
          updatedAt: t.updatedAt
        };
      })
      .filter(t => t.unlocked);

    const cloudTools = allCloudTools
      .map(ct => {
        const hasLinks = (ct.linkedProducts || []).length > 0;
        const unlocked = hasLinks && ct.linkedProducts.some(lp => activeProductIds.has(String(lp._id)));
        return {
          _id: `cld_${ct._id}`,
          productName: ct.slug,
          displayName: ct.displayName,
          description: ct.customDomain || ct.targetOrigin,
          category: ct.category || 'Assets',
          resourceType: 'CLOUD_PROXY',
          slug: ct.slug,
          customDomain: ct.customDomain || '',
          accessUrl: '',
          source: 'CLOUD_TOOL',
          unlocked,
          updatedAt: ct.updatedAt
        };
      })
      .filter(t => t.unlocked);

    const tools = [...crmTools, ...sessionTools, ...cloudTools];
    const settings = await SiteSettings.findOne({ key: 'global' })
      .select('universalQrUrl universalUpiId')
      .lean();

    res.json({
      tools,
      products: allProducts,
      activeSubscriptions: activeSubs,
      universalQrUrl: settings?.universalQrUrl || '',
      universalUpiId: settings?.universalUpiId || '',
      stats: {
        activeSubscriptions: activeSubs.length,
        unlockedTools: tools.filter(t => t.unlocked).length,
        totalTools: tools.length
      }
    });
  } catch (err) {
    console.error('getMemberTools error:', err);
    res.status(500).json({ error: 'Failed to load member tools.' });
  }
};

export const getSyncVersion = async (req, res) => {
  try {
    const [sub, prod, resDoc, ts, ct] = await Promise.all([
      Subscription.findOne({ user: req.user._id }).sort({ updatedAt: -1 }).select('updatedAt status').lean(),
      Product.findOne({}).sort({ updatedAt: -1 }).select('updatedAt').lean(),
      ProtectedResource.findOne({}).sort({ updatedAt: -1 }).select('updatedAt').lean(),
      ToolSession.findOne({}).sort({ updatedAt: -1 }).select('updatedAt').lean(),
      CloudTool.findOne({}).sort({ updatedAt: -1 }).select('updatedAt').lean()
    ]);

    const parts = [
      sub?.updatedAt ? new Date(sub.updatedAt).getTime() : 0,
      sub?.status || '',
      prod?.updatedAt ? new Date(prod.updatedAt).getTime() : 0,
      resDoc?.updatedAt ? new Date(resDoc.updatedAt).getTime() : 0,
      ts?.updatedAt ? new Date(ts.updatedAt).getTime() : 0,
      ct?.updatedAt ? new Date(ct.updatedAt).getTime() : 0
    ];

    res.json({ version: parts.join(':') });
  } catch {
    res.json({ version: '0' });
  }
};

export const getExtensionSessionByProductName = async (req, res) => {
  try {
    const rawName = decodeURIComponent(req.params.productName || '').trim();
    const escaped = rawName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const tool = await ToolSession.findOne({ productName: { $regex: new RegExp(`^${escaped}$`, 'i') }, isActive: true });
    if (!tool) return res.status(404).json({ error: 'Tool session not found.' });

    const allowedProductIds = await getUnlockedProductIdsForUser(req.user);
    if (allowedProductIds !== null && (tool.linkedProducts || []).length > 0) {
      const hasAccess = tool.linkedProducts.some(id => allowedProductIds.has(String(id)));
      if (!hasAccess) {
        return res.status(403).json({ error: 'Active subscription required to launch this tool.' });
      }
    }

    const decryptedData = decryptPayload(tool.sessionData);

    res.json({
      productName: tool.productName,
      redirectUrl: tool.redirectUrl,
      dataType: tool.dataType,
      data: decryptedData
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve extension session.' });
  }
};
