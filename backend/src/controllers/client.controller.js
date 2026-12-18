import Product from '../models/Product.js';
import ProtectedResource from '../models/ProtectedResource.js';
import Subscription from '../models/Subscription.js';
import Order from '../models/Order.js';
import Coupon from '../models/Coupon.js';
import Ticket from '../models/Ticket.js';
import User from '../models/User.js';
import { Affiliate, AffiliateCommission } from '../models/Affiliate.js';
import BuyButton from '../models/BuyButton.js';
import SiteSettings from '../models/SiteSettings.js';
import { logActivity, generateInvoiceNumber } from '../utils/logger.js';
import { decryptPayload } from '../utils/crypto.js';
import { redisGetJson, redisSetJson } from '../utils/redis.js';

export const getStorefrontProducts = async (req, res) => {
  try {
    const cached = await redisGetJson('tb:storefront_products');
    if (cached) {
      return res.json(cached);
    }

    const [products, settings] = await Promise.all([
      Product.find({ isActive: true })
        .populate('protectedResources', 'title resourceType slug')
        .populate('bundledProducts', 'title slug price currency paymentLink customQrCodeUrl')
        .sort({ sortOrder: 1, price: 1 })
        .lean(),
      SiteSettings.findOne({ key: 'global' })
        .select('universalQrUrl universalUpiId')
        .lean()
    ]);

    const payload = {
      products,
      universalQrUrl: settings?.universalQrUrl || '',
      universalUpiId: settings?.universalUpiId || ''
    };
    await redisSetJson('tb:storefront_products', payload, 300);
    res.json(payload);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load products.' });
  }
};

export const getBuyButtonPublic = async (req, res) => {
  try {
    const btn = await BuyButton.findOne({ buttonId: req.params.buttonId, isActive: true })
      .populate({
        path: 'product',
        populate: [
          { path: 'protectedResources', select: 'title resourceType' },
          { path: 'bundledProducts', select: 'title price currency' }
        ]
      });
    if (!btn || !btn.product) return res.status(404).json({ error: 'Checkout button not found.' });
    btn.clicks += 1;
    await btn.save();
    res.json({ button: btn });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load checkout button.' });
  }
};

export const validateCoupon = async (req, res) => {
  try {
    const { code, productId } = req.body;
    const coupon = await Coupon.findOne({ code: code?.toUpperCase(), isActive: true });
    if (!coupon) return res.status(404).json({ error: 'Invalid or inactive coupon code.' });

    if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
      return res.status(400).json({ error: 'This coupon has expired.' });
    }
    if (coupon.maxUses > 0 && coupon.usedCount >= coupon.maxUses) {
      return res.status(400).json({ error: 'Coupon usage limit reached.' });
    }
    if (
      coupon.applicableProducts?.length > 0 &&
      productId &&
      !coupon.applicableProducts.some(id => String(id) === String(productId))
    ) {
      return res.status(400).json({ error: 'Coupon is not valid for this product.' });
    }

    res.json({ coupon });
  } catch (err) {
    res.status(500).json({ error: 'Failed to validate coupon.' });
  }
};

export const checkoutProduct = async (req, res) => {
  try {
    const { productId, couponCode, paymentMethod = 'razorpay', referralCode } = req.body;
    const user = req.user;

    const product = await Product.findOne({ _id: productId, isActive: true });
    if (!product) return res.status(404).json({ error: 'Product not found or unavailable.' });

    let discountAmount = 0;
    let appliedCoupon = null;

    if (couponCode) {
      const coupon = await Coupon.findOne({ code: couponCode.toUpperCase(), isActive: true });
      if (coupon && (!coupon.expiresAt || new Date(coupon.expiresAt) > new Date()) && (coupon.maxUses === 0 || coupon.usedCount < coupon.maxUses)) {
        appliedCoupon = coupon;
        if (coupon.discountType === 'PERCENT') {
          discountAmount = (product.price * coupon.discountValue) / 100;
        } else {
          discountAmount = coupon.discountValue;
        }
        discountAmount = Math.min(discountAmount, product.price);
        coupon.usedCount += 1;
        await coupon.save();
      }
    }

    const finalAmount = Math.max(0, Number((product.price - discountAmount).toFixed(2)));

    // Compute period end
    const start = new Date();
    const end = new Date(start);
    if (product.billingInterval === 'WEEK') end.setDate(end.getDate() + 7);
    else if (product.billingInterval === 'QUARTER') end.setMonth(end.getMonth() + 3);
    else if (product.billingInterval === 'YEAR') end.setFullYear(end.getFullYear() + 1);
    else if (product.billingInterval === 'LIFETIME') end.setFullYear(end.getFullYear() + 100);
    else end.setMonth(end.getMonth() + 1);

    const order = await Order.create({
      invoiceNumber: generateInvoiceNumber(),
      user: user._id,
      product: product._id,
      coupon: appliedCoupon?._id || null,
      subtotal: product.price,
      discountAmount,
      amount: finalAmount,
      currency: product.currency,
      status: 'COMPLETED',
      paymentMethod: finalAmount === 0 ? 'free' : paymentMethod,
      gatewayOrderId: `PAY_${Date.now()}`
    });

    // Activate or extend subscription
    let subscription = await Subscription.findOne({ user: user._id, product: product._id, status: 'ACTIVE' });
    if (subscription) {
      const base = subscription.currentPeriodEnd > start ? new Date(subscription.currentPeriodEnd) : start;
      if (product.billingInterval === 'YEAR') base.setFullYear(base.getFullYear() + 1);
      else if (product.billingInterval === 'LIFETIME') base.setFullYear(base.getFullYear() + 100);
      else base.setMonth(base.getMonth() + 1);
      subscription.currentPeriodEnd = base;
      await subscription.save();
    } else {
      subscription = await Subscription.create({
        user: user._id,
        product: product._id,
        status: 'ACTIVE',
        currentPeriodStart: start,
        currentPeriodEnd: end,
        gateway: paymentMethod.toUpperCase()
      });
    }

    // Update User CRM metrics
    await User.findByIdAndUpdate(user._id, {
      status: 'ACTIVE',
      crmStage: user.lifetimeValue + finalAmount > 500 ? 'VIP' : 'ACTIVE_CUSTOMER',
      $inc: { lifetimeValue: finalAmount, totalPayments: 1 }
    });

    // Credit affiliate if referred
    const refCode = referralCode || user.referredByCode;
    if (refCode && finalAmount > 0) {
      const affiliate = await Affiliate.findOne({ referralCode: refCode.toUpperCase(), isActive: true });
      if (affiliate && String(affiliate.user) !== String(user._id)) {
        const commAmount = Number(((finalAmount * affiliate.commissionRate) / 100).toFixed(2));
        await AffiliateCommission.create({
          affiliate: affiliate._id,
          referredUser: user._id,
          order: order._id,
          orderAmount: finalAmount,
          commissionAmount: commAmount,
          status: 'APPROVED'
        });
        await Affiliate.findByIdAndUpdate(affiliate._id, {
          $inc: { totalConversions: 1, totalEarned: commAmount, pendingPayout: commAmount }
        });
      }
    }

    await logActivity({
      userId: user._id,
      actorEmail: user.email,
      module: 'ORDER',
      action: 'CHECKOUT_COMPLETED',
      details: `Purchased ${product.title} (${finalAmount} ${product.currency})`
    });

    res.status(201).json({ order, subscription });
  } catch (err) {
    console.error('Checkout error:', err);
    res.status(500).json({ error: 'Checkout failed.' });
  }
};

export const getMyPortalData = async (req, res) => {
  try {
    const userId = req.user._id;
    const now = new Date();

    const [subscriptions, orders, tickets, affiliate] = await Promise.all([
      Subscription.find({ user: userId })
        .populate({
          path: 'product',
          populate: { path: 'protectedResources' }
        })
        .sort({ createdAt: -1 }),
      Order.find({ user: userId }).populate('product', 'title').sort({ createdAt: -1 }),
      Ticket.find({ user: userId }).sort({ updatedAt: -1 }),
      Affiliate.findOne({ user: userId })
    ]);

    // Collect unlocked resources from active subscriptions (expanding bundles, or all if ADMIN)
    let unlockedResources = [];
    if (['SUPER_ADMIN', 'ADMIN'].includes(req.user.role)) {
      unlockedResources = await ProtectedResource.find({ isActive: true, hideFromDashboard: { $ne: true } }).select('-payload').sort({ createdAt: -1 });
    } else {
      const activeSubs = subscriptions.filter(s => s.status === 'ACTIVE' && new Date(s.currentPeriodEnd) >= now);
      const resMap = new Map();
      const extraProductIds = [];

      // Include free-access resources
      const freeResources = await ProtectedResource.find({ isActive: true, isFreeAccess: true, hideFromDashboard: { $ne: true } }).select('-payload');
      for (const fr of freeResources) {
        resMap.set(String(fr._id), { ...fr.toObject(), unlockedVia: 'Free Access' });
      }

      for (const sub of activeSubs) {
        for (const r of sub.product?.protectedResources || []) {
          if (r.isActive && !r.hideFromDashboard && !resMap.has(String(r._id))) {
            const obj = r.toObject();
            delete obj.payload;
            resMap.set(String(r._id), { ...obj, unlockedVia: sub.product.title });
          }
        }
        if (sub.product?.isBundle && sub.product?.bundledProducts?.length) {
          extraProductIds.push(...sub.product.bundledProducts);
        }
      }

      if (extraProductIds.length > 0) {
        const bundled = await Product.find({ _id: { $in: extraProductIds } }).populate('protectedResources');
        for (const bp of bundled) {
          for (const r of bp.protectedResources || []) {
            if (r.isActive && !r.hideFromDashboard && !resMap.has(String(r._id))) {
              const obj = r.toObject();
              delete obj.payload;
              resMap.set(String(r._id), { ...obj, unlockedVia: `${bp.title} (Bundle)` });
            }
          }
        }
      }
      unlockedResources = Array.from(resMap.values());
    }

    res.json({
      subscriptions,
      unlockedResources,
      orders,
      tickets,
      affiliate
    });
  } catch (err) {
    console.error('Portal data error:', err);
    res.status(500).json({ error: 'Failed to load portal data.' });
  }
};

export const accessProtectedResource = async (req, res) => {
  try {
    const resource = await ProtectedResource.findOne({ _id: req.params.id, isActive: true });
    if (!resource) return res.status(404).json({ error: 'Resource not found.' });

    if (!['SUPER_ADMIN', 'ADMIN'].includes(req.user.role) && !resource.isFreeAccess) {
      const now = new Date();
      const activeSubs = await Subscription.find({
        user: req.user._id,
        status: 'ACTIVE',
        currentPeriodEnd: { $gte: now }
      }).populate('product', 'protectedResources isBundle bundledProducts');

      let hasAccess = activeSubs.some(sub =>
        sub.product?.protectedResources?.some(id => String(id) === String(resource._id))
      );

      if (!hasAccess) {
        const bundleIds = activeSubs.flatMap(s => (s.product?.isBundle ? s.product.bundledProducts || [] : []));
        if (bundleIds.length > 0) {
          const bundled = await Product.find({ _id: { $in: bundleIds } }).select('protectedResources');
          hasAccess = bundled.some(bp => bp.protectedResources?.some(id => String(id) === String(resource._id)));
        }
      }

      if (!hasAccess) {
        return res.status(403).json({
          error: 'Your active membership does not include this resource.',
          noAccessUrl: resource.noAccessUrl || ''
        });
      }
    }

    resource.accessCount += 1;
    await resource.save();

    const decrypted = resource.toObject();
    decrypted.payload = decryptPayload(decrypted.payload);

    res.json({ resource: decrypted });
  } catch (err) {
    res.status(500).json({ error: 'Failed to access resource.' });
  }
};

export const getProtectedPageBySlug = async (req, res) => {
  try {
    const resource = await ProtectedResource.findOne({
      slug: req.params.slug?.toLowerCase(),
      resourceType: 'PAGE',
      isActive: true
    });
    if (!resource) return res.status(404).json({ error: 'Protected page not found.' });

    req.params.id = resource._id;
    return accessProtectedResource(req, res);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load protected page.' });
  }
};

export const createSupportTicket = async (req, res) => {
  try {
    const { subject, category = 'GENERAL', priority = 'MEDIUM', message } = req.body;
    if (!subject || !message) return res.status(400).json({ error: 'Subject and message are required.' });

    const ticket = await Ticket.create({
      ticketNumber: `TKT-${Math.floor(1000 + Math.random() * 8999)}`,
      user: req.user._id,
      subject,
      category,
      priority,
      status: 'OPEN',
      messages: [{
        senderRole: 'CUSTOMER',
        senderName: req.user.name || req.user.email,
        senderEmail: req.user.email,
        body: message
      }]
    });

    res.status(201).json({ ticket });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create ticket.' });
  }
};

export const replySupportTicket = async (req, res) => {
  try {
    const { body } = req.body;
    const ticket = await Ticket.findOne({ _id: req.params.id, user: req.user._id });
    if (!ticket) return res.status(404).json({ error: 'Ticket not found.' });

    ticket.messages.push({
      senderRole: 'CUSTOMER',
      senderName: req.user.name || req.user.email,
      senderEmail: req.user.email,
      body
    });
    ticket.status = 'OPEN';
    await ticket.save();

    res.json({ ticket });
  } catch (err) {
    res.status(500).json({ error: 'Failed to reply to ticket.' });
  }
};

export const joinAffiliateProgram = async (req, res) => {
  try {
    let existing = await Affiliate.findOne({ user: req.user._id });
    if (existing) return res.json({ affiliate: existing });

    const baseCode = (req.user.username || req.user.email.split('@')[0])
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 8);
    const referralCode = `${baseCode}${Math.floor(10 + Math.random() * 89)}`;

    const affiliate = await Affiliate.create({
      user: req.user._id,
      referralCode,
      commissionRate: 20
    });

    res.status(201).json({ affiliate });
  } catch (err) {
    res.status(500).json({ error: 'Failed to join affiliate program.' });
  }
};
