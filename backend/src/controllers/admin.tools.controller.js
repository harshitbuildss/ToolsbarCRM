import ToolSession from '../models/ToolSession.js';
import Product from '../models/Product.js';
import Subscription from '../models/Subscription.js';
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
    const allowedProductIds = await getUnlockedProductIdsForUser(req.user);
    const allTools = await ToolSession.find({ isActive: true })
      .populate('linkedProducts', 'title')
      .sort({ category: 1, productName: 1 });

    const tools = allTools.map(t => {
      const unlocked =
        allowedProductIds === null ||
        (t.linkedProducts || []).length === 0 ||
        t.linkedProducts.some(lp => allowedProductIds.has(String(lp._id)));

      return {
        _id: t._id,
        productName: t.productName,
        displayName: t.displayName || t.productName,
        category: t.category,
        redirectUrl: t.redirectUrl,
        dataType: t.dataType,
        unlocked,
        updatedAt: t.updatedAt
      };
    });

    const activeSubsCount = await Subscription.countDocuments({
      user: req.user._id,
      status: 'ACTIVE',
      currentPeriodEnd: { $gte: new Date() }
    });

    res.json({
      tools,
      stats: {
        activeSubscriptions: activeSubsCount,
        unlockedTools: tools.filter(t => t.unlocked).length,
        totalTools: tools.length
      }
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load member tools.' });
  }
};

export const getExtensionSessionByProductName = async (req, res) => {
  try {
    const { productName } = req.params;
    const tool = await ToolSession.findOne({ productName: decodeURIComponent(productName), isActive: true });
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
