import { create } from 'zustand';
import { env } from '../env';
import { safeStorage } from '../storage';

const KEY = 'wertbot.demo';

interface DemoState {
  /** True while a signed-out visitor is exploring with sample data. */
  isDemo: boolean;
  enterDemo: () => void;
  exitDemo: () => void;
}

/**
 * Demo mode = the whole app, no sign-up. Pages read `isDemo` and swap their data source
 * for the fixtures in demo-data.ts. Signals come from the signals service's demo feed.
 * Nothing in demo mode is ever sent to the API.
 */
export const useDemoMode = create<DemoState>((set) => ({
  isDemo: env.enableDemo && safeStorage.get(KEY) === '1',
  enterDemo: () => {
    if (!env.enableDemo) return;
    safeStorage.set(KEY, '1');
    set({ isDemo: true });
  },
  exitDemo: () => {
    safeStorage.remove(KEY);
    set({ isDemo: false });
  },
}));

/** Supports shareable links like https://app.example.com/?demo=1 (call once in main.tsx). */
export function enterDemoFromUrl(): void {
  if (new URLSearchParams(window.location.search).get('demo') === '1') {
    useDemoMode.getState().enterDemo();
  }
}
