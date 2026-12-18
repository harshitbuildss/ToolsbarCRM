import Product from '../models/Product.js';
import ProtectedResource from '../models/ProtectedResource.js';
import Coupon from '../models/Coupon.js';
import Order from '../models/Order.js';
import Subscription from '../models/Subscription.js';
import { logActivity } from '../utils/logger.js';
import { encryptPayload, decryptPayload } from '../utils/crypto.js';
import { redisDel } from '../utils/redis.js';

const invalidateCatalogCache = () => redisDel('tb:member_catalog', 'tb:storefront_products', 'tb:sync_version');

// --- PRODUCTS ---
export const getAdminProducts = async (req, res) => {
  try {
    const products = await Product.find()
      .populate('protectedResources', 'title resourceType')
      .populate('bundledProducts', 'title price currency slug')
      .sort({ sortOrder: 1, createdAt: -1 });

    // Attach active subscriber counts
    const counts = await Subscription.aggregate([
      { $match: { status: 'ACTIVE', currentPeriodEnd: { $gte: new Date() } } },
      { $group: { _id: '$product', count: { $sum: 1 } } }
    ]);
    const countMap = new Map(counts.map(c => [String(c._id), c.count]));

    const enriched = products.map(p => ({
      ...p.toObject(),
      activeSubscribersCount: countMap.get(String(p._id)) || 0
    }));

    res.json({ products: enriched });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load products.' });
  }
};

export const createProduct = async (req, res) => {
  try {
    const {
      title, slug, description, category, price, retailPrice = 0, currency = 'INR',
      billingType = 'RECURRING', billingInterval = 'MONTH',
      trialDays = 0, features = [], protectedResources = [],
      isBundle = false, bundledProducts = [], isPopular = false,
      showOnLanding = true, displayType = 'PACKAGE',
      paymentLink = '', customQrCodeUrl = '', sortOrder = 0
    } = req.body;

    if (!title || !slug) return res.status(400).json({ error: 'Title and slug are required.' });

    const product = await Product.create({
      title,
      slug: slug.toLowerCase(),
      description,
      category,
      price: Number(price) || 0,
      retailPrice: Number(retailPrice) || 0,
      currency,
      billingType,
      billingInterval,
      trialDays: Number(trialDays) || 0,
      features,
      protectedResources,
      isBundle: Boolean(isBundle),
      bundledProducts: isBundle ? bundledProducts : [],
      isPopular: Boolean(isPopular),
      showOnLanding: showOnLanding !== false,
      displayType: ['PACKAGE', 'TOOL', 'BOTH'].includes(displayType) ? displayType : 'PACKAGE',
      paymentLink,
      customQrCodeUrl,
      sortOrder: Number(sortOrder) || 0
    });

    await logActivity({
      actorEmail: req.user.email,
      module: 'PRODUCT',
      action: 'CREATED_PRODUCT',
      details: `${product.title} (${product.price} ${product.currency})`
    });

    await invalidateCatalogCache();
    res.status(201).json({ product });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create product. Slug may already exist.' });
  }
};

export const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = { ...req.body };
    if (updates.price !== undefined) updates.price = Number(updates.price) || 0;
    if (updates.retailPrice !== undefined) updates.retailPrice = Number(updates.retailPrice) || 0;
    const product = await Product.findByIdAndUpdate(id, updates, { new: true })
      .populate('protectedResources', 'title resourceType');
    if (!product) return res.status(404).json({ error: 'Product not found.' });

    await logActivity({
      actorEmail: req.user.email,
      module: 'PRODUCT',
      action: 'UPDATED_PRODUCT',
      details: product.title
    });

    await invalidateCatalogCache();
    res.json({ product });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update product.' });
  }
};

export const deleteProduct = async (req, res) => {
  try {
    await Product.findByIdAndDelete(req.params.id);
    await invalidateCatalogCache();
    res.json({ message: 'Product deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete product.' });
  }
};

// --- COUPONS ---
export const getCoupons = async (req, res) => {
  try {
    const coupons = await Coupon.find().populate('applicableProducts', 'title').sort({ createdAt: -1 });
    res.json({ coupons });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load coupons.' });
  }
};

export const createCoupon = async (req, res) => {
  try {
    const { code, description, discountType, discountValue, maxUses = 0, expiresAt, applicableProducts = [] } = req.body;
    if (!code || discountValue === undefined) {
      return res.status(400).json({ error: 'Coupon code and discount value are required.' });
    }
    const coupon = await Coupon.create({
      code: code.toUpperCase(),
      description,
      discountType: discountType || 'PERCENT',
      discountValue: Number(discountValue),
      maxUses: Number(maxUses) || 0,
      expiresAt: expiresAt || null,
      applicableProducts
    });

    await logActivity({
      actorEmail: req.user.email,
      module: 'COUPON',
      action: 'CREATED_COUPON',
      details: `${coupon.code} (${coupon.discountValue} ${coupon.discountType})`
    });

    res.status(201).json({ coupon });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create coupon. Code may already exist.' });
  }
};

export const toggleCoupon = async (req, res) => {
  try {
    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) return res.status(404).json({ error: 'Coupon not found.' });
    coupon.isActive = !coupon.isActive;
    await coupon.save();
    res.json({ coupon });
  } catch (err) {
    res.status(500).json({ error: 'Failed to toggle coupon.' });
  }
};

export const deleteCoupon = async (req, res) => {
  try {
    await Coupon.findByIdAndDelete(req.params.id);
    res.json({ message: 'Coupon deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete coupon.' });
  }
};

// --- PROTECTED RESOURCES (Protect Content) ---
export const getAdminResources = async (req, res) => {
  try {
    const { type } = req.query;
    const filter = type ? { resourceType: type } : {};
    const resources = await ProtectedResource.find(filter).sort({ createdAt: -1 });

    // Find which products include each resource
    const products = await Product.find().select('title protectedResources');
    const enriched = resources.map(r => {
      const linkedPlans = products
        .filter(p => p.protectedResources.some(id => String(id) === String(r._id)))
        .map(p => ({ _id: p._id, title: p.title }));
      const obj = r.toObject();
      obj.payload = decryptPayload(obj.payload);
      return { ...obj, linkedPlans };
    });

    res.json({ resources: enriched });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load protected resources.' });
  }
};

export const createResource = async (req, res) => {
  try {
    const {
      title, slug, description, resourceType = 'LINK', category = 'General',
      payload, fileSizeLabel = '', linkedProductIds = [],
      hideFromDashboard = false, displayInsideLayout = true, template = 'saas-card',
      isFreeAccess = false, noAccessUrl = ''
    } = req.body;
    if (!title || !payload) return res.status(400).json({ error: 'Title and Payload are required.' });

    const cleanSlug = slug
      ? slug.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/(^-|-$)/g, '')
      : (resourceType === 'PAGE' ? title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') : undefined);

    const resource = await ProtectedResource.create({
      title,
      ...(cleanSlug && { slug: cleanSlug }),
      description,
      resourceType,
      category,
      payload,
      fileSizeLabel,
      hideFromDashboard: Boolean(hideFromDashboard),
      displayInsideLayout: Boolean(displayInsideLayout),
      template,
      isFreeAccess: Boolean(isFreeAccess),
      noAccessUrl
    });

    if (Array.isArray(linkedProductIds) && linkedProductIds.length > 0) {
      await Product.updateMany(
        { _id: { $in: linkedProductIds } },
        { $addToSet: { protectedResources: resource._id } }
      );
    }

    await logActivity({
      actorEmail: req.user.email,
      module: 'RESOURCE',
      action: 'CREATED_PROTECTED_RESOURCE',
      details: `${resource.title} [${resource.resourceType}]`
    });

    await invalidateCatalogCache();
    res.status(201).json({ resource });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create resource.' });
  }
};

export const updateResource = async (req, res) => {
  try {
    const { linkedProductIds, ...rest } = req.body;
    const updateData = { ...rest };
    if (updateData.slug) {
      updateData.slug = updateData.slug.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/(^-|-$)/g, '');
    }
    if (updateData.payload) {
      updateData.payload = encryptPayload(updateData.payload);
    }
    const resource = await ProtectedResource.findByIdAndUpdate(req.params.id, updateData, { new: true });
    if (!resource) return res.status(404).json({ error: 'Resource not found.' });

    if (Array.isArray(linkedProductIds)) {
      await Product.updateMany({}, { $pull: { protectedResources: resource._id } });
      if (linkedProductIds.length > 0) {
        await Product.updateMany(
          { _id: { $in: linkedProductIds } },
          { $addToSet: { protectedResources: resource._id } }
        );
      }
    }
    await invalidateCatalogCache();
    res.json({ resource });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update resource.' });
  }
};

export const deleteResource = async (req, res) => {
  try {
    await ProtectedResource.findByIdAndDelete(req.params.id);
    await Product.updateMany({}, { $pull: { protectedResources: req.params.id } });
    await invalidateCatalogCache();
    res.json({ message: 'Resource deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete resource.' });
  }
};

// --- ORDERS / PAYMENTS ---
export const getAllOrders = async (req, res) => {
  try {
    const { status } = req.query;
    const filter = status ? { status } : {};
    const orders = await Order.find(filter)
      .populate('user', 'name username email')
      .populate('product', 'title')
      .sort({ createdAt: -1 })
      .limit(100);
    res.json({ orders });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load orders.' });
  }
};

export const refundOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    order.status = 'REFUNDED';
    await order.save();

    await logActivity({
      userId: order.user,
      actorEmail: req.user.email,
      module: 'ORDER',
      action: 'ORDER_REFUNDED',
      details: `Refunded invoice ${order.invoiceNumber} (${order.amount} ${order.currency})`
    });

    res.json({ order });
  } catch (err) {
    res.status(500).json({ error: 'Failed to refund order.' });
  }
};
