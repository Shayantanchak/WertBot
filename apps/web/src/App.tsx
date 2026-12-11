import { useMemo } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { FlaskConical } from 'lucide-react';
import { AppShell } from './components/layout/AppShell';
import { CommandPalette, type Command } from './components/command/CommandPalette';
import { ErrorBoundary } from './components/feedback/ErrorBoundary';
import { ThemeToggle } from './components/theme/ThemeToggle';
import { useDemoMode } from './lib/demo/demo-mode';
import { LoginPage } from './pages/Auth/LoginPage';
import { ChatPage } from './pages/Chat/ChatPage';
import { ConnectedDashboardPage } from './pages/Dashboard/DashboardPage';
import { SettingsPage } from './pages/Settings/SettingsPage';
import { TradingPage } from './pages/Trading/TradingPage';
import { ValuationPage } from './pages/Valuation/ValuationPage';
import { WalletPage } from './pages/Wallet/WalletPage';
import { useAuthStore } from './store/useAuthStore';

function TopBarActions() {
  const { isDemo, enterDemo, exitDemo } = useDemoMode();
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={isDemo ? exitDemo : enterDemo}
        className={`glass-card glass-focus inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ${
          isDemo ? 'border-amber-300/30 text-amber-200' : 'text-white/70 hover:text-white'
        }`}
      >
        <FlaskConical size={14} aria-hidden="true" />
        <span>{isDemo ? 'Demo' : 'Live'}</span>
      </button>
      <div className="rounded-xl bg-white/5 p-0.5">
        <ThemeToggle />
      </div>
    </div>
  );
}

export default function App() {
  const navigate = useNavigate();
  const isDemo = useDemoMode((s) => s.isDemo);
  const { enterDemo, exitDemo } = useDemoMode();
  const authToken = useAuthStore((s) => s.token);
  const storedToken =
    typeof window !== 'undefined'
      ? sessionStorage.getItem('wertbot_access_token') || localStorage.getItem('wertbot_access_token')
      : null;

  const allowed = Boolean(isDemo || authToken || storedToken);

  const commands: Command[] = useMemo(
    () => [
      { id: 'nav-dashboard', label: 'Go to Dashboard', group: 'Navigate', run: () => navigate('/dashboard') },
      { id: 'nav-wallet', label: 'Go to Wallet', group: 'Navigate', run: () => navigate('/wallet') },
      {
        id: 'nav-signals',
        label: 'Go to Signals & Terminal',
        group: 'Navigate',
        run: () => navigate('/trading'),
      },
      { id: 'nav-advisor', label: 'Go to AI Advisor', group: 'Navigate', run: () => navigate('/chat') },
      {
        id: 'nav-valuation',
        label: 'Go to Valuation Suite',
        group: 'Navigate',
        run: () => navigate('/valuation'),
      },
      { id: 'nav-settings', label: 'Go to Settings', group: 'Navigate', run: () => navigate('/settings') },
      {
        id: 'toggle-demo',
        label: isDemo ? 'Exit Demo Mode' : 'Enter Demo Mode',
        group: 'Actions',
        run: () => (isDemo ? exitDemo() : enterDemo()),
      },
    ],
    [navigate, isDemo, enterDemo, exitDemo],
  );

  const triggerCommandPalette = () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
  };

  if (!allowed) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <>
      <CommandPalette commands={commands} />
      <Routes>
        <Route path="/login" element={<Navigate to="/dashboard" replace />} />
        <Route element={<AppShell topBarActions={<TopBarActions />} onOpenSearch={triggerCommandPalette} />}>
          <Route
            path="/dashboard"
            element={
              <ErrorBoundary area="Dashboard">
                <ConnectedDashboardPage />
              </ErrorBoundary>
            }
          />
          <Route
            path="/wallet"
            element={
              <ErrorBoundary area="Wallet">
                <WalletPage />
              </ErrorBoundary>
            }
          />
          <Route
            path="/trading"
            element={
              <ErrorBoundary area="Signals">
                <TradingPage />
              </ErrorBoundary>
            }
          />
          <Route
            path="/chat"
            element={
              <ErrorBoundary area="Advisor">
                <ChatPage />
              </ErrorBoundary>
            }
          />
          <Route
            path="/valuation"
            element={
              <ErrorBoundary area="Valuation">
                <ValuationPage />
              </ErrorBoundary>
            }
          />
          <Route
            path="/settings"
            element={
              <ErrorBoundary area="Settings">
                <SettingsPage />
              </ErrorBoundary>
            }
          />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Routes>
    </>
  );
}
