import { Router } from 'express';
import {
  getSystemAuthStatus,
  getMe,
  localLogin,
  localRegister,
  handleClerkWebhook
} from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/status', getSystemAuthStatus);
router.get('/me', requireAuth, getMe);
router.post('/login', localLogin);
router.post('/register', localRegister);
router.post('/webhook/clerk', handleClerkWebhook);

export default router;
