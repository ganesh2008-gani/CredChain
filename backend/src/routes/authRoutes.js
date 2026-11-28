import { Router } from 'express';
import { getCurrentUser, login, register } from '../controllers/authController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { createRateLimiter } from '../middleware/rateLimit.js';

const router = Router();
const authLimiter = createRateLimiter({
  windowMs: 60_000,
  max: 60,
  message: 'Too many authentication attempts. Please wait a minute and try again.',
});

router.post('/login', authLimiter, login);
router.post('/register', authLimiter, register);
router.get('/me', authenticate, getCurrentUser);

export default router;
