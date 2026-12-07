import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import {
  getStorefrontProducts,
  getBuyButtonPublic,
  validateCoupon,
  checkoutProduct,
  getMyPortalData,
  accessProtectedResource,
  getProtectedPageBySlug,
  createSupportTicket,
  replySupportTicket,
  joinAffiliateProgram
} from '../controllers/client.controller.js';
import {
  getMemberTools,
  getSyncVersion,
  getExtensionSessionByProductName
} from '../controllers/admin.tools.controller.js';

const router = Router();

// Public Storefront & BuyNow Buttons
router.get('/products', getStorefrontProducts);
router.get('/buy-button/:buttonId', getBuyButtonPublic);
router.post('/coupons/validate', validateCoupon);

// Authenticated Client Portal
router.use(requireAuth);
router.post('/checkout', checkoutProduct);
router.get('/portal', getMyPortalData);
router.get('/resources/:id/access', accessProtectedResource);
router.get('/pages/:slug', getProtectedPageBySlug);
router.get('/member-tools', getMemberTools);
router.get('/sync-version', getSyncVersion);
router.get('/extension/session/:productName', getExtensionSessionByProductName);
router.post('/tickets', createSupportTicket);
router.post('/tickets/:id/reply', replySupportTicket);
router.post('/affiliate/join', joinAffiliateProgram);

export default router;
