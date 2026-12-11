import { Router } from 'express';
import { getMe, login, register, updateMe } from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateLoginPayload, validateRegisterPayload } from '../middleware/validate.js';

const router = Router();

router.post('/register', validateRegisterPayload, register);
router.post('/login', validateLoginPayload, login);
router.get('/me', requireAuth, getMe);
router.put('/me', requireAuth, updateMe);

export default router;
