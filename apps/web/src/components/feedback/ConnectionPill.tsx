import clsx from 'clsx';
import type { ConnectionStatus } from '../../lib/realtime/useSignalsSocket';
import { formatRelative } from '../../lib/format';

const STYLES: Record<ConnectionStatus, { label: string; dot: string; ring: string }> = {
  live: { label: 'Live', dot: 'bg-emerald-500', ring: 'ring-emerald-500/30' },
  connecting: { label: 'Connecting…', dot: 'bg-amber-400', ring: 'ring-amber-400/30' },
  reconnecting: { label: 'Reconnecting…', dot: 'bg-amber-400', ring: 'ring-amber-400/30' },
  offline: { label: 'Offline', dot: 'bg-slate-400', ring: 'ring-slate-400/30' },
};

/** Tells users whether what they see is current. Announced politely to screen readers. */
export function ConnectionPill({
  status,
  lastUpdated,
}: {
  status: ConnectionStatus;
  lastUpdated: Date | null;
}) {
  const s = STYLES[status];
  return (
    <span
      role="status"
      aria-live="polite"
      className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium dark:border-slate-800 dark:bg-slate-900"
    >
      <span
        className={clsx('size-2 rounded-full ring-4', s.dot, s.ring, status === 'live' && 'animate-pulse')}
      />
      {s.label}
      {lastUpdated && (
        <span className="text-slate-500 dark:text-slate-400">· updated {formatRelative(lastUpdated)}</span>
      )}
    </span>
  );
}
