import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import { requireAdmin } from '../middleware/admin.middleware.js';
import {
  getCloudTools,
  createCloudTool,
  updateCloudTool,
  deleteCloudTool,
  checkProxyConnection,
  getProxySettings,
  saveProxySetting,
  deleteProxySetting,
  fetchProviderProxy,
  getCloudAnalytics,
  launchCloudTool,
  requireCloudProxySecret,
  internalResolveTool,
  internalVerifyHandoff,
  internalValidateSession,
  internalTrackUsage
} from '../controllers/cloud.controller.js';

const router = Router();

// Internal Python Cloud Proxy endpoints (signed by X-Cloud-Secret)
router.get('/internal/resolve', requireCloudProxySecret, internalResolveTool);
router.post('/internal/verify-handoff', requireCloudProxySecret, internalVerifyHandoff);
router.post('/internal/validate-session', requireCloudProxySecret, internalValidateSession);
router.post('/internal/track-usage', requireCloudProxySecret, internalTrackUsage);

// Member launch endpoint (Clerk-authenticated, returns signed HMAC launch URL)
router.post('/client/launch/:slug', requireAuth, launchCloudTool);

// Admin Cloud Panel endpoints
router.use('/admin', requireAuth, requireAdmin);
router.get('/admin/tools', getCloudTools);
router.post('/admin/tools', createCloudTool);
router.put('/admin/tools/:id', updateCloudTool);
router.delete('/admin/tools/:id', deleteCloudTool);
router.post('/admin/proxy-check', checkProxyConnection);
router.post('/admin/proxy-fetch', fetchProviderProxy);
router.get('/admin/proxy-settings', getProxySettings);
router.post('/admin/proxy-settings', saveProxySetting);
router.delete('/admin/proxy-settings/:id', deleteProxySetting);
router.get('/admin/analytics/:toolId', getCloudAnalytics);

export default router;
