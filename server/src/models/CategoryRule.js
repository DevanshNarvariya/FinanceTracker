import mongoose from 'mongoose';

const categoryRuleSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    keyword: {
      type: String,
      required: [true, 'Keyword is required'],
      trim: true,
      lowercase: true,
      maxlength: [100, 'Keyword cannot exceed 100 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
      maxlength: [60, 'Category cannot exceed 60 characters'],
    },
  },
  {
    timestamps: true,
  }
);

categoryRuleSchema.index({ userId: 1, keyword: 1 }, { unique: true });

const CategoryRule = mongoose.model('CategoryRule', categoryRuleSchema);

export default CategoryRule;
