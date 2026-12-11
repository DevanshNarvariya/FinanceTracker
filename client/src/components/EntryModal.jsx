import { useEffect, useState } from 'react';
import { X, Trash2 } from 'lucide-react';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../constants/categories';
import {
  createTransaction,
  deleteTransaction,
  getApiErrorMessage,
  updateTransaction,
} from '../api/client';
import { toInputDate } from '../utils/formatters';

export default function EntryModal({
  isOpen,
  editingTx,
  defaultMonth,
  onClose,
  onSuccess,
}) {
  const [type, setType] = useState('expense');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food');
  const [date, setDate] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setFieldErrors({});
    if (editingTx) {
      setType(editingTx.type);
      setTitle(editingTx.title || '');
      setAmount(String(editingTx.amount ?? ''));
      setCategory(editingTx.category || (editingTx.type === 'income' ? 'Salary' : 'Food'));
      setDate(toInputDate(editingTx.date));
      setNotes(editingTx.notes || '');
    } else {
      const today = new Date().toISOString().slice(0, 10);
      const defaultDate =
        defaultMonth && !today.startsWith(defaultMonth)
          ? `${defaultMonth}-01`
          : today;
      setType('expense');
      setTitle('');
      setAmount('');
      setCategory('Food');
      setDate(defaultDate);
      setNotes('');
    }
  }, [isOpen, editingTx, defaultMonth]);

  if (!isOpen) return null;

  const categoryOptions = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  function clearFieldError(field) {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function handleTypeSwitch(nextType) {
    setType(nextType);
    const nextList = nextType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!nextList.includes(category)) {
      setCategory(nextList[0]);
      clearFieldError('category');
    }
  }

  function validateForm() {
    const errors = {};
    const numericAmount = Number(amount);

    if (!amount || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      errors.amount = 'Enter an amount greater than ₹0.';
    }
    if (!category || !category.trim()) {
      errors.category = 'Select a category.';
    }
    if (!date || Number.isNaN(new Date(date).getTime())) {
      errors.date = 'Choose a valid date.';
    }
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      errors.title = 'Enter a short title for this transaction.';
    } else if (trimmedTitle.length > 120) {
      errors.title = 'Title cannot exceed 120 characters.';
    }
    if (notes.trim().length > 500) {
      errors.notes = 'Notes cannot exceed 500 characters.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        amount: Number(amount),
        type,
        category: category.trim(),
        date,
        notes: notes.trim(),
      };
      if (editingTx?._id) {
        await updateTransaction(editingTx._id, payload);
      } else {
        await createTransaction(payload);
      }
      onSuccess();
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to save transaction'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!editingTx?._id) return;
    setError('');
    setSubmitting(true);
    try {
      await deleteTransaction(editingTx._id);
      onSuccess();
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete transaction'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#171717]/25 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="entry-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="w-full max-w-md bg-surface text-on-surface border border-outline rounded-lg overflow-hidden">
        <form onSubmit={handleSubmit} noValidate>
          <header className="flex items-start justify-between gap-4 px-6 pt-5 pb-4 border-b border-outline">
            <div>
              <h2 id="entry-modal-title" className="font-headline text-headline-md text-on-surface">
                {editingTx ? 'Edit Transaction' : 'Add Transaction'}
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
                Record an income or expense in your ledger.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              aria-label="Close dialog"
              className="inline-flex items-center justify-center w-8 h-8 rounded text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors duration-state-change"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </header>

          <div className="px-6 py-5 space-y-4">
            {error ? (
              <div className="px-3 py-2 rounded border border-expense/30 bg-expense/5 text-expense font-body text-body-sm">
                {error}
              </div>
            ) : null}

            <div
              className="grid grid-cols-2 border border-outline rounded p-0.5 bg-background"
              role="tablist"
              aria-label="Entry type"
            >
              <button
                type="button"
                role="tab"
                aria-selected={type === 'expense'}
                onClick={() => handleTypeSwitch('expense')}
                className={
                  type === 'expense'
                    ? 'py-1.5 rounded-sm font-label text-label-lg bg-surface text-on-surface border border-outline transition-colors duration-state-change'
                    : 'py-1.5 rounded-sm font-label text-label-lg bg-transparent text-on-surface-variant border border-transparent hover:text-on-surface transition-colors duration-state-change'
                }
              >
                Expense
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={type === 'income'}
                onClick={() => handleTypeSwitch('income')}
                className={
                  type === 'income'
                    ? 'py-1.5 rounded-sm font-label text-label-lg bg-surface text-on-surface border border-outline transition-colors duration-state-change'
                    : 'py-1.5 rounded-sm font-label text-label-lg bg-transparent text-on-surface-variant border border-transparent hover:text-on-surface transition-colors duration-state-change'
                }
              >
                Income
              </button>
            </div>

            <label className="block space-y-1.5">
              <span className="block font-label text-label-md text-on-surface-variant">
                Amount (₹)
              </span>
              <div className="relative flex items-center">
                <span
                  aria-hidden="true"
                  className="absolute left-3 font-body text-body-md text-on-surface-variant select-none"
                >
                  ₹
                </span>
                <input
                  type="number"
                  min="0.01"
                  step="any"
                  placeholder="0"
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => {
                    setAmount(e.target.value);
                    clearFieldError('amount');
                  }}
                  aria-invalid={Boolean(fieldErrors.amount)}
                  className={`block w-full pl-7 pr-3 py-2 bg-surface text-on-surface border rounded font-body text-body-md tabular-nums placeholder:text-on-surface-variant/60 focus:outline-none focus:ring-1 transition-colors duration-state-change ${
                    fieldErrors.amount
                      ? 'border-expense focus:border-expense focus:ring-expense'
                      : 'border-outline focus:border-primary focus:ring-primary'
                  }`}
                />
              </div>
              {fieldErrors.amount ? (
                <p className="font-body text-body-sm text-expense">{fieldErrors.amount}</p>
              ) : null}
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1.5">
                <span className="block font-label text-label-md text-on-surface-variant">
                  Category
                </span>
                <select
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value);
                    clearFieldError('category');
                  }}
                  aria-invalid={Boolean(fieldErrors.category)}
                  className={`block w-full px-3 py-2 bg-surface text-on-surface border rounded font-body text-body-md focus:outline-none focus:ring-1 transition-colors duration-state-change ${
                    fieldErrors.category
                      ? 'border-expense focus:border-expense focus:ring-expense'
                      : 'border-outline focus:border-primary focus:ring-primary'
                  }`}
                >
                  {categoryOptions.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                  {!categoryOptions.includes(category) ? (
                    <option value={category}>{category}</option>
                  ) : null}
                </select>
                {fieldErrors.category ? (
                  <p className="font-body text-body-sm text-expense">{fieldErrors.category}</p>
                ) : null}
              </label>

              <label className="block space-y-1.5">
                <span className="block font-label text-label-md text-on-surface-variant">
                  Date
                </span>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value);
                    clearFieldError('date');
                  }}
                  aria-invalid={Boolean(fieldErrors.date)}
                  className={`block w-full px-3 py-2 bg-surface text-on-surface border rounded font-body text-body-md tabular-nums focus:outline-none focus:ring-1 transition-colors duration-state-change ${
                    fieldErrors.date
                      ? 'border-expense focus:border-expense focus:ring-expense'
                      : 'border-outline focus:border-primary focus:ring-primary'
                  }`}
                />
                {fieldErrors.date ? (
                  <p className="font-body text-body-sm text-expense">{fieldErrors.date}</p>
                ) : null}
              </label>
            </div>

            <label className="block space-y-1.5">
              <span className="block font-label text-label-md text-on-surface-variant">
                Title
              </span>
              <input
                type="text"
                maxLength={120}
                placeholder="e.g., Third Wave Coffee"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  clearFieldError('title');
                }}
                aria-invalid={Boolean(fieldErrors.title)}
                className={`block w-full px-3 py-2 bg-surface text-on-surface border rounded font-body text-body-md placeholder:text-on-surface-variant/60 focus:outline-none focus:ring-1 transition-colors duration-state-change ${
                  fieldErrors.title
                    ? 'border-expense focus:border-expense focus:ring-expense'
                    : 'border-outline focus:border-primary focus:ring-primary'
                }`}
              />
              {fieldErrors.title ? (
                <p className="font-body text-body-sm text-expense">{fieldErrors.title}</p>
              ) : null}
            </label>

            <label className="block space-y-1.5">
              <span className="block font-label text-label-md text-on-surface-variant">
                Notes <span className="text-on-surface-variant/70">(optional)</span>
              </span>
              <input
                type="text"
                maxLength={500}
                placeholder="e.g., Paid via UPI, filter coffee & breakfast"
                value={notes}
                onChange={(e) => {
                  setNotes(e.target.value);
                  clearFieldError('notes');
                }}
                aria-invalid={Boolean(fieldErrors.notes)}
                className={`block w-full px-3 py-2 bg-surface text-on-surface border rounded font-body text-body-md placeholder:text-on-surface-variant/60 focus:outline-none focus:ring-1 transition-colors duration-state-change ${
                  fieldErrors.notes
                    ? 'border-expense focus:border-expense focus:ring-expense'
                    : 'border-outline focus:border-primary focus:ring-primary'
                }`}
              />
              {fieldErrors.notes ? (
                <p className="font-body text-body-sm text-expense">{fieldErrors.notes}</p>
              ) : null}
            </label>
          </div>

          <footer className="flex items-center justify-between gap-3 px-6 py-4 border-t border-outline bg-surface-hover">
            <div>
              {editingTx ? (
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-expense hover:bg-expense/5 rounded font-label text-label-md transition-colors duration-state-change"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  <span>Delete</span>
                </button>
              ) : null}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="inline-flex items-center justify-center px-4 py-2 bg-surface text-on-surface border border-outline rounded font-label text-label-lg hover:bg-surface-hover hover:border-outline-strong transition-colors duration-state-change"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center px-4 py-2 bg-primary text-on-primary rounded font-label text-label-lg hover:bg-primary/90 disabled:opacity-60 transition-colors duration-state-change"
              >
                {submitting ? 'Saving...' : editingTx ? 'Update Transaction' : 'Save Transaction'}
              </button>
            </div>
          </footer>
        </form>
      </div>
    </div>
  );
}
