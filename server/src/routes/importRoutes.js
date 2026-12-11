import { Router } from 'express';
import multer from 'multer';
import {
  deleteCategoryRule,
  getCategoryRules,
  importSms,
  importStatement,
} from '../controllers/importController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateObjectId } from '../middleware/validate.js';
import { AppError } from '../utils/AppError.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const isCsv =
      file.mimetype === 'text/csv' ||
      file.mimetype === 'application/vnd.ms-excel' ||
      file.originalname.toLowerCase().endsWith('.csv');
    if (!isCsv) {
      return cb(new AppError('Only .csv statement files are supported', 400));
    }
    return cb(null, true);
  },
});

const router = Router();

router.use(requireAuth);

router.post('/statement', upload.single('file'), importStatement);
router.post('/sms', importSms);
router.get('/rules', getCategoryRules);
router.delete('/rules/:id', validateObjectId(), deleteCategoryRule);

export default router;
