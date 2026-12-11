import mongoose from 'mongoose';
import { AppError } from '../utils/AppError.js';

const MONTH_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

function isValidDateValue(value) {
  if (value === null || value === undefined || value === '') return false;
  const parsed = new Date(value);
  return !Number.isNaN(parsed.getTime());
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

export function validateObjectId(paramName = 'id') {
  return (req, _res, next) => {
    if (!mongoose.Types.ObjectId.isValid(req.params[paramName])) {
      return next(new AppError(`Invalid ${paramName} parameter`, 400));
    }
    return next();
  };
}

export function validateTransactionPayload(isUpdate = false) {
  return (req, _res, next) => {
    const body = req.body || {};
    const errors = [];
    const allowedFields = ['title', 'amount', 'type', 'category', 'date', 'notes'];

    if (isUpdate) {
      const hasAnyField = allowedFields.some((field) => body[field] !== undefined);
      if (!hasAnyField) {
        return next(new AppError('At least one updatable field is required', 400));
      }
    }

    if (!isUpdate || body.title !== undefined) {
      if (!isNonEmptyString(body.title)) {
        errors.push({ field: 'title', message: 'Title must be a non-empty string' });
      } else if (body.title.trim().length > 120) {
        errors.push({ field: 'title', message: 'Title cannot exceed 120 characters' });
      }
    }

    if (!isUpdate || body.amount !== undefined) {
      const amount = Number(body.amount);
      if (body.amount === '' || body.amount === null || body.amount === undefined || !Number.isFinite(amount) || amount <= 0) {
        errors.push({ field: 'amount', message: 'Amount must be a number greater than 0' });
      }
    }

    if (!isUpdate || body.type !== undefined) {
      if (!['income', 'expense'].includes(body.type)) {
        errors.push({ field: 'type', message: 'Type must be either income or expense' });
      }
    }

    if (!isUpdate || body.category !== undefined) {
      if (!isNonEmptyString(body.category)) {
        errors.push({ field: 'category', message: 'Category must be a non-empty string' });
      } else if (body.category.trim().length > 60) {
        errors.push({ field: 'category', message: 'Category cannot exceed 60 characters' });
      }
    }

    if (body.date !== undefined && !isValidDateValue(body.date)) {
      errors.push({ field: 'date', message: 'Date must be a valid ISO date string' });
    }

    if (body.notes !== undefined) {
      if (typeof body.notes !== 'string') {
        errors.push({ field: 'notes', message: 'Notes must be a string' });
      } else if (body.notes.trim().length > 500) {
        errors.push({ field: 'notes', message: 'Notes cannot exceed 500 characters' });
      }
    }

    if (errors.length > 0) {
      return next(new AppError('Transaction validation failed', 400, errors));
    }
    return next();
  };
}

export function validateTransactionQuery(req, _res, next) {
  const { type, startDate, endDate } = req.query;
  const errors = [];

  if (type !== undefined && type !== '' && !['income', 'expense'].includes(type)) {
    errors.push({ field: 'type', message: 'Query filter type must be income or expense' });
  }

  if (startDate !== undefined && startDate !== '' && !isValidDateValue(startDate)) {
    errors.push({ field: 'startDate', message: 'startDate must be a valid date' });
  }

  if (endDate !== undefined && endDate !== '' && !isValidDateValue(endDate)) {
    errors.push({ field: 'endDate', message: 'endDate must be a valid date' });
  }

  if (startDate && endDate && isValidDateValue(startDate) && isValidDateValue(endDate)) {
    if (new Date(startDate) > new Date(endDate)) {
      errors.push({ field: 'dateRange', message: 'startDate cannot be after endDate' });
    }
  }

  if (errors.length > 0) {
    return next(new AppError('Invalid query parameters', 400, errors));
  }
  return next();
}

export function validateBudgetPayload(isUpdate = false) {
  return (req, _res, next) => {
    const body = req.body || {};
    const errors = [];
    const allowedFields = ['category', 'monthlyLimit', 'month'];

    if (isUpdate) {
      const hasAnyField = allowedFields.some((field) => body[field] !== undefined);
      if (!hasAnyField) {
        return next(new AppError('At least one updatable field is required', 400));
      }
    }

    if (!isUpdate || body.category !== undefined) {
      if (!isNonEmptyString(body.category)) {
        errors.push({ field: 'category', message: 'Category must be a non-empty string' });
      } else if (body.category.trim().length > 60) {
        errors.push({ field: 'category', message: 'Category cannot exceed 60 characters' });
      }
    }

    if (!isUpdate || body.monthlyLimit !== undefined) {
      const limit = Number(body.monthlyLimit);
      if (body.monthlyLimit === '' || body.monthlyLimit === null || body.monthlyLimit === undefined || !Number.isFinite(limit) || limit < 0) {
        errors.push({ field: 'monthlyLimit', message: 'monthlyLimit must be a number >= 0' });
      }
    }

    if (!isUpdate || body.month !== undefined) {
      if (typeof body.month !== 'string' || !MONTH_REGEX.test(body.month)) {
        errors.push({ field: 'month', message: 'Month must be in YYYY-MM format' });
      }
    }

    if (errors.length > 0) {
      return next(new AppError('Budget validation failed', 400, errors));
    }
    return next();
  };
}

export function validateMonthQuery(req, _res, next) {
  const { month } = req.query;
  if (month !== undefined && month !== '' && !MONTH_REGEX.test(month)) {
    return next(new AppError('Query parameter month must be in YYYY-MM format', 400));
  }
  return next();
}

export function validateRegisterPayload(req, _res, next) {
  const body = req.body || {};
  const errors = [];

  if (!isNonEmptyString(body.name)) {
    errors.push({ field: 'name', message: 'Full name is required' });
  }
  if (!isNonEmptyString(body.email) || !/^\S+@\S+\.\S+$/.test(body.email.trim())) {
    errors.push({ field: 'email', message: 'Valid email address is required' });
  }
  if (typeof body.password !== 'string' || body.password.length < 6) {
    errors.push({ field: 'password', message: 'Password must be at least 6 characters' });
  }
  if (body.monthlyIncome !== undefined && (!Number.isFinite(Number(body.monthlyIncome)) || Number(body.monthlyIncome) < 0)) {
    errors.push({ field: 'monthlyIncome', message: 'Monthly income must be >= 0' });
  }
  if (body.openingBalance !== undefined && (!Number.isFinite(Number(body.openingBalance)) || Number(body.openingBalance) < 0)) {
    errors.push({ field: 'openingBalance', message: 'Opening balance must be >= 0' });
  }
  if (body.monthlyExpenseTarget !== undefined && (!Number.isFinite(Number(body.monthlyExpenseTarget)) || Number(body.monthlyExpenseTarget) < 0)) {
    errors.push({ field: 'monthlyExpenseTarget', message: 'Monthly expense target must be >= 0' });
  }

  if (errors.length > 0) {
    return next(new AppError('Registration validation failed', 400, errors));
  }
  return next();
}

export function validateLoginPayload(req, _res, next) {
  const body = req.body || {};
  const errors = [];

  if (!isNonEmptyString(body.email) || !/^\S+@\S+\.\S+$/.test(body.email.trim())) {
    errors.push({ field: 'email', message: 'Valid email address is required' });
  }
  if (typeof body.password !== 'string' || body.password.length === 0) {
    errors.push({ field: 'password', message: 'Password is required' });
  }

  if (errors.length > 0) {
    return next(new AppError('Login validation failed', 400, errors));
  }
  return next();
}

export function validateCategorizePayload(req, _res, next) {
  const body = req.body || {};
  const errors = [];

  if (!isNonEmptyString(body.category)) {
    errors.push({ field: 'category', message: 'Category must be a non-empty string' });
  } else if (body.category.trim().length > 60) {
    errors.push({ field: 'category', message: 'Category cannot exceed 60 characters' });
  }

  if (body.rememberMerchant !== undefined && typeof body.rememberMerchant !== 'boolean') {
    errors.push({ field: 'rememberMerchant', message: 'rememberMerchant must be a boolean' });
  }

  if (errors.length > 0) {
    return next(new AppError('Categorize validation failed', 400, errors));
  }
  return next();
}
