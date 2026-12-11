import Transaction from '../models/Transaction.js';
import CategoryRule from '../models/CategoryRule.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { escapeRegex } from '../utils/dateHelpers.js';

function pickTransactionFields(body) {
  const payload = {};
  if (body.title !== undefined) payload.title = body.title.trim();
  if (body.amount !== undefined) payload.amount = Number(body.amount);
  if (body.type !== undefined) payload.type = body.type;
  if (body.category !== undefined) payload.category = body.category.trim();
  if (body.date !== undefined) payload.date = new Date(body.date);
  if (body.notes !== undefined) payload.notes = body.notes.trim();
  if (body.merchant !== undefined) payload.merchant = String(body.merchant).trim();
  if (body.upiRefId !== undefined) payload.upiRefId = body.upiRefId;
  if (body.source !== undefined) payload.source = body.source;
  if (body.needsReview !== undefined) payload.needsReview = Boolean(body.needsReview);
  return payload;
}

function parseEndDate(value) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T23:59:59.999Z`);
  }
  return new Date(value);
}

export const getTransactions = asyncHandler(async (req, res) => {
  const { type, category, startDate, endDate, needsReview } = req.query;
  const filter = { userId: req.userId };

  if (type) {
    filter.type = type;
  }

  if (category && category.trim()) {
    filter.category = new RegExp(`^${escapeRegex(category.trim())}$`, 'i');
  }

  if (needsReview === 'true') {
    filter.needsReview = true;
  } else if (needsReview === 'false') {
    filter.needsReview = false;
  }

  if (startDate || endDate) {
    filter.date = {};
    if (startDate) filter.date.$gte = new Date(startDate);
    if (endDate) filter.date.$lte = parseEndDate(endDate);
  }

  const transactions = await Transaction.find(filter)
    .sort({ date: -1, createdAt: -1 })
    .lean();

  res.json({
    count: transactions.length,
    data: transactions,
  });
});

export const getTransactionById = asyncHandler(async (req, res) => {
  const transaction = await Transaction.findOne({
    _id: req.params.id,
    userId: req.userId,
  }).lean();

  if (!transaction) {
    throw new AppError('Transaction not found', 404);
  }
  res.json({ data: transaction });
});

export const createTransaction = asyncHandler(async (req, res) => {
  const transaction = await Transaction.create({
    ...pickTransactionFields(req.body),
    userId: req.userId,
  });
  res.status(201).json({ data: transaction });
});

export const updateTransaction = asyncHandler(async (req, res) => {
  const transaction = await Transaction.findOneAndUpdate(
    { _id: req.params.id, userId: req.userId },
    pickTransactionFields(req.body),
    { new: true, runValidators: true }
  );

  if (!transaction) {
    throw new AppError('Transaction not found', 404);
  }

  res.json({ data: transaction });
});

export const categorizeTransaction = asyncHandler(async (req, res) => {
  const { category, rememberMerchant = false, keyword } = req.body;

  const transaction = await Transaction.findOne({
    _id: req.params.id,
    userId: req.userId,
  });

  if (!transaction) {
    throw new AppError('Transaction not found', 404);
  }

  transaction.category = category.trim();
  transaction.needsReview = false;
  await transaction.save();

  let ruleSaved = null;
  if (rememberMerchant) {
    const rawKeyword = String(
      keyword || transaction.merchant || transaction.title || ''
    )
      .trim()
      .toLowerCase();

    if (rawKeyword) {
      ruleSaved = await CategoryRule.findOneAndUpdate(
        { userId: req.userId, keyword: rawKeyword },
        {
          userId: req.userId,
          keyword: rawKeyword,
          category: transaction.category,
        },
        { upsert: true, new: true, runValidators: true }
      );
    }
  }

  res.json({
    data: {
      transaction,
      ruleSaved,
    },
  });
});

export const deleteTransaction = asyncHandler(async (req, res) => {
  const transaction = await Transaction.findOneAndDelete({
    _id: req.params.id,
    userId: req.userId,
  });

  if (!transaction) {
    throw new AppError('Transaction not found', 404);
  }

  res.json({
    message: 'Transaction deleted',
    data: { id: transaction._id },
  });
});
