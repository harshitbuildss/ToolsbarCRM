import { Router } from 'express';
import { requireApiKey } from '../middleware/apiKey.middleware.js';
import {
  v1GetProducts,
  v1CheckAccess,
  v1SyncUser,
  v1CreateCheckoutSession
} from '../controllers/v1.controller.js';

const router = Router();
router.use(requireApiKey);

router.get('/products', v1GetProducts);
router.get('/access/check', v1CheckAccess);
router.post('/users/sync', v1SyncUser);
router.post('/checkout/session', v1CreateCheckoutSession);

export default router;
