import { FlaskConical } from 'lucide-react';
import { useDemoMode } from '../../lib/demo/demo-mode';

/** Always visible in demo mode so nobody mistakes sample data for their own. */
export function DemoBanner({ onCreateAccount }: { onCreateAccount: () => void }) {
  const { isDemo, exitDemo } = useDemoMode();
  if (!isDemo) return null;
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 bg-amber-100 px-4 py-2 text-sm text-amber-900 dark:bg-amber-900/40 dark:text-amber-100">
      <span className="inline-flex items-center gap-2">
        <FlaskConical className="size-4" aria-hidden="true" />
        You’re exploring with sample data. Nothing is saved.
      </span>
      <span className="flex gap-2">
        <button
          type="button"
          onClick={onCreateAccount}
          className="rounded-md bg-amber-900 px-3 py-1 font-medium text-amber-50 hover:bg-amber-800 dark:bg-amber-200 dark:text-amber-950"
        >
          Create free account
        </button>
        <button type="button" onClick={exitDemo} className="rounded-md px-3 py-1 font-medium hover:underline">
          Exit demo
        </button>
      </span>
    </div>
  );
}
