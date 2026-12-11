import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import User from './models/User.js';
import Transaction from './models/Transaction.js';
import Budget from './models/Budget.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const DEMO_USER_EMAIL = 'arjun.kulkarni@example.in';

const SAMPLE_TRANSACTIONS = [
  // December 2026
  { title: 'Third Wave Coffee', amount: 420, type: 'expense', category: 'Food', date: '2026-12-06', notes: 'UPI · Filter coffee & breakfast' },
  { title: 'Indiranagar Apartment Rent', amount: 32000, type: 'expense', category: 'Rent', date: '2026-12-05', notes: 'Bank Transfer · Monthly rent' },
  { title: 'MTR Lalbagh Breakfast', amount: 680, type: 'expense', category: 'Food', date: '2026-12-05', notes: 'UPI' },
  { title: 'Uber Airport Ride', amount: 860, type: 'expense', category: 'Travel', date: '2026-12-04', notes: 'UPI' },
  { title: 'Toit Brewpub Dinner', amount: 3200, type: 'expense', category: 'Food', date: '2026-12-04', notes: 'Credit Card' },
  { title: 'BESCOM Electricity Bill', amount: 2140, type: 'expense', category: 'Bills', date: '2026-12-03', notes: 'UPI' },
  { title: 'Decathlon Running Mat', amount: 2000, type: 'expense', category: 'Other', date: '2026-12-03', notes: 'Credit Card' },
  { title: 'Swiggy Instamart Groceries', amount: 1850, type: 'expense', category: 'Food', date: '2026-12-02', notes: 'UPI' },
  { title: 'Freelance Design Retainer', amount: 13000, type: 'income', category: 'Freelance', date: '2026-12-02', notes: 'NEFT' },
  { title: 'Monthly Salary Credit', amount: 132000, type: 'income', category: 'Salary', date: '2026-12-01', notes: 'NEFT' },
  { title: 'IndiGo Flight — BLR to BOM', amount: 6450, type: 'expense', category: 'Travel', date: '2026-12-01', notes: 'Credit Card' },
  { title: 'FreshToHome & Produce', amount: 5300, type: 'expense', category: 'Food', date: '2026-12-01', notes: 'UPI' },
  { title: 'Airtel Fiber Broadband', amount: 1199, type: 'expense', category: 'Bills', date: '2026-12-01', notes: 'UPI' },
  { title: 'Indane Gas & Water', amount: 1431, type: 'expense', category: 'Bills', date: '2026-12-01', notes: 'UPI' },
  { title: 'Namma Metro & Auto', amount: 890, type: 'expense', category: 'Travel', date: '2026-12-01', notes: 'UPI' },

  // November 2026
  { title: 'Monthly Salary Credit', amount: 132000, type: 'income', category: 'Salary', date: '2026-11-01', notes: 'NEFT' },
  { title: 'Indiranagar Apartment Rent', amount: 32000, type: 'expense', category: 'Rent', date: '2026-11-05', notes: 'Bank Transfer' },
  { title: 'November Groceries & Dining', amount: 10800, type: 'expense', category: 'Food', date: '2026-11-12', notes: 'UPI' },
  { title: 'Cab & Commute', amount: 6100, type: 'expense', category: 'Travel', date: '2026-11-18', notes: 'UPI' },
  { title: 'Utilities & Internet', amount: 4520, type: 'expense', category: 'Bills', date: '2026-11-10', notes: 'UPI' },
  { title: 'Books & Supplies', amount: 1850, type: 'expense', category: 'Other', date: '2026-11-22', notes: 'Credit Card' },

  // October 2026
  { title: 'Monthly Salary Credit', amount: 132000, type: 'income', category: 'Salary', date: '2026-10-01', notes: 'NEFT' },
  { title: 'Advisory Workshop Fee', amount: 18000, type: 'income', category: 'Freelance', date: '2026-10-14', notes: 'NEFT' },
  { title: 'Indiranagar Apartment Rent', amount: 32000, type: 'expense', category: 'Rent', date: '2026-10-05', notes: 'Bank Transfer' },
  { title: 'October Groceries & Dining', amount: 12400, type: 'expense', category: 'Food', date: '2026-10-15', notes: 'UPI' },
  { title: 'Festival Travel', amount: 8900, type: 'expense', category: 'Travel', date: '2026-10-20', notes: 'Credit Card' },
  { title: 'Utilities & Internet', amount: 4600, type: 'expense', category: 'Bills', date: '2026-10-08', notes: 'UPI' },
  { title: 'Gifts & Household', amount: 3100, type: 'expense', category: 'Other', date: '2026-10-24', notes: 'UPI' },

  // September 2026
  { title: 'Monthly Salary Credit', amount: 132000, type: 'income', category: 'Salary', date: '2026-09-01', notes: 'NEFT' },
  { title: 'Indiranagar Apartment Rent', amount: 32000, type: 'expense', category: 'Rent', date: '2026-09-05', notes: 'Bank Transfer' },
  { title: 'September Groceries & Dining', amount: 10500, type: 'expense', category: 'Food', date: '2026-09-14', notes: 'UPI' },
  { title: 'Local Travel', amount: 5900, type: 'expense', category: 'Travel', date: '2026-09-19', notes: 'UPI' },
  { title: 'Utilities & Internet', amount: 4250, type: 'expense', category: 'Bills', date: '2026-09-08', notes: 'UPI' },
  { title: 'Miscellaneous', amount: 1500, type: 'expense', category: 'Other', date: '2026-09-25', notes: 'UPI' },

  // August 2026
  { title: 'Monthly Salary Credit', amount: 132000, type: 'income', category: 'Salary', date: '2026-08-01', notes: 'NEFT' },
  { title: 'Indiranagar Apartment Rent', amount: 32000, type: 'expense', category: 'Rent', date: '2026-08-05', notes: 'Bank Transfer' },
  { title: 'August Groceries & Dining', amount: 11200, type: 'expense', category: 'Food', date: '2026-08-14', notes: 'UPI' },
  { title: 'Weekend Trip Travel', amount: 6700, type: 'expense', category: 'Travel', date: '2026-08-17', notes: 'Credit Card' },
  { title: 'Utilities & Internet', amount: 4400, type: 'expense', category: 'Bills', date: '2026-08-09', notes: 'UPI' },
  { title: 'Household Items', amount: 2300, type: 'expense', category: 'Other', date: '2026-08-21', notes: 'UPI' },

  // July 2026
  { title: 'Monthly Salary Credit', amount: 132000, type: 'income', category: 'Salary', date: '2026-07-01', notes: 'NEFT' },
  { title: 'Indiranagar Apartment Rent', amount: 32000, type: 'expense', category: 'Rent', date: '2026-07-05', notes: 'Bank Transfer' },
  { title: 'July Groceries & Dining', amount: 10900, type: 'expense', category: 'Food', date: '2026-07-15', notes: 'UPI' },
  { title: 'Commute & Rides', amount: 4800, type: 'expense', category: 'Travel', date: '2026-07-18', notes: 'UPI' },
  { title: 'Utilities & Internet', amount: 4500, type: 'expense', category: 'Bills', date: '2026-07-10', notes: 'UPI' },
  { title: 'Miscellaneous', amount: 1750, type: 'expense', category: 'Other', date: '2026-07-23', notes: 'UPI' },
];

const SAMPLE_BUDGETS = [
  { category: 'Rent', monthlyLimit: 32000, month: '2026-12' },
  { category: 'Food', monthlyLimit: 15000, month: '2026-12' },
  { category: 'Travel', monthlyLimit: 10000, month: '2026-12' },
  { category: 'Bills', monthlyLimit: 6000, month: '2026-12' },
  { category: 'Other', monthlyLimit: 5000, month: '2026-12' },
];

async function seed() {
  await connectDB(process.env.MONGODB_URI);
  await Budget.collection.dropIndex('category_1_month_1').catch(() => {});

  let demoUser = await User.findOne({ email: DEMO_USER_EMAIL });
  if (!demoUser) {
    const passwordHash = await bcrypt.hash('Ledger@123', 10);
    demoUser = await User.create({
      name: 'Arjun Kulkarni',
      email: DEMO_USER_EMAIL,
      passwordHash,
      phone: '+91 98450 23190',
      city: 'Bengaluru, India (IST · UTC+5:30)',
      monthlyIncome: 145000,
      incomeSource: 'Salary',
      accountName: 'HDFC Savings •••• 4912',
      accountType: 'Savings',
      openingBalance: 120000,
      monthlyExpenseTarget: 68000,
      trackedCategories: ['Rent', 'Food', 'Travel', 'Bills', 'Other'],
    });
    console.log(`Created demo user ${DEMO_USER_EMAIL}`);
  }

  // Attach userId to any legacy unowned documents
  await Transaction.updateMany(
    { userId: { $exists: false } },
    { $set: { userId: demoUser._id } }
  );
  await Budget.updateMany(
    { userId: { $exists: false } },
    { $set: { userId: demoUser._id } }
  );

  const userTxCount = await Transaction.countDocuments({ userId: demoUser._id });
  if (userTxCount === 0) {
    await Transaction.insertMany(
      SAMPLE_TRANSACTIONS.map((tx) => ({ ...tx, userId: demoUser._id }))
    );
    console.log(`Seeded ${SAMPLE_TRANSACTIONS.length} transactions`);
  }

  const userBudgetCount = await Budget.countDocuments({ userId: demoUser._id });
  if (userBudgetCount === 0) {
    await Budget.insertMany(
      SAMPLE_BUDGETS.map((b) => ({ ...b, userId: demoUser._id }))
    );
    console.log(`Seeded ${SAMPLE_BUDGETS.length} budgets`);
  }

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
