import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { EXPENSE_CATEGORIES } from '../constants/categories';
import { createBudget, getApiErrorMessage, updateBudget } from '../api/client';
import { formatINR, formatMonthLabel } from '../utils/formatters';

export default function BudgetModal({
  isOpen,
  editingBudget,
  selectedMonth,
  existingBudgets = [],
  onClose,
  onSuccess,
}) {
  const [category, setCategory] = useState('Food');
  const [monthlyLimit, setMonthlyLimit] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const matchingExisting = editingBudget
    ? editingBudget
    : existingBudgets.find(
        (b) => b.category.toLowerCase() === category.toLowerCase()
      );

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingBudget) {
      setCategory(editingBudget.category);
      setMonthlyLimit(String(editingBudget.monthlyLimit ?? ''));
    } else {
      const existingNames = existingBudgets.map((b) => b.category.toLowerCase());
      const available = EXPENSE_CATEGORIES.find(
        (cat) => !existingNames.includes(cat.toLowerCase())
      );
      const initialCat = available || EXPENSE_CATEGORIES[0];
      const existingForInitial = existingBudgets.find(
        (b) => b.category.toLowerCase() === initialCat.toLowerCase()
      );
      setCategory(initialCat);
      setMonthlyLimit(existingForInitial ? String(existingForInitial.monthlyLimit) : '');
    }
  }, [isOpen, editingBudget, existingBudgets]);

  if (!isOpen) return null;

  function handleCategoryChange(nextCat) {
    setCategory(nextCat);
    const existing = existingBudgets.find(
      (b) => b.category.toLowerCase() === nextCat.toLowerCase()
    );
    setMonthlyLimit(existing ? String(existing.monthlyLimit) : '');
    setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    const limitNum = Number(monthlyLimit);
    if (monthlyLimit === '' || !Number.isFinite(limitNum) || limitNum < 0) {
      setError('Monthly limit must be ₹0 or greater.');
      return;
    }

    setSubmitting(true);
    try {
      if (matchingExisting?._id) {
        await updateBudget(matchingExisting._id, { monthlyLimit: limitNum });
      } else {
        await createBudget({
          category,
          monthlyLimit: limitNum,
          month: selectedMonth,
        });
      }
      onSuccess();
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to save budget'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#171717]/25 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="budget-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="w-full max-w-sm bg-surface text-on-surface border border-outline rounded-lg overflow-hidden">
        <form onSubmit={handleSubmit} noValidate>
          <header className="flex items-start justify-between gap-4 px-6 pt-5 pb-4 border-b border-outline">
            <div>
              <h2 id="budget-modal-title" className="font-headline text-headline-md text-on-surface">
                {matchingExisting ? 'Update Budget Limit' : 'Set Category Budget'}
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
                {matchingExisting
                  ? `${matchingExisting.category} — Currently ${formatINR(matchingExisting.spent)} spent`
                  : formatMonthLabel(selectedMonth)}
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

            {!editingBudget ? (
              <label className="block space-y-1.5">
                <span className="block font-label text-label-md text-on-surface-variant">
                  Category
                </span>
                <select
                  value={category}
                  onChange={(e) => handleCategoryChange(e.target.value)}
                  className="block w-full px-3 py-2 bg-surface text-on-surface border border-outline rounded font-body text-body-md focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                >
                  {EXPENSE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}

            <label className="block space-y-1.5">
              <span className="block font-label text-label-md text-on-surface-variant">
                Monthly Limit (₹)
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
                  min="0"
                  step="any"
                  placeholder="10000"
                  value={monthlyLimit}
                  onChange={(e) => setMonthlyLimit(e.target.value)}
                  className="block w-full pl-7 pr-3 py-2 bg-surface text-on-surface border border-outline rounded font-body text-body-md tabular-nums focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors duration-state-change"
                />
              </div>
            </label>
          </div>

          <footer className="flex items-center justify-end gap-3 px-6 py-4 border-t border-outline bg-surface-hover">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="inline-flex items-center justify-center px-4 py-2 bg-surface text-on-surface border border-outline rounded font-label text-label-lg hover:bg-surface-hover transition-colors duration-state-change"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center px-4 py-2 bg-primary text-on-primary rounded font-label text-label-lg hover:bg-primary/90 disabled:opacity-60 transition-colors duration-state-change"
            >
              {submitting ? 'Saving...' : 'Save Limit'}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}
