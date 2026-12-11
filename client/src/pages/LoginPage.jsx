import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../api/client';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../constants/categories';

const ACCOUNT_TYPES = ['Savings', 'Checking', 'Credit Card', 'Cash', 'UPI / Wallet'];

export default function LoginPage({ initialMode = 'signin' }) {
  const navigate = useNavigate();
  const { login, register } = useAuth();

  const [mode, setMode] = useState(initialMode); // 'signin' | 'signup'
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Sign-in / shared credentials
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Onboarding financial setup (signup)
  const [monthlyIncome, setMonthlyIncome] = useState('');
  const [incomeSource, setIncomeSource] = useState('Salary');
  const [accountName, setAccountName] = useState('HDFC Savings');
  const [accountType, setAccountType] = useState('Savings');
  const [openingBalance, setOpeningBalance] = useState('');
  const [monthlyExpenseTarget, setMonthlyExpenseTarget] = useState('');
  const [trackedCategories, setTrackedCategories] = useState([
    'Rent',
    'Food',
    'Travel',
    'Bills',
    'Other',
  ]);
  const [initialExpenses, setInitialExpenses] = useState([
    { title: '', category: 'Rent', amount: '' },
  ]);

  function switchMode(nextMode) {
    setMode(nextMode);
    setError('');
  }

  function toggleCategory(cat) {
    setTrackedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  }

  function updateInitialExpense(index, field, value) {
    setInitialExpenses((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
  }

  function addInitialExpenseRow() {
    setInitialExpenses((prev) => [
      ...prev,
      { title: '', category: trackedCategories[0] || 'Food', amount: '' },
    ]);
  }

  function removeInitialExpenseRow(index) {
    setInitialExpenses((prev) => prev.filter((_, idx) => idx !== index));
  }

  function fillDemoCredentials() {
    setMode('signin');
    setEmail('arjun.kulkarni@example.in');
    setPassword('Ledger@123');
    setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!email.trim() || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'signin') {
        await login({ email: email.trim(), password });
      } else {
        if (!name.trim()) {
          setError('Full name is required.');
          setSubmitting(false);
          return;
        }
        const cleanedExpenses = initialExpenses
          .filter((item) => item.title.trim() && Number(item.amount) > 0)
          .map((item) => ({
            title: item.title.trim(),
            category: item.category,
            amount: Number(item.amount),
          }));

        await register({
          name: name.trim(),
          email: email.trim(),
          password,
          monthlyIncome: Number(monthlyIncome) || 0,
          incomeSource,
          accountName: accountName.trim() || 'Primary Savings Account',
          accountType,
          openingBalance: Number(openingBalance) || 0,
          monthlyExpenseTarget: Number(monthlyExpenseTarget) || 0,
          trackedCategories,
          initialExpenses: cleanedExpenses,
        });
      }
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Authentication failed'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-background text-on-background px-4 py-10">
      <div className={`w-full ${mode === 'signup' ? 'max-w-[580px]' : 'max-w-[420px]'} space-y-6`}>
        <div className="text-center space-y-1">
          <span className="inline-block font-headline text-headline-lg text-on-surface tracking-tight">
            Ledger
          </span>
          <p className="font-body text-body-sm text-on-surface-variant">
            {mode === 'signin'
              ? 'Sign in to your personal finance workspace'
              : 'Create your account with income, account, and expense monitoring details'}
          </p>
        </div>

        <section
          aria-label="Authentication form"
          className="bg-surface border border-outline rounded-lg p-6 sm:p-8 space-y-6"
        >
          {/* Mode Tabs */}
          <div
            className="grid grid-cols-2 border border-outline rounded p-0.5 bg-background"
            role="tablist"
            aria-label="Authentication mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signin'}
              onClick={() => switchMode('signin')}
              className={
                mode === 'signin'
                  ? 'py-1.5 rounded-sm font-label text-label-lg bg-surface text-on-surface border border-outline transition-colors duration-state-change'
                  : 'py-1.5 rounded-sm font-label text-label-lg bg-transparent text-on-surface-variant border border-transparent hover:text-on-surface transition-colors duration-state-change'
              }
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              onClick={() => switchMode('signup')}
              className={
                mode === 'signup'
                  ? 'py-1.5 rounded-sm font-label text-label-lg bg-surface text-on-surface border border-outline transition-colors duration-state-change'
                  : 'py-1.5 rounded-sm font-label text-label-lg bg-transparent text-on-surface-variant border border-transparent hover:text-on-surface transition-colors duration-state-change'
              }
            >
              Create account
            </button>
          </div>

          {error ? (
            <div className="px-3 py-2 rounded border border-expense/30 bg-expense/5 text-expense font-body text-body-sm">
              {error}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {mode === 'signup' ? (
              <label className="block space-y-1.5">
                <span className="block font-label text-label-md text-on-surface-variant">
                  Full Name
                </span>
                <input
                  type="text"
                  required
                  placeholder="Arjun Kulkarni"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="block w-full px-3 py-2 bg-surface text-on-surface border border-outline rounded font-body text-body-md placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </label>
            ) : null}

            <div className={mode === 'signup' ? 'grid grid-cols-1 sm:grid-cols-2 gap-4' : 'space-y-4'}>
              <label className="block space-y-1.5">
                <span className="block font-label text-label-md text-on-surface-variant">
                  Email address
                </span>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="arjun@example.in"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block w-full px-3 py-2 bg-surface text-on-surface border border-outline rounded font-body text-body-md placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </label>

              <div className="space-y-1.5">
                <label
                  htmlFor="auth-password"
                  className="block font-label text-label-md text-on-surface-variant"
                >
                  Password
                </label>
                <div className="relative flex items-center">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                    placeholder="Min. 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="block w-full pl-3 pr-10 py-2 bg-surface text-on-surface border border-outline rounded font-body text-body-md placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 inline-flex items-center justify-center w-7 h-7 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors duration-state-change"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {mode === 'signup' ? (
              <>
                {/* Income & Account Setup */}
                <div className="pt-3 border-t border-outline space-y-4">
                  <h2 className="font-headline text-title-md text-on-surface">
                    Income &amp; Account Information
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="block space-y-1.5">
                      <span className="block font-label text-label-md text-on-surface-variant">
                        Monthly Income (₹)
                      </span>
                      <div className="relative flex items-center">
                        <span
                          aria-hidden="true"
                          className="absolute left-3 font-body text-body-md text-on-surface-variant"
                        >
                          ₹
                        </span>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          placeholder="120000"
                          value={monthlyIncome}
                          onChange={(e) => setMonthlyIncome(e.target.value)}
                          className="block w-full pl-7 pr-3 py-2 bg-surface text-on-surface border border-outline rounded font-body text-body-md tabular-nums focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                        />
                      </div>
                    </label>

                    <label className="block space-y-1.5">
                      <span className="block font-label text-label-md text-on-surface-variant">
                        Primary Income Source
                      </span>
                      <select
                        value={incomeSource}
                        onChange={(e) => setIncomeSource(e.target.value)}
                        className="block w-full px-3 py-2 bg-surface text-on-surface border border-outline rounded font-body text-body-md focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                      >
                        {INCOME_CATEGORIES.map((src) => (
                          <option key={src} value={src}>
                            {src}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <label className="block space-y-1.5 sm:col-span-1">
                      <span className="block font-label text-label-md text-on-surface-variant">
                        Account Name
                      </span>
                      <input
                        type="text"
                        placeholder="HDFC Savings"
                        value={accountName}
                        onChange={(e) => setAccountName(e.target.value)}
                        className="block w-full px-3 py-2 bg-surface text-on-surface border border-outline rounded font-body text-body-md focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                      />
                    </label>

                    <label className="block space-y-1.5">
                      <span className="block font-label text-label-md text-on-surface-variant">
                        Account Type
                      </span>
                      <select
                        value={accountType}
                        onChange={(e) => setAccountType(e.target.value)}
                        className="block w-full px-3 py-2 bg-surface text-on-surface border border-outline rounded font-body text-body-md focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                      >
                        {ACCOUNT_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block space-y-1.5">
                      <span className="block font-label text-label-md text-on-surface-variant">
                        Opening Balance (₹)
                      </span>
                      <div className="relative flex items-center">
                        <span
                          aria-hidden="true"
                          className="absolute left-3 font-body text-body-md text-on-surface-variant"
                        >
                          ₹
                        </span>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          placeholder="50000"
                          value={openingBalance}
                          onChange={(e) => setOpeningBalance(e.target.value)}
                          className="block w-full pl-7 pr-3 py-2 bg-surface text-on-surface border border-outline rounded font-body text-body-md tabular-nums focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                        />
                      </div>
                    </label>
                  </div>
                </div>

                {/* Expense Monitoring Setup */}
                <div className="pt-3 border-t border-outline space-y-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="font-headline text-title-md text-on-surface">
                      Expense Monitoring Setup
                    </h2>
                    <span className="font-body text-body-sm text-on-surface-variant">
                      Helps monitor spending limits &amp; alerts
                    </span>
                  </div>

                  <label className="block space-y-1.5">
                    <span className="block font-label text-label-md text-on-surface-variant">
                      Monthly Expense Target / Cap (₹)
                    </span>
                    <div className="relative flex items-center">
                      <span
                        aria-hidden="true"
                        className="absolute left-3 font-body text-body-md text-on-surface-variant"
                      >
                        ₹
                      </span>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        placeholder="60000"
                        value={monthlyExpenseTarget}
                        onChange={(e) => setMonthlyExpenseTarget(e.target.value)}
                        className="block w-full pl-7 pr-3 py-2 bg-surface text-on-surface border border-outline rounded font-body text-body-md tabular-nums focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                      />
                    </div>
                  </label>

                  <div className="space-y-2">
                    <span className="block font-label text-label-md text-on-surface-variant">
                      Expense Categories to Monitor
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {EXPENSE_CATEGORIES.map((cat) => {
                        const selected = trackedCategories.includes(cat);
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => toggleCategory(cat)}
                            className={`px-2.5 py-1 rounded border font-label text-label-md transition-colors duration-state-change ${
                              selected
                                ? 'bg-primary text-on-primary border-primary'
                                : 'bg-surface text-on-surface-variant border-outline hover:border-outline-strong'
                            }`}
                          >
                            {cat}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-label text-label-md text-on-surface-variant">
                        Initial / Recurring Expenses to Log (optional)
                      </span>
                      <button
                        type="button"
                        onClick={addInitialExpenseRow}
                        className="inline-flex items-center gap-1 font-label text-label-md text-on-surface underline underline-offset-4 hover:text-on-surface-variant"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Add expense</span>
                      </button>
                    </div>

                    {initialExpenses.map((row, idx) => (
                      <div key={idx} className="grid grid-cols-1 sm:grid-cols-[1fr_110px_110px_auto] gap-2 items-center">
                        <input
                          type="text"
                          placeholder="e.g., Apartment Rent"
                          value={row.title}
                          onChange={(e) => updateInitialExpense(idx, 'title', e.target.value)}
                          className="block w-full px-2.5 py-1.5 bg-surface text-on-surface border border-outline rounded font-body text-body-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                        />
                        <select
                          value={row.category}
                          onChange={(e) => updateInitialExpense(idx, 'category', e.target.value)}
                          className="block w-full px-2 py-1.5 bg-surface text-on-surface border border-outline rounded font-body text-body-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                        >
                          {EXPENSE_CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          placeholder="₹ Amount"
                          value={row.amount}
                          onChange={(e) => updateInitialExpense(idx, 'amount', e.target.value)}
                          className="block w-full px-2.5 py-1.5 bg-surface text-on-surface border border-outline rounded font-body text-body-sm tabular-nums focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                        />
                        <button
                          type="button"
                          onClick={() => removeInitialExpenseRow(idx)}
                          aria-label="Remove expense row"
                          className="p-1.5 text-on-surface-variant hover:text-expense"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-primary text-on-primary rounded font-label text-label-lg hover:bg-primary/90 disabled:opacity-60 transition-colors duration-state-change"
            >
              {submitting
                ? mode === 'signin'
                  ? 'Signing in...'
                  : 'Creating account...'
                : mode === 'signin'
                  ? 'Sign in'
                  : 'Create account & Start tracking'}
            </button>
          </form>

          {mode === 'signin' ? (
            <div className="pt-4 border-t border-outline flex flex-wrap items-center justify-between gap-2">
              <span className="font-body text-body-sm text-on-surface-variant">
                Demo: <span className="font-mono text-mono-sm text-on-surface">arjun.kulkarni@example.in</span>
              </span>
              <button
                type="button"
                onClick={fillDemoCredentials}
                className="font-label text-label-md text-on-surface underline underline-offset-4 hover:text-on-surface-variant"
              >
                Use demo account
              </button>
            </div>
          ) : null}
        </section>
      </div>
    </main>
  );
}
