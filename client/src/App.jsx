import { useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import EntryModal from './components/EntryModal';
import OverviewPage from './pages/OverviewPage';
import TransactionsPage from './pages/TransactionsPage';
import BudgetsPage from './pages/BudgetsPage';
import AnalyticsPage from './pages/AnalyticsPage';
import ProfilePage from './pages/ProfilePage';
import LoginPage from './pages/LoginPage';
import { getCurrentYearMonth } from './utils/formatters';

function AuthLoadingScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background text-on-surface-variant font-body text-body-sm">
      Loading workspace...
    </div>
  );
}

function ProtectedRoute({ children }) {
  const { isAuthenticated, authLoading } = useAuth();
  if (authLoading) return <AuthLoadingScreen />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return children;
}

function PublicOnlyRoute({ children }) {
  const { isAuthenticated, authLoading } = useAuth();
  if (authLoading) return <AuthLoadingScreen />;
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;
  return children;
}

function AppRoutes() {
  const [selectedMonth, setSelectedMonth] = useState(getCurrentYearMonth);
  const [refreshKey, setRefreshKey] = useState(0);
  const [entryModalOpen, setEntryModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState(null);

  function handleMutated() {
    setRefreshKey((k) => k + 1);
  }

  function openAddModal() {
    setEditingTx(null);
    setEntryModalOpen(true);
  }

  function openEditModal(tx) {
    setEditingTx(tx);
    setEntryModalOpen(true);
  }

  return (
    <>
      <Routes>
        <Route
          path="/login"
          element={
            <PublicOnlyRoute>
              <LoginPage initialMode="signin" />
            </PublicOnlyRoute>
          }
        />
        <Route
          path="/register"
          element={
            <PublicOnlyRoute>
              <LoginPage initialMode="signup" />
            </PublicOnlyRoute>
          }
        />
        <Route
          path="*"
          element={
            <ProtectedRoute>
              <Layout
                selectedMonth={selectedMonth}
                onMonthChange={setSelectedMonth}
                onOpenAddModal={openAddModal}
              >
                <Routes>
                  <Route path="/" element={<Navigate to="/dashboard" replace />} />
                  <Route
                    path="/dashboard"
                    element={
                      <OverviewPage
                        selectedMonth={selectedMonth}
                        refreshKey={refreshKey}
                        onEditTransaction={openEditModal}
                        onOpenAddModal={openAddModal}
                      />
                    }
                  />
                  <Route
                    path="/transactions"
                    element={
                      <TransactionsPage
                        selectedMonth={selectedMonth}
                        refreshKey={refreshKey}
                        onEditTransaction={openEditModal}
                        onOpenAddModal={openAddModal}
                        onMutated={handleMutated}
                      />
                    }
                  />
                  <Route
                    path="/budgets"
                    element={
                      <BudgetsPage
                        selectedMonth={selectedMonth}
                        refreshKey={refreshKey}
                        onMutated={handleMutated}
                      />
                    }
                  />
                  <Route
                    path="/analytics"
                    element={
                      <AnalyticsPage
                        selectedMonth={selectedMonth}
                        refreshKey={refreshKey}
                      />
                    }
                  />
                  <Route path="/profile" element={<ProfilePage />} />
                </Routes>
              </Layout>
            </ProtectedRoute>
          }
        />
      </Routes>

      <EntryModal
        isOpen={entryModalOpen}
        editingTx={editingTx}
        defaultMonth={selectedMonth}
        onClose={() => setEntryModalOpen(false)}
        onSuccess={handleMutated}
      />
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}
