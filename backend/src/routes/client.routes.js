import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import {
  getStorefrontProducts,
  validateCoupon,
  checkoutProduct,
  getMyPortalData,
  accessProtectedResource,
  createSupportTicket,
  replySupportTicket,
  joinAffiliateProgram
} from '../controllers/client.controller.js';

const router = Router();

// Public Storefront
router.get('/products', getStorefrontProducts);
router.post('/coupons/validate', validateCoupon);

// Authenticated Client Portal
router.use(requireAuth);
router.post('/checkout', checkoutProduct);
router.get('/portal', getMyPortalData);
router.get('/resources/:id/access', accessProtectedResource);
router.post('/tickets', createSupportTicket);
router.post('/tickets/:id/reply', replySupportTicket);
router.post('/affiliate/join', joinAffiliateProgram);

export default router;
