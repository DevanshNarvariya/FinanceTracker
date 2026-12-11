import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0.01, 'Amount must be greater than 0'],
    },
    type: {
      type: String,
      required: [true, 'Type is required'],
      enum: {
        values: ['income', 'expense'],
        message: 'Type must be either income or expense',
      },
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
      maxlength: [60, 'Category cannot exceed 60 characters'],
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
      default: Date.now,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
      default: '',
    },
    upiRefId: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
      default: undefined,
      set: (value) => {
        if (value === null || value === undefined) return undefined;
        const trimmed = String(value).trim();
        return trimmed.length > 0 ? trimmed : undefined;
      },
    },
    merchant: {
      type: String,
      trim: true,
      maxlength: [120, 'Merchant cannot exceed 120 characters'],
      default: '',
    },
    source: {
      type: String,
      enum: {
        values: ['manual', 'statement', 'sms'],
        message: 'Source must be manual, statement, or sms',
      },
      default: 'manual',
    },
    needsReview: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

transactionSchema.index({ userId: 1, date: -1, type: 1 });
transactionSchema.index({ userId: 1, category: 1, date: -1 });

const Transaction = mongoose.model('Transaction', transactionSchema);

export default Transaction;
