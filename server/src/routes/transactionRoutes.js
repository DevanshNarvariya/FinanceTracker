import { Router } from 'express';
import {
  categorizeTransaction,
  createTransaction,
  deleteTransaction,
  getTransactionById,
  getTransactions,
  updateTransaction,
} from '../controllers/transactionController.js';
import { requireAuth } from '../middleware/auth.js';
import {
  validateCategorizePayload,
  validateObjectId,
  validateTransactionPayload,
  validateTransactionQuery,
} from '../middleware/validate.js';

const router = Router();

router.use(requireAuth);

router
  .route('/')
  .get(validateTransactionQuery, getTransactions)
  .post(validateTransactionPayload(false), createTransaction);

router.patch(
  '/:id/categorize',
  validateObjectId(),
  validateCategorizePayload,
  categorizeTransaction
);

router
  .route('/:id')
  .get(validateObjectId(), getTransactionById)
  .put(validateObjectId(), validateTransactionPayload(true), updateTransaction)
  .delete(validateObjectId(), deleteTransaction);

export default router;
