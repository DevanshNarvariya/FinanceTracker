import mongoose from 'mongoose';
import Transaction from '../models/Transaction.js';
import { asyncHandler } from '../utils/AppError.js';
import {
  formatYearMonth,
  getMonthDateRange,
  getTrailingMonths,
} from '../utils/dateHelpers.js';

export const getAnalyticsSummary = asyncHandler(async (req, res) => {
  const { month } = req.query;
  const referenceMonth = month || formatYearMonth(new Date());
  const userObjectId = new mongoose.Types.ObjectId(req.userId);

  const summaryMatch = { userId: userObjectId };
  if (month) {
    const { start, end } = getMonthDateRange(month);
    summaryMatch.date = { $gte: start, $lte: end };
  }

  const trailingMonths = getTrailingMonths(referenceMonth, 6);
  const { start: trendStart } = getMonthDateRange(trailingMonths[0]);
  const { end: trendEnd } = getMonthDateRange(trailingMonths[trailingMonths.length - 1]);

  const [totalsResult, categoryRows, trendRows] = await Promise.all([
    Transaction.aggregate([
      { $match: summaryMatch },
      {
        $group: {
          _id: '$type',
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
    ]),
    Transaction.aggregate([
      { $match: { ...summaryMatch, type: 'expense' } },
      {
        $group: {
          _id: '$category',
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { total: -1, _id: 1 } },
    ]),
    Transaction.aggregate([
      {
        $match: {
          userId: userObjectId,
          date: { $gte: trendStart, $lte: trendEnd },
        },
      },
      {
        $group: {
          _id: {
            month: { $dateToString: { format: '%Y-%m', date: '$date', timezone: 'UTC' } },
            type: '$type',
          },
          total: { $sum: '$amount' },
        },
      },
    ]),
  ]);

  let totalIncome = 0;
  let totalExpenses = 0;
  for (const row of totalsResult) {
    if (row._id === 'income') totalIncome = Number(row.total.toFixed(2));
    if (row._id === 'expense') totalExpenses = Number(row.total.toFixed(2));
  }
  const netBalance = Number((totalIncome - totalExpenses).toFixed(2));

  const categoryTotals = categoryRows.map((row) => ({
    category: row._id,
    total: Number(row.total.toFixed(2)),
    count: row.count,
    percentage:
      totalExpenses > 0
        ? Number(((row.total / totalExpenses) * 100).toFixed(1))
        : 0,
  }));

  const trendLookup = new Map();
  for (const row of trendRows) {
    trendLookup.set(`${row._id.month}:${row._id.type}`, Number(row.total.toFixed(2)));
  }

  const monthlyTrends = trailingMonths.map((m) => {
    const income = trendLookup.get(`${m}:income`) || 0;
    const expense = trendLookup.get(`${m}:expense`) || 0;
    return {
      month: m,
      income,
      expense,
      net: Number((income - expense).toFixed(2)),
    };
  });

  res.json({
    data: {
      scope: month || 'all',
      totalIncome,
      totalExpenses,
      netBalance,
      categoryTotals,
      monthlyTrends,
      monitoring: req.user
        ? {
            monthlyIncome: req.user.monthlyIncome || 0,
            monthlyExpenseTarget: req.user.monthlyExpenseTarget || 0,
            accountName: req.user.accountName || '',
            accountType: req.user.accountType || 'Savings',
            openingBalance: req.user.openingBalance || 0,
          }
        : undefined,
    },
  });
});
