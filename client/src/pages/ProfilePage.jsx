import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../api/client';
import { formatINR } from '../utils/formatters';

const ACCOUNT_TYPES = ['Savings', 'Checking', 'Credit Card', 'Cash', 'UPI / Wallet'];

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, updateProfile, logout } = useAuth();

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    city: user?.city || '',
    monthlyIncome: String(user?.monthlyIncome ?? 0),
    incomeSource: user?.incomeSource || 'Salary',
    accountName: user?.accountName || '',
    accountType: user?.accountType || 'Savings',
    openingBalance: String(user?.openingBalance ?? 0),
    monthlyExpenseTarget: String(user?.monthlyExpenseTarget ?? 0),
  });

  const initials =
    (user?.name || 'User')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('') || 'U';

  function openEdit() {
    setError('');
    setDraft({
      name: user?.name || '',
      phone: user?.phone || '',
      city: user?.city || '',
      monthlyIncome: String(user?.monthlyIncome ?? 0),
      incomeSource: user?.incomeSource || 'Salary',
      accountName: user?.accountName || '',
      accountType: user?.accountType || 'Savings',
      openingBalance: String(user?.openingBalance ?? 0),
      monthlyExpenseTarget: String(user?.monthlyExpenseTarget ?? 0),
    });
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await updateProfile({
        name: draft.name.trim(),
        phone: draft.phone.trim(),
        city: draft.city.trim(),
        monthlyIncome: Number(draft.monthlyIncome) || 0,
        incomeSource: draft.incomeSource.trim() || 'Salary',
        accountName: draft.accountName.trim(),
        accountType: draft.accountType,
        openingBalance: Number(draft.openingBalance) || 0,
        monthlyExpenseTarget: Number(draft.monthlyExpenseTarget) || 0,
      });
      setModalOpen(false);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to update profile'));
    } finally {
      setSaving(false);
    }
  }

  function handleSignOut() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="max-w-[760px] mx-auto space-y-6">
      <div>
        <h1 className="font-headline text-headline-lg text-on-surface">Profile</h1>
        <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
          Personal details, income baseline, linked account, and expense monitoring targets.
        </p>
      </div>

      {/* Identity Card */}
      <section
        aria-label="Account identity"
        className="bg-surface border border-outline rounded-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-surface-container border border-outline flex items-center justify-center font-headline text-headline-md text-on-surface shrink-0">
            {initials}
          </div>
          <div>
            <h2 className="font-headline text-headline-md text-on-surface">
              {user?.name}
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              {user?.email}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openEdit}
          className="inline-flex items-center justify-center px-4 py-2 bg-surface text-on-surface border border-outline rounded font-label text-label-lg hover:bg-surface-hover hover:border-outline-strong transition-colors duration-state-change self-start sm:self-center"
        >
          Edit details
        </button>
      </section>

      {/* Personal Details */}
      <section aria-labelledby="personal-details-heading" className="bg-surface border border-outline rounded-lg">
        <div className="px-6 py-4 border-b border-outline">
          <h2 id="personal-details-heading" className="font-headline text-headline-md text-on-surface">
            Personal Details
          </h2>
        </div>

        <dl className="divide-y divide-outline">
          <div className="px-6 py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
            <dt className="font-body text-body-sm text-on-surface-variant">Full Name</dt>
            <dd className="font-body text-body-md text-on-surface sm:col-span-2">{user?.name}</dd>
          </div>
          <div className="px-6 py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
            <dt className="font-body text-body-sm text-on-surface-variant">Email Address</dt>
            <dd className="font-body text-body-md text-on-surface sm:col-span-2">{user?.email}</dd>
          </div>
          <div className="px-6 py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
            <dt className="font-body text-body-sm text-on-surface-variant">Phone Number</dt>
            <dd className="font-body text-body-md text-on-surface tabular-nums sm:col-span-2">
              {user?.phone || '—'}
            </dd>
          </div>
          <div className="px-6 py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
            <dt className="font-body text-body-sm text-on-surface-variant">City &amp; Timezone</dt>
            <dd className="font-body text-body-md text-on-surface sm:col-span-2">
              {user?.city || 'India (IST · UTC+5:30)'}
            </dd>
          </div>
        </dl>
      </section>

      {/* Income, Account & Expense Monitoring */}
      <section aria-labelledby="preferences-heading" className="bg-surface border border-outline rounded-lg">
        <div className="px-6 py-4 border-b border-outline">
          <h2 id="preferences-heading" className="font-headline text-headline-md text-on-surface">
            Income, Account &amp; Monitoring Setup
          </h2>
        </div>

        <dl className="divide-y divide-outline">
          <div className="px-6 py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
            <dt className="font-body text-body-sm text-on-surface-variant">Monthly Income Baseline</dt>
            <dd className="font-body text-body-md text-income font-medium tabular-nums sm:col-span-2">
              {formatINR(user?.monthlyIncome || 0)} ({user?.incomeSource || 'Salary'})
            </dd>
          </div>
          <div className="px-6 py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
            <dt className="font-body text-body-sm text-on-surface-variant">Primary Account</dt>
            <dd className="font-body text-body-md text-on-surface sm:col-span-2">
              {user?.accountName || 'Primary Savings Account'} · {user?.accountType || 'Savings'}
            </dd>
          </div>
          <div className="px-6 py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
            <dt className="font-body text-body-sm text-on-surface-variant">Opening Balance</dt>
            <dd className="font-body text-body-md text-on-surface tabular-nums sm:col-span-2">
              {formatINR(user?.openingBalance || 0)}
            </dd>
          </div>
          <div className="px-6 py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
            <dt className="font-body text-body-sm text-on-surface-variant">Monthly Expense Target</dt>
            <dd className="font-body text-body-md text-on-surface tabular-nums sm:col-span-2">
              {formatINR(user?.monthlyExpenseTarget || 0)}
            </dd>
          </div>
          <div className="px-6 py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
            <dt className="font-body text-body-sm text-on-surface-variant">Monitored Categories</dt>
            <dd className="font-body text-body-md text-on-surface sm:col-span-2">
              {(user?.trackedCategories || []).join(', ') || 'All categories'}
            </dd>
          </div>
        </dl>
      </section>

      <div className="flex items-center justify-between pt-2">
        <Link
          to="/dashboard"
          className="font-label text-label-md text-on-surface-variant hover:text-on-surface transition-colors duration-state-change"
        >
          ← Back to Dashboard
        </Link>
        <button
          type="button"
          onClick={handleSignOut}
          className="inline-flex items-center justify-center px-4 py-2 bg-surface text-expense border border-outline rounded font-label text-label-lg hover:bg-surface-hover hover:border-outline-strong transition-colors duration-state-change"
        >
          Sign out
        </button>
      </div>

      {modalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#171717]/25 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="profile-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !saving) setModalOpen(false);
          }}
        >
          <div className="w-full max-w-md bg-surface text-on-surface border border-outline rounded-lg overflow-hidden max-h-[90vh] overflow-y-auto">
            <form onSubmit={handleSave}>
              <header className="flex items-start justify-between gap-4 px-6 pt-5 pb-4 border-b border-outline">
                <div>
                  <h2 id="profile-modal-title" className="font-headline text-headline-md text-on-surface">
                    Edit Account &amp; Monitoring Details
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
                    Update personal info, income baseline, account, and expense target.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  disabled={saving}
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

                <label className="block space-y-1.5">
                  <span className="block font-label text-label-md text-on-surface-variant">
                    Full Name
                  </span>
                  <input
                    type="text"
                    required
                    value={draft.name}
                    onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                    className="block w-full px-3 py-2 bg-surface text-on-surface border border-outline rounded font-body text-body-md focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block space-y-1.5">
                    <span className="block font-label text-label-md text-on-surface-variant">
                      Phone Number
                    </span>
                    <input
                      type="tel"
                      value={draft.phone}
                      onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                      className="block w-full px-3 py-2 bg-surface text-on-surface border border-outline rounded font-body text-body-md tabular-nums focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="block font-label text-label-md text-on-surface-variant">
                      City &amp; Timezone
                    </span>
                    <input
                      type="text"
                      value={draft.city}
                      onChange={(e) => setDraft({ ...draft, city: e.target.value })}
                      className="block w-full px-3 py-2 bg-surface text-on-surface border border-outline rounded font-body text-body-md focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block space-y-1.5">
                    <span className="block font-label text-label-md text-on-surface-variant">
                      Monthly Income (₹)
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={draft.monthlyIncome}
                      onChange={(e) => setDraft({ ...draft, monthlyIncome: e.target.value })}
                      className="block w-full px-3 py-2 bg-surface text-on-surface border border-outline rounded font-body text-body-md tabular-nums focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="block font-label text-label-md text-on-surface-variant">
                      Expense Target (₹)
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={draft.monthlyExpenseTarget}
                      onChange={(e) => setDraft({ ...draft, monthlyExpenseTarget: e.target.value })}
                      className="block w-full px-3 py-2 bg-surface text-on-surface border border-outline rounded font-body text-body-md tabular-nums focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block space-y-1.5">
                    <span className="block font-label text-label-md text-on-surface-variant">
                      Primary Account
                    </span>
                    <input
                      type="text"
                      value={draft.accountName}
                      onChange={(e) => setDraft({ ...draft, accountName: e.target.value })}
                      className="block w-full px-3 py-2 bg-surface text-on-surface border border-outline rounded font-body text-body-md focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="block font-label text-label-md text-on-surface-variant">
                      Account Type
                    </span>
                    <select
                      value={draft.accountType}
                      onChange={(e) => setDraft({ ...draft, accountType: e.target.value })}
                      className="block w-full px-3 py-2 bg-surface text-on-surface border border-outline rounded font-body text-body-md focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                    >
                      {ACCOUNT_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>

              <footer className="flex items-center justify-end gap-3 px-6 py-4 border-t border-outline bg-surface-hover">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  disabled={saving}
                  className="inline-flex items-center justify-center px-4 py-2 bg-surface text-on-surface border border-outline rounded font-label text-label-lg hover:bg-surface-hover"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center px-4 py-2 bg-primary text-on-primary rounded font-label text-label-lg hover:bg-primary/90 disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </footer>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
