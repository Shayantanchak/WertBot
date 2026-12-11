import { FlaskConical, LogOut, ShieldCheck } from 'lucide-react';
import { ThemeToggle } from '../../components/theme/ThemeToggle';
import { GlassCard } from '../../components/ui/GlassCard';
import { useDemoMode } from '../../lib/demo/demo-mode';
import { useAuthStore } from '../../store/useAuthStore';

export function SettingsPage() {
  const { isDemo, enterDemo, exitDemo } = useDemoMode();
  const { user, logout } = useAuthStore();

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-white/60">Preferences, theme & session security</p>
        <p className="text-lg font-semibold">Manage your WertBot workspace.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <GlassCard id="appearance-card" title="Appearance">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-white">Theme preference</p>
              <p className="text-xs text-white/60">Switch between Light, Dark, or System styling.</p>
            </div>
            <div className="rounded-xl bg-slate-950/60 p-1">
              <ThemeToggle />
            </div>
          </div>
        </GlassCard>

        <GlassCard id="demo-card" title="Demo & Sandbox Mode">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="flex items-center gap-2 text-sm font-medium text-white">
                <FlaskConical size={15} className="text-amber-300" />
                {isDemo ? 'Demo mode active' : 'Live workspace mode'}
              </p>
              <p className="text-xs text-white/60">Sample data only — nothing is persisted to the API.</p>
            </div>
            <button
              type="button"
              onClick={isDemo ? exitDemo : enterDemo}
              className="glass-focus rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-semibold text-white hover:bg-white/20"
            >
              {isDemo ? 'Exit demo' : 'Enable demo'}
            </button>
          </div>
        </GlassCard>

        <GlassCard id="account-card" title="Session & Security" className="md:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-cyan-500">
                <ShieldCheck size={20} className="text-white" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">{user?.fullName ?? 'WertBot User'}</p>
                <p className="text-xs text-white/60">
                  {user?.email ?? 'demo@wertbot.io'} · RS256 session guard
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                logout();
                exitDemo();
                window.location.href = '/login';
              }}
              className="glass-focus inline-flex items-center gap-2 rounded-full border border-rose-300/30 bg-rose-500/20 px-4 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/30"
            >
              <LogOut size={14} />
              Sign out
            </button>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}

export default SettingsPage;
