import mongoose from 'mongoose';
import Budget from '../models/Budget.js';
import Transaction from '../models/Transaction.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { escapeRegex, getMonthDateRange } from '../utils/dateHelpers.js';

function pickBudgetFields(body) {
  const payload = {};
  if (body.category !== undefined) payload.category = body.category.trim();
  if (body.monthlyLimit !== undefined) payload.monthlyLimit = Number(body.monthlyLimit);
  if (body.month !== undefined) payload.month = body.month;
  return payload;
}

async function enrichBudgetsWithSpending(budgets, userId) {
  if (budgets.length === 0) return [];

  const uniqueMonths = [...new Set(budgets.map((b) => b.month))].sort();
  const { start } = getMonthDateRange(uniqueMonths[0]);
  const { end } = getMonthDateRange(uniqueMonths[uniqueMonths.length - 1]);

  const spendingRows = await Transaction.aggregate([
    {
      $match: {
        userId: new mongoose.Types.ObjectId(userId),
        type: 'expense',
        date: { $gte: start, $lte: end },
      },
    },
    {
      $group: {
        _id: {
          month: { $dateToString: { format: '%Y-%m', date: '$date', timezone: 'UTC' } },
          category: { $toLower: '$category' },
        },
        spent: { $sum: '$amount' },
      },
    },
  ]);

  const spentMap = new Map(
    spendingRows.map((row) => [`${row._id.month}:${row._id.category}`, row.spent])
  );

  return budgets.map((budget) => {
    const spent = Number(
      (spentMap.get(`${budget.month}:${budget.category.toLowerCase()}`) || 0).toFixed(2)
    );
    const remaining = Number((budget.monthlyLimit - spent).toFixed(2));
    const percentage =
      budget.monthlyLimit > 0
        ? Number(((spent / budget.monthlyLimit) * 100).toFixed(1))
        : spent > 0
          ? 100
          : 0;
    const isOverBudget = spent > budget.monthlyLimit;
    const status =
      percentage >= 100 || isOverBudget
        ? 'over'
        : percentage >= 75
          ? 'warning'
          : 'ok';

    return {
      ...budget,
      spent,
      remaining,
      percentage,
      isOverBudget,
      status,
    };
  });
}

export const getBudgets = asyncHandler(async (req, res) => {
  const { month, category } = req.query;
  const filter = { userId: req.userId };

  if (month) filter.month = month;
  if (category && category.trim()) {
    filter.category = new RegExp(`^${escapeRegex(category.trim())}$`, 'i');
  }

  const budgets = await Budget.find(filter)
    .sort({ month: -1, category: 1 })
    .lean();

  const enriched = await enrichBudgetsWithSpending(budgets, req.userId);

  res.json({
    count: enriched.length,
    data: enriched,
  });
});

export const getBudgetById = asyncHandler(async (req, res) => {
  const budget = await Budget.findOne({
    _id: req.params.id,
    userId: req.userId,
  }).lean();

  if (!budget) {
    throw new AppError('Budget not found', 404);
  }

  const [enriched] = await enrichBudgetsWithSpending([budget], req.userId);
  res.json({ data: enriched });
});

export const createBudget = asyncHandler(async (req, res) => {
  const budget = await Budget.create({
    ...pickBudgetFields(req.body),
    userId: req.userId,
  });
  const [enriched] = await enrichBudgetsWithSpending([budget.toObject()], req.userId);
  res.status(201).json({ data: enriched });
});

export const updateBudget = asyncHandler(async (req, res) => {
  const budget = await Budget.findOneAndUpdate(
    { _id: req.params.id, userId: req.userId },
    pickBudgetFields(req.body),
    { new: true, runValidators: true }
  ).lean();

  if (!budget) {
    throw new AppError('Budget not found', 404);
  }

  const [enriched] = await enrichBudgetsWithSpending([budget], req.userId);
  res.json({ data: enriched });
});

export const deleteBudget = asyncHandler(async (req, res) => {
  const budget = await Budget.findOneAndDelete({
    _id: req.params.id,
    userId: req.userId,
  });

  if (!budget) {
    throw new AppError('Budget not found', 404);
  }

  res.json({
    message: 'Budget deleted',
    data: { id: budget._id },
  });
});
