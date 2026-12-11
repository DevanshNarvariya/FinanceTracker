import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    passwordHash: {
      type: String,
      required: [true, 'Password is required'],
      select: false,
    },
    phone: {
      type: String,
      trim: true,
      maxlength: [30, 'Phone cannot exceed 30 characters'],
      default: '',
    },
    city: {
      type: String,
      trim: true,
      maxlength: [100, 'City cannot exceed 100 characters'],
      default: 'India (IST · UTC+5:30)',
    },
    monthlyIncome: {
      type: Number,
      min: [0, 'Monthly income must be >= 0'],
      default: 0,
    },
    incomeSource: {
      type: String,
      trim: true,
      maxlength: [60, 'Income source cannot exceed 60 characters'],
      default: 'Salary',
    },
    accountName: {
      type: String,
      trim: true,
      maxlength: [80, 'Account name cannot exceed 80 characters'],
      default: 'Primary Savings Account',
    },
    accountType: {
      type: String,
      enum: {
        values: ['Savings', 'Checking', 'Credit Card', 'Cash', 'UPI / Wallet'],
        message: 'Invalid account type',
      },
      default: 'Savings',
    },
    openingBalance: {
      type: Number,
      min: [0, 'Opening balance must be >= 0'],
      default: 0,
    },
    monthlyExpenseTarget: {
      type: Number,
      min: [0, 'Monthly expense target must be >= 0'],
      default: 0,
    },
    trackedCategories: {
      type: [String],
      default: ['Rent', 'Food', 'Travel', 'Bills', 'Other'],
    },
  },
  {
    timestamps: true,
  }
);

const User = mongoose.model('User', userSchema);

export default User;
