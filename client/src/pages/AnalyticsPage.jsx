import { useEffect, useState } from 'react';
import SummaryStrip from '../components/SummaryStrip';
import MonthlyBarChart from '../components/Charts/MonthlyBarChart';
import CategoryDonutChart from '../components/Charts/CategoryDonutChart';
import { fetchAnalyticsSummary, getApiErrorMessage } from '../api/client';
import { getCategoryColor } from '../constants/categories';
import { formatINR, formatMonthLabel } from '../utils/formatters';

export default function AnalyticsPage({ selectedMonth, refreshKey }) {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const data = await fetchAnalyticsSummary({ month: selectedMonth });
        if (active) setSummary(data);
      } catch (err) {
        if (active) setError(getApiErrorMessage(err, 'Failed to load analytics'));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [selectedMonth, refreshKey]);

  const trends = summary?.monthlyTrends || [];
  const categories = summary?.categoryTotals || [];
  const totalExpenses = summary?.totalExpenses ?? 0;

  const avgExpense =
    trends.length > 0
      ? trends.reduce((sum, m) => sum + m.expense, 0) / trends.length
      : 0;
  const topCat = categories[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">
            Monthly Expenses
          </h1>
          <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
            Categorized spending trends and cash flow for {formatMonthLabel(selectedMonth)}.
          </p>
        </div>
      </div>

      {error ? (
        <div className="bg-surface border border-expense/40 rounded-lg px-5 py-3 text-expense font-body text-body-sm">
          {error}
        </div>
      ) : null}

      <SummaryStrip
        ariaLabel="Expense summary"
        items={[
          {
            label: `${formatMonthLabel(selectedMonth, true)} Expenses`,
            value: loading ? '—' : formatINR(totalExpenses),
            valueClass: 'text-expense',
          },
          {
            label: '6-Month Avg Expense',
            value: loading ? '—' : formatINR(avgExpense),
            valueClass: 'text-on-surface',
          },
          {
            label: 'Top Category',
            value: loading
              ? '—'
              : topCat
                ? `${topCat.category} · ${Math.round(topCat.percentage)}%`
                : 'None',
            valueClass: 'text-on-surface',
          },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-[3fr_2fr] gap-6 items-start">
        <section
          aria-labelledby="chart-heading"
          className="bg-surface border border-outline rounded-lg p-6 space-y-5"
        >
          <div className="border-b border-outline pb-4">
            <h2 id="chart-heading" className="font-headline text-headline-md text-on-surface">
              6-Month Income vs. Expenses
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
              Monthly totals ending {formatMonthLabel(selectedMonth, true)}
            </p>
          </div>
          <MonthlyBarChart monthlyTrends={trends} />
        </section>

        <section
          aria-labelledby="donut-heading"
          className="bg-surface border border-outline rounded-lg p-6 space-y-4"
        >
          <div className="flex items-baseline justify-between gap-2 border-b border-outline pb-4">
            <h2 id="donut-heading" className="font-headline text-headline-md text-on-surface">
              Category Share
            </h2>
            <span className="font-label text-label-md text-on-surface-variant tabular-nums">
              {formatINR(totalExpenses)}
            </span>
          </div>
          <CategoryDonutChart
            categoryTotals={categories}
            totalExpenses={totalExpenses}
          />
        </section>
      </div>

      {/* Category Summary Table */}
      <section aria-labelledby="cat-table-heading" className="bg-surface border border-outline rounded-lg">
        <div className="px-6 py-4 border-b border-outline flex items-center justify-between gap-4">
          <h2 id="cat-table-heading" className="font-headline text-headline-md text-on-surface">
            Category Summary
          </h2>
          <span className="font-label text-label-md text-on-surface-variant">
            {formatMonthLabel(selectedMonth)}
          </span>
        </div>

        {categories.length === 0 ? (
          <div className="px-6 py-10 text-center font-body text-body-sm text-on-surface-variant">
            No categorized expenses for {formatMonthLabel(selectedMonth)}.
          </div>
        ) : (
          <div className="w-full overflow-x-auto px-6 pb-2">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-outline">
                  <th scope="col" className="py-3 pr-4 font-label text-label-md text-on-surface-variant font-medium">
                    Category
                  </th>
                  <th scope="col" className="py-3 px-4 text-right font-label text-label-md text-on-surface-variant font-medium">
                    Entries
                  </th>
                  <th scope="col" className="py-3 px-4 text-right font-label text-label-md text-on-surface-variant font-medium">
                    Total Spent
                  </th>
                  <th scope="col" className="py-3 pl-4 font-label text-label-md text-on-surface-variant font-medium w-48">
                    Share
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline">
                {categories.map((cat, idx) => (
                  <tr key={cat.category} className="hover:bg-surface-hover transition-colors duration-state-change">
                    <td className="py-3.5 pr-4">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: getCategoryColor(cat.category, idx) }}
                          aria-hidden="true"
                        />
                        <span className="font-body text-body-md font-medium text-on-surface">
                          {cat.category}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums">
                      <span className="font-body text-body-sm text-on-surface-variant">
                        {cat.count}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums">
                      <span className="font-body text-body-md font-medium text-on-surface">
                        {formatINR(cat.total)}
                      </span>
                    </td>
                    <td className="py-3.5 pl-4">
                      <div className="flex items-center gap-2.5">
                        <div className="flex-1 h-1.5 bg-surface-container rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${cat.percentage}%`,
                              backgroundColor: getCategoryColor(cat.category, idx),
                            }}
                          />
                        </div>
                        <span className="font-label text-label-md text-on-surface-variant tabular-nums w-10 text-right">
                          {Math.round(cat.percentage)}%
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
