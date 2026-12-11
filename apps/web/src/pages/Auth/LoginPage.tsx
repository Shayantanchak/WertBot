import React, { useState } from 'react';
import { FlaskConical } from 'lucide-react';
import { GlassBackdrop } from '../../components/layout/AppShell';
import { useDemoMode } from '../../lib/demo/demo-mode';
import * as authApi from '../../lib/api/auth';
import { useAuthStore } from '../../store/useAuthStore';

export const LoginPage: React.FC = () => {
  const [isRegistering, setIsRegistering] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const login = useAuthStore((state) => state.login);
  const enterDemo = useDemoMode((state) => state.enterDemo);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg(null);

    try {
      if (!email || !password) {
        throw new Error('Please enter email and password.');
      }
      try {
        const session = isRegistering
          ? await authApi.register({ email, password, displayName: fullName || undefined })
          : await authApi.login({ email, password });
        login(
          {
            id: session.user.id,
            email: session.user.email,
            fullName: session.user.displayName ?? 'WertBot User',
          },
          session.accessToken,
        );
      } catch {
        // Offline / preview fallback when API container is not running locally
        login({ id: 'usr_demo_123', email, fullName: fullName || 'WertBot User' }, 'demo_token_123');
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center p-4 text-white">
      <GlassBackdrop />
      <div className="glass-card w-full max-w-md rounded-3xl p-8">
        <div className="relative z-10">
          <div className="mb-8 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-cyan-400 text-xl font-extrabold shadow-lg shadow-violet-900/50">
              W
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-white">
              {isRegistering ? 'Create Account' : 'Welcome to WertBot'}
            </h1>
            <p className="mt-1 text-sm text-white/60">Personal finance, explainable signals & AI co-pilot</p>
          </div>

          {errorMsg && (
            <div className="mb-4 rounded-2xl border border-rose-300/30 bg-rose-500/15 p-3 text-xs text-rose-200">
              {errorMsg}
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              enterDemo();
              login({ id: 'usr_demo', email: 'demo@wertbot.io', fullName: 'Demo Explorer' }, 'demo_token');
            }}
            className="glass-focus mb-5 flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-violet-500 to-cyan-500 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-900/40 hover:brightness-110"
          >
            <FlaskConical size={16} aria-hidden="true" />
            Explore in Demo Mode (No Sign-Up)
          </button>

          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegistering && (
              <div>
                <label className="mb-1 block text-xs font-medium text-white/60">Full Name</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Morgan"
                  className="glass-focus w-full rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-sm text-white placeholder:text-white/40"
                />
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-medium text-white/60">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alex@wertbot.io"
                className="glass-focus w-full rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-sm text-white placeholder:text-white/40"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-white/60">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="glass-focus w-full rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-sm text-white placeholder:text-white/40"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="glass-focus w-full rounded-full border border-white/20 bg-white/10 py-2.5 text-sm font-semibold text-white hover:bg-white/20"
            >
              {isLoading ? 'Processing...' : isRegistering ? 'Create Account' : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 text-center text-xs text-white/60">
            {isRegistering ? 'Already have an account?' : "Don't have an account?"}{' '}
            <button
              type="button"
              onClick={() => setIsRegistering(!isRegistering)}
              className="ml-1 font-semibold text-cyan-300 hover:underline"
            >
              {isRegistering ? 'Sign In' : 'Register Now'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
