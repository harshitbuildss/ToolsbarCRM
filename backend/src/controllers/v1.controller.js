import User from '../models/User.js';
import Product from '../models/Product.js';
import Subscription from '../models/Subscription.js';
import ProtectedResource from '../models/ProtectedResource.js';
import BuyButton from '../models/BuyButton.js';
import { decryptPayload } from '../utils/crypto.js';

// Helper to expand bundle product IDs
async function expandActiveProductIds(subs) {
  const directIds = subs.map(s => s.product?._id || s.product).filter(Boolean);
  const products = await Product.find({ _id: { $in: directIds } }).select('isBundle bundledProducts protectedResources');
  const allProductIds = new Set(directIds.map(String));
  const resourceIds = new Set();

  for (const p of products) {
    (p.protectedResources || []).forEach(r => resourceIds.add(String(r)));
    if (p.isBundle && p.bundledProducts?.length) {
      p.bundledProducts.forEach(bp => allProductIds.add(String(bp)));
    }
  }

  if (allProductIds.size > products.length) {
    const bundled = await Product.find({ _id: { $in: Array.from(allProductIds) } }).select('protectedResources');
    for (const bp of bundled) {
      (bp.protectedResources || []).forEach(r => resourceIds.add(String(r)));
    }
  }

  return { allProductIds, resourceIds };
}

// GET /api/v1/products
export const v1GetProducts = async (req, res) => {
  try {
    const products = await Product.find({ isActive: true })
      .populate('bundledProducts', 'title slug price currency')
      .select('title slug description category price currency billingType billingInterval isBundle bundledProducts features');
    res.json({ products });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch products.' });
  }
};

// GET /api/v1/access/check?email=...&productSlug=...&resourceSlug=...
export const v1CheckAccess = async (req, res) => {
  try {
    const { email, productSlug, resourceSlug } = req.query;
    if (!email) return res.status(400).json({ error: 'email query param is required.' });

    const user = await User.findOne({ email: String(email).toLowerCase() });
    if (!user || user.status === 'SUSPENDED') {
      return res.json({ hasAccess: false, reason: 'user_not_found_or_suspended' });
    }

    const activeSubs = await Subscription.find({
      user: user._id,
      status: 'ACTIVE',
      currentPeriodEnd: { $gte: new Date() }
    }).populate('product', 'slug title');

    const { allProductIds, resourceIds } = await expandActiveProductIds(activeSubs);

    let hasAccess = activeSubs.length > 0;

    if (productSlug) {
      const targetProd = await Product.findOne({ slug: String(productSlug).toLowerCase() });
      hasAccess = Boolean(targetProd && allProductIds.has(String(targetProd._id)));
    }

    let resource = null;
    if (resourceSlug) {
      const targetRes = await ProtectedResource.findOne({ slug: String(resourceSlug).toLowerCase(), isActive: true });
      hasAccess = Boolean(targetRes && resourceIds.has(String(targetRes._id)));
      if (hasAccess && targetRes) {
        resource = {
          title: targetRes.title,
          slug: targetRes.slug,
          resourceType: targetRes.resourceType,
          payload: decryptPayload(targetRes.payload)
        };
      }
    }

    res.json({
      hasAccess,
      user: { email: user.email, name: user.name, status: user.status, crmStage: user.crmStage },
      activePlans: activeSubs.map(s => ({ title: s.product?.title, slug: s.product?.slug, expiresAt: s.currentPeriodEnd })),
      ...(resource && { resource })
    });
  } catch (err) {
    res.status(500).json({ error: 'Access check failed.' });
  }
};

// POST /api/v1/users/sync
export const v1SyncUser = async (req, res) => {
  try {
    const { email, name, tags = [], crmStage = 'LEAD' } = req.body;
    if (!email) return res.status(400).json({ error: 'email is required.' });

    let user = await User.findOne({ email: email.toLowerCase() });
    if (user) {
      if (name) user.name = name;
      if (tags.length) user.tags = Array.from(new Set([...user.tags, ...tags]));
      await user.save();
    } else {
      user = await User.create({
        email: email.toLowerCase(),
        username: email.split('@')[0],
        name: name || email.split('@')[0],
        tags,
        crmStage,
        status: 'PENDING'
      });
    }

    res.json({ user: { id: user._id, email: user.email, name: user.name, status: user.status, crmStage: user.crmStage } });
  } catch (err) {
    res.status(500).json({ error: 'Failed to sync user.' });
  }
};

// POST /api/v1/checkout/session
export const v1CreateCheckoutSession = async (req, res) => {
  try {
    const { productSlug } = req.body;
    const product = await Product.findOne({ slug: productSlug, isActive: true });
    if (!product) return res.status(404).json({ error: 'Product not found.' });

    const btn = await BuyButton.findOne({ product: product._id, isActive: true });
    const baseUrl = process.env.CORS_ORIGIN || 'https://toolsbarcrm.vercel.app';
    const checkoutUrl = btn ? `${baseUrl}/buy/${btn.buttonId}` : `${baseUrl}/store`;

    res.json({ checkoutUrl, product: { title: product.title, price: product.price, currency: product.currency } });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create checkout link.' });
  }
};
