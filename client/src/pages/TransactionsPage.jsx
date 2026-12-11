import { useEffect, useMemo, useState } from 'react';
import { Download, Plus, Search } from 'lucide-react';
import {
  deleteTransaction,
  fetchTransactions,
  getApiErrorMessage,
} from '../api/client';
import { ALL_CATEGORIES } from '../constants/categories';
import { downloadTransactionsCsv } from '../utils/exportCsv';
import {
  formatDisplayDate,
  formatINR,
  formatMonthLabel,
  getMonthDateBounds,
} from '../utils/formatters';

export default function TransactionsPage({
  selectedMonth,
  refreshKey,
  onEditTransaction,
  onOpenAddModal,
  onMutated,
}) {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  const [scopeAllMonths, setScopeAllMonths] = useState(false);
  const [typeFilter, setTypeFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [startDateFilter, setStartDateFilter] = useState('');
  const [endDateFilter, setEndDateFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState('date-desc');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const params = {};
        if (startDateFilter || endDateFilter) {
          if (startDateFilter) params.startDate = startDateFilter;
          if (endDateFilter) params.endDate = endDateFilter;
        } else if (!scopeAllMonths) {
          const { startDate, endDate } = getMonthDateBounds(selectedMonth);
          params.startDate = startDate;
          params.endDate = endDate;
        }
        if (typeFilter !== 'all') params.type = typeFilter;
        if (categoryFilter !== 'all') params.category = categoryFilter;

        const rows = await fetchTransactions(params);
        if (active) setTransactions(rows);
      } catch (err) {
        if (active) setError(getApiErrorMessage(err, 'Failed to load transactions'));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [
    selectedMonth,
    scopeAllMonths,
    typeFilter,
    categoryFilter,
    startDateFilter,
    endDateFilter,
    refreshKey,
  ]);

  const categoriesInList = useMemo(() => {
    const set = new Set(ALL_CATEGORIES);
    transactions.forEach((tx) => set.add(tx.category));
    return [...set];
  }, [transactions]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = transactions.filter((tx) => {
      if (!q) return true;
      const hay = `${tx.title} ${tx.category} ${tx.notes || ''}`.toLowerCase();
      return hay.includes(q);
    });

    return [...list].sort((a, b) => {
      if (sortOrder === 'date-desc') return new Date(b.date) - new Date(a.date);
      if (sortOrder === 'date-asc') return new Date(a.date) - new Date(b.date);
      if (sortOrder === 'amount-desc') return b.amount - a.amount;
      if (sortOrder === 'amount-asc') return a.amount - b.amount;
      return 0;
    });
  }, [transactions, searchQuery, sortOrder]);

  const { totalIn, totalOut } = useMemo(() => {
    return filtered.reduce(
      (acc, tx) => {
        if (tx.type === 'income') acc.totalIn += tx.amount;
        else acc.totalOut += tx.amount;
        return acc;
      },
      { totalIn: 0, totalOut: 0 }
    );
  }, [filtered]);

  function clearFilters() {
    setSearchQuery('');
    setCategoryFilter('all');
    setTypeFilter('all');
    setStartDateFilter('');
    setEndDateFilter('');
  }

  async function handleDelete(tx) {
    setError('');
    setDeletingId(tx._id);
    try {
      await deleteTransaction(tx._id);
      setTransactions((prev) => prev.filter((item) => item._id !== tx._id));
      onMutated?.();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete transaction'));
    } finally {
      setDeletingId(null);
    }
  }

  function handleExportCsv() {
    if (filtered.length === 0) return;
    const scopeLabel =
      startDateFilter || endDateFilter
        ? 'custom'
        : scopeAllMonths
          ? 'all'
          : selectedMonth;
    downloadTransactionsCsv(filtered, `ledger-transactions-${scopeLabel}.csv`);
  }

  const hasActiveFilters =
    Boolean(searchQuery) ||
    categoryFilter !== 'all' ||
    typeFilter !== 'all' ||
    Boolean(startDateFilter) ||
    Boolean(endDateFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Transactions</h1>
          <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
            {startDateFilter || endDateFilter
              ? 'Filtered ledger by custom date range.'
              : scopeAllMonths
                ? 'Complete ledger of income and expenses across all months.'
                : `Complete ledger of income and expenses for ${formatMonthLabel(selectedMonth)}.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-4 tabular-nums">
            <span className="font-body text-body-sm text-on-surface-variant">
              In: <span className="text-income font-medium">{formatINR(totalIn)}</span>
            </span>
            <span className="text-outline-strong" aria-hidden="true">
              |
            </span>
            <span className="font-body text-body-sm text-on-surface-variant">
              Out: <span className="text-expense font-medium">{formatINR(totalOut)}</span>
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={loading || filtered.length === 0}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-surface text-on-surface border border-outline rounded font-label text-label-md hover:bg-surface-hover hover:border-outline-strong disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-state-change whitespace-nowrap"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={onOpenAddModal}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-primary text-on-primary rounded font-label text-label-md hover:bg-primary/90 transition-colors duration-state-change whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Add Transaction</span>
            </button>
          </div>
        </div>
      </div>

      {error ? (
        <div className="bg-surface border border-expense/40 rounded-lg px-5 py-3 text-expense font-body text-body-sm">
          {error}
        </div>
      ) : null}

      <section aria-label="Transactions ledger" className="bg-surface border border-outline rounded-lg">
        {/* Filter & Search Toolbar */}
        <div className="p-4 sm:px-6 border-b border-outline space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <label htmlFor="search-input" className="sr-only">
                Search transactions
              </label>
              <Search
                className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, category, or notes..."
                className="block w-full pl-9 pr-3 py-1.5 bg-surface text-on-surface border border-outline rounded font-body text-body-sm placeholder:text-on-surface-variant/70 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors duration-state-change"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setStartDateFilter('');
                  setEndDateFilter('');
                  setScopeAllMonths((prev) => !prev);
                }}
                className={`px-2.5 py-1.5 rounded font-label text-label-md border transition-colors duration-state-change ${
                  scopeAllMonths && !startDateFilter && !endDateFilter
                    ? 'bg-background text-on-surface border-outline'
                    : 'bg-surface text-on-surface-variant border-outline hover:text-on-surface'
                }`}
              >
                {scopeAllMonths ? 'All Months' : formatMonthLabel(selectedMonth, true)}
              </button>

              <div
                className="inline-flex border border-outline rounded p-0.5 bg-background"
                role="group"
                aria-label="Filter by entry type"
              >
                {[
                  { key: 'all', label: 'All' },
                  { key: 'expense', label: 'Expenses' },
                  { key: 'income', label: 'Income' },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setTypeFilter(tab.key)}
                    className={
                      typeFilter === tab.key
                        ? 'px-2.5 py-1 rounded-sm font-label text-label-md bg-surface text-on-surface border border-outline transition-colors duration-state-change'
                        : 'px-2.5 py-1 rounded-sm font-label text-label-md bg-transparent text-on-surface-variant border border-transparent hover:text-on-surface transition-colors duration-state-change'
                    }
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <select
                aria-label="Filter by category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="bg-surface text-on-surface border border-outline rounded px-3 py-1.5 pr-8 font-label text-label-md focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors duration-state-change cursor-pointer"
              >
                <option value="all">All Categories</option>
                {categoriesInList.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <select
                aria-label="Sort transactions"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="bg-surface text-on-surface border border-outline rounded px-3 py-1.5 pr-8 font-label text-label-md focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors duration-state-change cursor-pointer"
              >
                <option value="date-desc">Newest first</option>
                <option value="date-asc">Oldest first</option>
                <option value="amount-desc">Amount: High to Low</option>
                <option value="amount-asc">Amount: Low to High</option>
              </select>
            </div>
          </div>

          {/* Date range row */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <span className="font-label text-label-md text-on-surface-variant">Date range:</span>
            <label className="inline-flex items-center gap-2">
              <span className="font-label text-label-md text-on-surface-variant">From</span>
              <input
                type="date"
                value={startDateFilter}
                max={endDateFilter || undefined}
                onChange={(e) => setStartDateFilter(e.target.value)}
                className="bg-surface text-on-surface border border-outline rounded px-2.5 py-1 font-body text-body-sm tabular-nums focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </label>
            <label className="inline-flex items-center gap-2">
              <span className="font-label text-label-md text-on-surface-variant">To</span>
              <input
                type="date"
                value={endDateFilter}
                min={startDateFilter || undefined}
                onChange={(e) => setEndDateFilter(e.target.value)}
                className="bg-surface text-on-surface border border-outline rounded px-2.5 py-1 font-body text-body-sm tabular-nums focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </label>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="font-label text-label-md text-on-surface-variant hover:text-on-surface underline underline-offset-4 transition-colors duration-state-change"
              >
                Reset filters
              </button>
            ) : null}
          </div>
        </div>

        {/* Table */}
        {loading ? (
          <div className="px-6 py-12 text-center font-body text-body-sm text-on-surface-variant">
            Loading transactions...
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-12 text-center space-y-3">
            <p className="font-body text-body-md text-on-surface-variant">
              No transactions match the current search or filters.
            </p>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center justify-center px-3.5 py-1.5 bg-surface text-on-surface border border-outline rounded font-label text-label-md hover:bg-surface-hover transition-colors duration-state-change"
              >
                Clear filters
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenAddModal}
                className="inline-flex items-center justify-center px-4 py-2 bg-primary text-on-primary rounded font-label text-label-md hover:bg-primary/90 transition-colors duration-state-change"
              >
                Add Transaction
              </button>
            )}
          </div>
        ) : (
          <div className="w-full overflow-x-auto px-4 sm:px-6">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-outline">
                  <th scope="col" className="py-3 pr-4 font-label text-label-md text-on-surface-variant font-medium whitespace-nowrap">
                    Date
                  </th>
                  <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-variant font-medium">
                    Title
                  </th>
                  <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-variant font-medium whitespace-nowrap">
                    Category
                  </th>
                  <th scope="col" className="hidden md:table-cell py-3 px-4 font-label text-label-md text-on-surface-variant font-medium">
                    Notes
                  </th>
                  <th scope="col" className="py-3 px-4 text-right font-label text-label-md text-on-surface-variant font-medium whitespace-nowrap">
                    Amount
                  </th>
                  <th scope="col" className="py-3 pl-4 text-right font-label text-label-md text-on-surface-variant font-medium whitespace-nowrap">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline">
                {filtered.map((tx) => {
                  const isIncome = tx.type === 'income';
                  const isDeleting = deletingId === tx._id;
                  return (
                    <tr
                      key={tx._id}
                      className="transition-colors duration-state-change ease-state-change hover:bg-surface-hover"
                    >
                      <td className="py-3.5 pr-4 whitespace-nowrap text-on-surface-variant">
                        <span className="font-body text-body-sm tabular-nums">
                          {formatDisplayDate(tx.date)}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-on-surface">
                        <span className="font-body text-body-md font-medium">{tx.title}</span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center px-2 py-0.5 rounded bg-surface border border-outline text-on-surface-variant font-label text-label-md">
                          {tx.category}
                        </span>
                      </td>
                      <td className="hidden md:table-cell py-3.5 px-4 text-on-surface-variant">
                        <span className="font-body text-body-sm truncate block max-w-[240px]">
                          {tx.notes || '—'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <span
                          className={`font-body text-body-md font-medium tabular-nums ${
                            isIncome ? 'text-income' : 'text-expense'
                          }`}
                        >
                          {isIncome ? '+' : '-'}
                          {formatINR(tx.amount)}
                        </span>
                      </td>
                      <td className="py-3.5 pl-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => onEditTransaction(tx)}
                            disabled={isDeleting}
                            className="font-label text-label-md text-on-surface-variant hover:text-on-surface underline underline-offset-4 transition-colors duration-state-change"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(tx)}
                            disabled={isDeleting}
                            className="font-label text-label-md text-on-surface-variant hover:text-expense underline underline-offset-4 disabled:opacity-50 transition-colors duration-state-change"
                          >
                            {isDeleting ? 'Deleting...' : 'Delete'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="px-4 sm:px-6 py-3.5 border-t border-outline flex items-center justify-between gap-4 bg-surface-hover rounded-b-lg">
          <span className="font-label text-label-md text-on-surface-variant tabular-nums">
            Showing {filtered.length} of {transactions.length} entries
          </span>
          <span className="font-label text-label-md text-on-surface-variant">
            Synced with ledger
          </span>
        </div>
      </section>
    </div>
  );
}
