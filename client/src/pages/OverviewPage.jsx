import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import SummaryStrip from '../components/SummaryStrip';
import CategoryDonutChart from '../components/Charts/CategoryDonutChart';
import MonthlyBarChart from '../components/Charts/MonthlyBarChart';
import {
  fetchAnalyticsSummary,
  fetchBudgets,
  fetchTransactions,
  getApiErrorMessage,
} from '../api/client';
import {
  formatDisplayDate,
  formatINR,
  formatMonthLabel,
  getMonthDateBounds,
} from '../utils/formatters';

export default function OverviewPage({
  selectedMonth,
  refreshKey,
  onEditTransaction,
  onOpenAddModal,
}) {
  const [summary, setSummary] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const { startDate, endDate } = getMonthDateBounds(selectedMonth);
        const [summaryData, txData, budgetData] = await Promise.all([
          fetchAnalyticsSummary({ month: selectedMonth }),
          fetchTransactions({ startDate, endDate }),
          fetchBudgets({ month: selectedMonth }),
        ]);
        if (!active) return;
        setSummary(summaryData);
        setTransactions(txData);
        setBudgets(budgetData);
      } catch (err) {
        if (!active) return;
        setError(getApiErrorMessage(err, 'Failed to load dashboard data'));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [selectedMonth, refreshKey]);

  const initialLoading = loading && summary === null;
  const recentTransactions = transactions.slice(0, 5);
  const totalIncome = summary?.totalIncome ?? 0;
  const totalExpenses = summary?.totalExpenses ?? 0;
  const netBalance = summary?.netBalance ?? 0;
  const savingsRate =
    totalIncome > 0 ? ((netBalance / totalIncome) * 100).toFixed(1) : '0.0';

  const overBudgets = budgets.filter((b) => b.percentage >= 100 || b.isOverBudget);

  return (
    <div className="space-y-6">
      {error ? (
        <div className="bg-surface border border-expense/40 rounded-lg px-5 py-3 text-expense font-body text-body-sm">
          {error}
        </div>
      ) : null}

      {/* 4 KPI Cards: Net Balance, Monthly Income, Monthly Expenses, Savings Rate */}
      <SummaryStrip
        ariaLabel="Monthly summary"
        items={[
          {
            label: 'Net Balance',
            value: initialLoading ? '—' : formatINR(netBalance),
            valueClass: netBalance < 0 ? 'text-expense' : 'text-on-surface',
            subtext: summary?.monitoring?.accountName || undefined,
          },
          {
            label: 'Monthly Income',
            value: initialLoading ? '—' : formatINR(totalIncome),
            valueClass: 'text-income',
            subtext:
              summary?.monitoring?.monthlyIncome > 0
                ? `Target ${formatINR(summary.monitoring.monthlyIncome)}`
                : undefined,
          },
          {
            label: 'Monthly Expenses',
            value: initialLoading ? '—' : formatINR(totalExpenses),
            valueClass: 'text-expense',
            subtext:
              summary?.monitoring?.monthlyExpenseTarget > 0
                ? `Cap ${formatINR(summary.monitoring.monthlyExpenseTarget)}`
                : undefined,
          },
          {
            label: 'Savings Rate',
            value: initialLoading ? '—' : `${savingsRate}%`,
            valueClass: Number(savingsRate) < 0 ? 'text-expense' : 'text-on-surface',
          },
        ]}
      />

      {overBudgets.length > 0 ? (
        <div className="bg-surface border border-outline rounded-lg px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <p className="font-body text-body-sm text-on-surface">
            <span className="font-medium text-expense">
              {overBudgets.length}{' '}
              {overBudgets.length === 1 ? 'budget has' : 'budgets have'} reached or exceeded 100%
            </span>{' '}
            ({overBudgets.map((b) => b.category).join(', ')})
          </p>
          <Link
            to="/budgets"
            className="font-label text-label-md text-on-surface underline underline-offset-4 hover:text-on-surface-variant transition-colors duration-state-change"
          >
            Review budgets
          </Link>
        </div>
      ) : null}

      {/* Visualizations: Category Donut Chart + 6-Month Income vs Expense Bar Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-[2fr_3fr] gap-6 items-start">
        <section
          aria-labelledby="breakdown-heading"
          className="bg-surface border border-outline rounded-lg p-6"
        >
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <h2 id="breakdown-heading" className="font-headline text-headline-md text-on-surface">
              Expenses by Category
            </h2>
            <span className="font-label text-label-md text-on-surface-variant tabular-nums">
              {formatINR(totalExpenses)} total
            </span>
          </div>

          <CategoryDonutChart
            categoryTotals={summary?.categoryTotals || []}
            totalExpenses={totalExpenses}
          />
        </section>

        <section
          aria-labelledby="trend-heading"
          className="bg-surface border border-outline rounded-lg p-6 space-y-4"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-outline pb-4">
            <div>
              <h2 id="trend-heading" className="font-headline text-headline-md text-on-surface">
                Income vs. Expenses
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
                Last 6 months ending {formatMonthLabel(selectedMonth, true)}
              </p>
            </div>
            <Link
              to="/analytics"
              className="font-label text-label-md text-on-surface-variant hover:text-on-surface underline underline-offset-4 transition-colors duration-state-change"
            >
              Detailed view →
            </Link>
          </div>

          <MonthlyBarChart monthlyTrends={summary?.monthlyTrends || []} />
        </section>
      </div>

      {/* Recent Transactions: 5 Latest Entries */}
      <section
        aria-labelledby="transactions-heading"
        className="bg-surface border border-outline rounded-lg"
      >
        <div className="px-6 py-4 border-b border-outline flex items-center justify-between gap-4">
          <div className="flex items-baseline gap-3">
            <h2 id="transactions-heading" className="font-headline text-headline-md text-on-surface">
              Recent Transactions
            </h2>
            <span className="font-label text-label-md text-on-surface-variant tabular-nums">
              Latest {recentTransactions.length} of {transactions.length}
            </span>
          </div>
          <Link
            to="/transactions"
            className="font-label text-label-md text-on-surface-variant hover:text-on-surface underline underline-offset-4 transition-colors duration-state-change"
          >
            View all
          </Link>
        </div>

        {initialLoading ? (
          <div className="px-6 py-10 text-center font-body text-body-sm text-on-surface-variant">
            Loading transactions...
          </div>
        ) : recentTransactions.length === 0 ? (
          <div className="px-6 py-12 text-center space-y-3">
            <p className="font-body text-body-md text-on-surface-variant">
              No transactions logged for {formatMonthLabel(selectedMonth)}.
            </p>
            <button
              type="button"
              onClick={onOpenAddModal}
              className="inline-flex items-center justify-center px-3.5 py-1.5 bg-primary text-on-primary rounded font-label text-label-md hover:bg-primary/90 transition-colors duration-state-change"
            >
              Add your first entry
            </button>
          </div>
        ) : (
          <div className="w-full overflow-x-auto px-6 pb-2">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-outline">
                  <th scope="col" className="py-3 pr-4 font-label text-label-md text-on-surface-variant font-medium">
                    Date
                  </th>
                  <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-variant font-medium">
                    Title
                  </th>
                  <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-variant font-medium">
                    Category
                  </th>
                  <th scope="col" className="py-3 pl-4 text-right font-label text-label-md text-on-surface-variant font-medium">
                    Amount
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline">
                {recentTransactions.map((tx) => {
                  const isIncome = tx.type === 'income';
                  return (
                    <tr
                      key={tx._id}
                      tabIndex={0}
                      role="button"
                      onClick={() => onEditTransaction(tx)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onEditTransaction(tx);
                        }
                      }}
                      className="transition-colors duration-state-change ease-state-change hover:bg-surface-hover cursor-pointer"
                    >
                      <td className="py-3.5 pr-4 whitespace-nowrap text-on-surface-variant">
                        <span className="font-body text-body-sm tabular-nums">
                          {formatDisplayDate(tx.date)}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-on-surface">
                        <div className="font-body text-body-md font-medium">{tx.title}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center px-2 py-0.5 rounded bg-surface border border-outline text-on-surface-variant font-label text-label-md">
                          {tx.category}
                        </span>
                      </td>
                      <td className="py-3.5 pl-4 text-right whitespace-nowrap">
                        <span
                          className={`font-body text-body-md font-medium tabular-nums ${
                            isIncome ? 'text-income' : 'text-expense'
                          }`}
                        >
                          {isIncome ? '+' : '-'}
                          {formatINR(tx.amount)}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
