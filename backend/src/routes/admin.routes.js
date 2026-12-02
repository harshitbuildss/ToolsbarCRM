import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import { requireAdmin } from '../middleware/admin.middleware.js';
import { getDashboardOverview } from '../controllers/admin.dashboard.controller.js';
import {
  getUsers,
  getUserCrmDetail,
  createUserAdmin,
  importUsersBulk,
  updateUserCrm,
  addUserNote,
  grantManualSubscription,
  revokeSubscription
} from '../controllers/admin.crm.controller.js';
import {
  getAdminProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  getCoupons,
  createCoupon,
  toggleCoupon,
  deleteCoupon,
  getAdminResources,
  createResource,
  updateResource,
  deleteResource,
  getAllOrders,
  refundOrder
} from '../controllers/admin.catalog.controller.js';
import {
  getAdminTickets,
  replyToTicketAdmin,
  getAdminAffiliates,
  createAffiliateAdmin,
  markCommissionPaid,
  getSiteSettings,
  updateSiteSettings,
  getActivityLogs
} from '../controllers/admin.ops.controller.js';

const router = Router();
router.use(requireAuth, requireAdmin);

// Dashboard
router.get('/overview', getDashboardOverview);

// Users & CRM
router.get('/users', getUsers);
router.post('/users', createUserAdmin);
router.post('/users/import', importUsersBulk);
router.get('/users/:id', getUserCrmDetail);
router.patch('/users/:id', updateUserCrm);
router.post('/users/:id/notes', addUserNote);
router.post('/subscriptions/grant', grantManualSubscription);
router.post('/subscriptions/:subId/revoke', revokeSubscription);

// Products
router.get('/products', getAdminProducts);
router.post('/products', createProduct);
router.put('/products/:id', updateProduct);
router.delete('/products/:id', deleteProduct);

// Coupons
router.get('/coupons', getCoupons);
router.post('/coupons', createCoupon);
router.patch('/coupons/:id/toggle', toggleCoupon);
router.delete('/coupons/:id', deleteCoupon);

// Protect Content (Resources)
router.get('/resources', getAdminResources);
router.post('/resources', createResource);
router.put('/resources/:id', updateResource);
router.delete('/resources/:id', deleteResource);

// Orders / Payments
router.get('/orders', getAllOrders);
router.post('/orders/:id/refund', refundOrder);

// Helpdesk
router.get('/tickets', getAdminTickets);
router.post('/tickets/:id/reply', replyToTicketAdmin);

// Affiliates
router.get('/affiliates', getAdminAffiliates);
router.post('/affiliates', createAffiliateAdmin);
router.post('/affiliates/commissions/:id/pay', markCommissionPaid);

// Settings & Logs
router.get('/settings', getSiteSettings);
router.put('/settings', updateSiteSettings);
router.get('/logs', getActivityLogs);

export default router;
