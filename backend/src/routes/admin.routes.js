import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import { requireAdmin, requireSuperAdmin } from '../middleware/admin.middleware.js';
import { getDashboardOverview } from '../controllers/admin.dashboard.controller.js';
import {
  getUsers,
  getUserCrmDetail,
  createUserAdmin,
  importUsersBulk,
  updateUserCrm,
  addUserNote,
  grantManualSubscription,
  revokeSubscription,
  setUserPassword,
  blockOrUnblockUser,
  resetUserIps,
  deleteUser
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
import {
  getAdmins,
  promoteOrCreateAdmin,
  updateAdminPermissions,
  demoteAdmin,
  getBuyButtons,
  createBuyButton,
  deleteBuyButton,
  getApiKeys,
  createApiKey,
  revokeApiKey
} from '../controllers/admin.saas.controller.js';
import {
  getAdminToolSessions,
  createToolSession,
  updateToolSession,
  deleteToolSession
} from '../controllers/admin.tools.controller.js';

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
router.post('/users/:id/reset-ips', resetUserIps);
router.post('/users/:id/notes', addUserNote);
router.post('/users/:id/password', setUserPassword);
router.post('/users/:id/block', blockOrUnblockUser);
router.delete('/users/:id', deleteUser);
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

// BuyNow Buttons
router.get('/buy-buttons', getBuyButtons);
router.post('/buy-buttons', createBuyButton);
router.delete('/buy-buttons/:id', deleteBuyButton);

// SaaS API Keys & Webhooks
router.get('/api-keys', getApiKeys);
router.post('/api-keys', createApiKey);
router.delete('/api-keys/:id', revokeApiKey);

// Cookies & Tool Sessions Update Panel (SuperAdmin & Admin)
router.get('/tool-sessions', getAdminToolSessions);
router.post('/tool-sessions', createToolSession);
router.put('/tool-sessions/:id', updateToolSession);
router.delete('/tool-sessions/:id', deleteToolSession);

// Super Admin Controls
router.get('/admins', requireSuperAdmin, getAdmins);
router.post('/admins', requireSuperAdmin, promoteOrCreateAdmin);
router.patch('/admins/:id', requireSuperAdmin, updateAdminPermissions);
router.delete('/admins/:id', requireSuperAdmin, demoteAdmin);

export default router;
