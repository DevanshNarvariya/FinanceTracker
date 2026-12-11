import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Transaction from '../models/Transaction.js';
import Budget from '../models/Budget.js';
import { signAuthToken } from '../middleware/auth.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { formatYearMonth } from '../utils/dateHelpers.js';

function sanitizeUser(user) {
  const obj = typeof user.toObject === 'function' ? user.toObject() : { ...user };
  delete obj.passwordHash;
  return obj;
}

export const register = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    password,
    phone = '',
    city = 'India (IST · UTC+5:30)',
    monthlyIncome = 0,
    incomeSource = 'Salary',
    accountName = 'Primary Savings Account',
    accountType = 'Savings',
    openingBalance = 0,
    monthlyExpenseTarget = 0,
    trackedCategories = ['Rent', 'Food', 'Travel', 'Bills', 'Other'],
    initialExpenses = [],
    categoryBudgets = [],
    logInitialIncome = true,
  } = req.body;

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail }).lean();
  if (existing) {
    throw new AppError('An account with this email already exists', 409);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const cleanIncome = Math.max(0, Number(monthlyIncome) || 0);
  const cleanOpeningBalance = Math.max(0, Number(openingBalance) || 0);
  const cleanExpenseTarget = Math.max(0, Number(monthlyExpenseTarget) || 0);
  const cleanCategories = Array.isArray(trackedCategories) && trackedCategories.length > 0
    ? trackedCategories.map((c) => String(c).trim()).filter(Boolean)
    : ['Rent', 'Food', 'Travel', 'Bills', 'Other'];

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash,
    phone: String(phone || '').trim(),
    city: String(city || '').trim() || 'India (IST · UTC+5:30)',
    monthlyIncome: cleanIncome,
    incomeSource: String(incomeSource || 'Salary').trim(),
    accountName: String(accountName || 'Primary Savings Account').trim(),
    accountType: accountType || 'Savings',
    openingBalance: cleanOpeningBalance,
    monthlyExpenseTarget: cleanExpenseTarget,
    trackedCategories: cleanCategories,
  });

  const currentMonth = formatYearMonth(new Date());
  const txToInsert = [];

  if (logInitialIncome && cleanIncome > 0) {
    txToInsert.push({
      userId: user._id,
      title: `${user.incomeSource} Credit`,
      amount: cleanIncome,
      type: 'income',
      category: user.incomeSource,
      date: new Date(`${currentMonth}-01T00:00:00.000Z`),
      notes: user.accountName ? `Account: ${user.accountName}` : 'Monthly income baseline',
    });
  }

  if (Array.isArray(initialExpenses)) {
    for (const item of initialExpenses) {
      const amt = Number(item?.amount);
      const title = String(item?.title || '').trim();
      const cat = String(item?.category || '').trim();
      if (title && cat && Number.isFinite(amt) && amt > 0) {
        const parsedDate = item.date ? new Date(item.date) : new Date();
        txToInsert.push({
          userId: user._id,
          title,
          amount: amt,
          type: 'expense',
          category: cat,
          date: Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate,
          notes: String(item.notes || (user.accountName ? `Paid from ${user.accountName}` : '')).trim(),
        });
      }
    }
  }

  if (txToInsert.length > 0) {
    await Transaction.insertMany(txToInsert);
  }

  if (Array.isArray(categoryBudgets)) {
    const budgetDocs = [];
    const seen = new Set();
    for (const b of categoryBudgets) {
      const cat = String(b?.category || '').trim();
      const limit = Number(b?.monthlyLimit);
      if (cat && Number.isFinite(limit) && limit > 0 && !seen.has(cat.toLowerCase())) {
        seen.add(cat.toLowerCase());
        budgetDocs.push({
          userId: user._id,
          category: cat,
          monthlyLimit: limit,
          month: currentMonth,
        });
      }
    }
    if (budgetDocs.length > 0) {
      await Budget.insertMany(budgetDocs);
    }
  }

  const token = signAuthToken(user._id);
  res.status(201).json({
    data: {
      token,
      user: sanitizeUser(user),
    },
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = email.trim().toLowerCase();

  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');
  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  const matches = await bcrypt.compare(password, user.passwordHash);
  if (!matches) {
    throw new AppError('Invalid email or password', 401);
  }

  const token = signAuthToken(user._id);
  res.json({
    data: {
      token,
      user: sanitizeUser(user),
    },
  });
});

export const getMe = asyncHandler(async (req, res) => {
  res.json({ data: sanitizeUser(req.user) });
});

export const updateMe = asyncHandler(async (req, res) => {
  const allowedFields = [
    'name',
    'phone',
    'city',
    'monthlyIncome',
    'incomeSource',
    'accountName',
    'accountType',
    'openingBalance',
    'monthlyExpenseTarget',
    'trackedCategories',
  ];

  const updates = {};
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      if (['monthlyIncome', 'openingBalance', 'monthlyExpenseTarget'].includes(field)) {
        const val = Number(req.body[field]);
        if (!Number.isFinite(val) || val < 0) {
          throw new AppError(`${field} must be a non-negative number`, 400);
        }
        updates[field] = val;
      } else if (field === 'trackedCategories') {
        if (!Array.isArray(req.body[field])) {
          throw new AppError('trackedCategories must be an array', 400);
        }
        updates[field] = req.body[field].map((c) => String(c).trim()).filter(Boolean);
      } else {
        updates[field] = String(req.body[field]).trim();
      }
    }
  }

  const updated = await User.findByIdAndUpdate(req.userId, updates, {
    new: true,
    runValidators: true,
  });

  res.json({ data: sanitizeUser(updated) });
});
