import { Router } from 'express';
import { getAnalyticsSummary } from '../controllers/analyticsController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateMonthQuery } from '../middleware/validate.js';

const router = Router();

router.use(requireAuth);
router.get('/summary', validateMonthQuery, getAnalyticsSummary);

export default router;
