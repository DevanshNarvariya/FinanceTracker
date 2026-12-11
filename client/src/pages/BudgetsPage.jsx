import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import SummaryStrip from '../components/SummaryStrip';
import BudgetModal from '../components/BudgetModal';
import { deleteBudget, fetchBudgets, getApiErrorMessage } from '../api/client';
import { formatINR, formatMonthLabel } from '../utils/formatters';

function getBudgetColorState(percentage) {
  if (percentage >= 100) {
    return {
      barClass: 'bg-expense',
      badgeClass: 'bg-expense/10 text-expense',
      badgeLabel: percentage > 100 ? 'Over budget' : 'Limit reached',
      textClass: 'text-expense',
    };
  }
  if (percentage >= 75) {
    return {
      barClass: 'bg-[#D97706]',
      badgeClass: 'bg-[#D97706]/10 text-[#B45309]',
      badgeLabel: 'Approaching limit',
      textClass: 'text-[#B45309]',
    };
  }
  return {
    barClass: 'bg-income',
    badgeClass: 'bg-income/10 text-income',
    badgeLabel: 'On track',
    textClass: 'text-on-surface-variant',
  };
}

export default function BudgetsPage({
  selectedMonth,
  refreshKey,
  onMutated,
}) {
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const rows = await fetchBudgets({ month: selectedMonth });
        if (active) {
          setBudgets(rows);
          setHasLoaded(true);
        }
      } catch (err) {
        if (active) setError(getApiErrorMessage(err, 'Failed to load budgets'));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [selectedMonth, refreshKey]);

  const initialLoading = loading && !hasLoaded;

  const totalBudgeted = budgets.reduce((sum, b) => sum + b.monthlyLimit, 0);
  const totalSpent = budgets.reduce((sum, b) => sum + b.spent, 0);
  const totalRemaining = totalBudgeted - totalSpent;
  const overallPct =
    totalBudgeted > 0 ? Math.round((totalSpent / totalBudgeted) * 100) : 0;

  async function handleDelete(budget) {
    setError('');
    setDeletingId(budget._id);
    try {
      await deleteBudget(budget._id);
      setBudgets((prev) => prev.filter((item) => item._id !== budget._id));
      onMutated();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete budget'));
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Monthly Budgets</h1>
          <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
            Category spending limits and progress for {formatMonthLabel(selectedMonth)}.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingBudget(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-primary text-on-primary rounded font-label text-label-lg hover:bg-primary/90 transition-colors duration-state-change self-start sm:self-center"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Set Budget</span>
        </button>
      </div>

      {error ? (
        <div className="bg-surface border border-expense/40 rounded-lg px-5 py-3 text-expense font-body text-body-sm">
          {error}
        </div>
      ) : null}

      <SummaryStrip
        ariaLabel="Budget summary"
        items={[
          {
            label: 'Total Budgeted',
            value: initialLoading ? '—' : formatINR(totalBudgeted),
            valueClass: 'text-on-surface',
          },
          {
            label: 'Total Spent',
            value: initialLoading ? '—' : formatINR(totalSpent),
            valueClass: 'text-expense',
          },
          {
            label: 'Remaining',
            value: initialLoading ? '—' : formatINR(totalRemaining),
            valueClass: totalRemaining < 0 ? 'text-expense' : 'text-income',
          },
        ]}
      />

      <section aria-labelledby="category-limits-heading" className="bg-surface border border-outline rounded-lg">
        <div className="px-6 py-4 border-b border-outline flex flex-wrap items-center justify-between gap-4">
          <h2 id="category-limits-heading" className="font-headline text-headline-md text-on-surface">
            Category Limits
          </h2>
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-3 font-label text-label-sm text-on-surface-variant">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-sm bg-income" aria-hidden="true" />
                &lt; 75%
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-sm bg-[#D97706]" aria-hidden="true" />
                75–99%
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-sm bg-expense" aria-hidden="true" />
                &ge; 100%
              </span>
            </div>
            <span className="font-label text-label-md text-on-surface-variant tabular-nums">
              {overallPct}% of total budget used
            </span>
          </div>
        </div>

        {initialLoading ? (
          <div className="px-6 py-10 text-center font-body text-body-sm text-on-surface-variant">
            Loading budgets...
          </div>
        ) : budgets.length === 0 ? (
          <div className="px-6 py-12 text-center space-y-3">
            <p className="font-body text-body-md text-on-surface-variant">
              No category budgets set for {formatMonthLabel(selectedMonth)}.
            </p>
            <button
              type="button"
              onClick={() => {
                setEditingBudget(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center justify-center px-4 py-2 bg-primary text-on-primary rounded font-label text-label-lg hover:bg-primary/90 transition-colors duration-state-change"
            >
              Set your first budget
            </button>
          </div>
        ) : (
          <div className="divide-y divide-outline">
            {budgets.map((item) => {
              const barWidth = Math.min(100, item.percentage);
              const colorState = getBudgetColorState(item.percentage);
              const isOver = item.remaining < 0;
              const isDeleting = deletingId === item._id;

              return (
                <div
                  key={item._id}
                  className="px-6 py-5 space-y-3 hover:bg-surface-hover transition-colors duration-state-change"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="font-title text-title-md text-on-surface">
                        {item.category}
                      </span>
                      <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                        {Math.round(item.percentage)}% used
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded font-label text-label-sm ${colorState.badgeClass}`}
                      >
                        {colorState.badgeLabel}
                      </span>
                    </div>

                    <div className="flex items-center gap-4">
                      <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                        <span
                          className={`font-medium ${
                            item.percentage >= 100 ? 'text-expense' : 'text-on-surface'
                          }`}
                        >
                          {formatINR(item.spent)}
                        </span>{' '}
                        / {formatINR(item.monthlyLimit)}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingBudget(item);
                          setModalOpen(true);
                        }}
                        disabled={isDeleting}
                        className="font-label text-label-md text-on-surface-variant hover:text-on-surface underline underline-offset-4 transition-colors duration-state-change"
                      >
                        Edit limit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        disabled={isDeleting}
                        className="font-label text-label-md text-on-surface-variant hover:text-expense underline underline-offset-4 disabled:opacity-50 transition-colors duration-state-change"
                      >
                        {isDeleting ? 'Deleting...' : 'Delete'}
                      </button>
                    </div>
                  </div>

                  <div className="w-full h-2 bg-surface-container rounded-full overflow-hidden">
                    <div
                      className={`h-full ${colorState.barClass} rounded-full transition-all duration-surface-enter`}
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <span
                      className={`font-label text-label-md tabular-nums ${colorState.textClass}`}
                    >
                      {isOver
                        ? `${formatINR(item.remaining, { absolute: true })} over budget`
                        : `${formatINR(item.remaining)} remaining`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <BudgetModal
        isOpen={modalOpen}
        editingBudget={editingBudget}
        selectedMonth={selectedMonth}
        existingBudgets={budgets}
        onClose={() => setModalOpen(false)}
        onSuccess={onMutated}
      />
    </div>
  );
}
