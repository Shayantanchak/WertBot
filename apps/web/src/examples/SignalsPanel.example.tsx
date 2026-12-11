/**
 * EXAMPLE — how the building blocks fit together on a real page.
 * Copy into your Signals page, then delete this folder.
 */
import { Radio } from 'lucide-react';
import { ConnectionPill } from '../components/feedback/ConnectionPill';
import { EmptyState } from '../components/feedback/EmptyState';
import { ErrorBoundary } from '../components/feedback/ErrorBoundary';
import { SkeletonCard } from '../components/feedback/Skeleton';
import { Disclaimer } from '../components/legal/Disclaimer';
import { SignalCard } from '../components/signals/SignalCard';
import { DEMO_WATCHLIST } from '../lib/demo/demo-data';
import { useSignalsSocket } from '../lib/realtime/useSignalsSocket';

export function SignalsPanelExample({ watchlist = DEMO_WATCHLIST }: { watchlist?: string[] }) {
  const { status, signals, lastUpdated, error } = useSignalsSocket(watchlist);

  return (
    <section aria-labelledby="signals-title" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="signals-title" className="text-lg font-semibold">
          Signals
        </h2>
        <ConnectionPill status={status} lastUpdated={lastUpdated} />
      </div>

      {error && <p className="text-sm text-amber-700 dark:text-amber-300">{error}</p>}

      <ErrorBoundary area="Signals">
        {status === 'connecting' && signals.length === 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : signals.length === 0 ? (
          <EmptyState
            icon={Radio}
            title="Waiting for the next signal"
            description="Signals appear here as soon as a symbol on your watchlist triggers. Most fire at the close of a bar."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {signals.map((s) => (
              <SignalCard key={s.id} signal={s} />
            ))}
          </div>
        )}
      </ErrorBoundary>

      <Disclaimer />
    </section>
  );
}
