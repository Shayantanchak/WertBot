import { useCallback, useEffect, useState } from 'react';
import { safeStorage } from '../storage';

export type ThemePreference = 'light' | 'dark' | 'system';
const KEY = 'wertbot.theme';

const media = () => globalThis.matchMedia?.('(prefers-color-scheme: dark)');

function apply(pref: ThemePreference): void {
  const dark = pref === 'dark' || (pref === 'system' && media()?.matches === true);
  document.documentElement.classList.toggle('dark', dark);
}

/** Call applyStoredTheme() before React renders (in main.tsx) to avoid a flash of the wrong theme. */
export function applyStoredTheme(): void {
  apply((safeStorage.get(KEY) as ThemePreference | null) ?? 'system');
}

export function useTheme() {
  const [preference, setPreference] = useState<ThemePreference>(
    () => (safeStorage.get(KEY) as ThemePreference | null) ?? 'system',
  );

  useEffect(() => {
    apply(preference);
    if (preference !== 'system') return;
    const mq = media();
    const onChange = () => apply('system');
    mq?.addEventListener('change', onChange);
    return () => mq?.removeEventListener('change', onChange);
  }, [preference]);

  const setTheme = useCallback((pref: ThemePreference) => {
    safeStorage.set(KEY, pref);
    setPreference(pref);
  }, []);

  return { preference, setTheme };
}
