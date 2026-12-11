import { Router } from 'express';
import {
  createBudget,
  deleteBudget,
  getBudgetById,
  getBudgets,
  updateBudget,
} from '../controllers/budgetController.js';
import { requireAuth } from '../middleware/auth.js';
import {
  validateBudgetPayload,
  validateMonthQuery,
  validateObjectId,
} from '../middleware/validate.js';

const router = Router();

router.use(requireAuth);

router
  .route('/')
  .get(validateMonthQuery, getBudgets)
  .post(validateBudgetPayload(false), createBudget);

router
  .route('/:id')
  .get(validateObjectId(), getBudgetById)
  .put(validateObjectId(), validateBudgetPayload(true), updateBudget)
  .delete(validateObjectId(), deleteBudget);

export default router;
