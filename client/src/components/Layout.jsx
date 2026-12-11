import { NavLink, Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getSelectableMonths } from '../utils/formatters';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/transactions', label: 'Transactions' },
  { to: '/budgets', label: 'Budgets' },
  { to: '/analytics', label: 'Expenses' },
];

export default function Layout({
  selectedMonth,
  onMonthChange,
  onOpenAddModal,
  children,
}) {
  const { user } = useAuth();
  const months = getSelectableMonths(12);
  const initials =
    (user?.name || 'User')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('') || 'U';

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-background">
      <header className="bg-surface border-b border-outline">
        <div className="max-w-[1120px] mx-auto px-3 sm:px-page-margin h-16 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center shrink-0">
            <Link
              to="/dashboard"
              className="font-headline text-headline-md text-on-surface tracking-tight"
            >
              Ledger
            </Link>
          </div>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-8">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  isActive
                    ? 'relative py-5 font-label text-label-lg text-on-surface border-b-2 border-primary'
                    : 'py-5 font-label text-label-lg text-on-surface-variant hover:text-on-surface transition-colors duration-state-change'
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
            <label htmlFor="month-selector" className="sr-only">
              Select month
            </label>
            <select
              id="month-selector"
              value={selectedMonth}
              onChange={(e) => onMonthChange(e.target.value)}
              className="bg-surface text-on-surface border border-outline rounded px-2 sm:px-3 py-1.5 pr-7 sm:pr-8 font-label text-label-md sm:text-label-lg max-w-[126px] sm:max-w-none truncate focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors duration-state-change cursor-pointer"
            >
              {months.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={onOpenAddModal}
              className="inline-flex items-center justify-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 bg-primary text-on-primary rounded font-label text-label-md sm:text-label-lg transition-colors duration-state-change ease-state-change hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
              <span>Add Entry</span>
            </button>

            <Link
              to="/profile"
              title="Profile & Preferences"
              aria-label="Profile"
              className="w-8 h-8 rounded-full bg-surface-container border border-outline flex items-center justify-center font-label text-label-md text-on-surface hover:border-outline-strong transition-colors duration-state-change shrink-0"
            >
              {initials}
            </Link>
          </div>
        </div>

        {/* Mobile navigation */}
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-outline px-4 flex items-center gap-6 overflow-x-auto"
        >
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                isActive
                  ? 'py-2.5 font-label text-label-md text-on-surface border-b-2 border-primary whitespace-nowrap'
                  : 'py-2.5 font-label text-label-md text-on-surface-variant hover:text-on-surface whitespace-nowrap'
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="flex-1 w-full max-w-[1120px] mx-auto px-4 sm:px-page-margin py-8 space-y-6">
        {children}
      </main>
    </div>
  );
}
