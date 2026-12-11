import { motion, useReducedMotion } from 'framer-motion';
import { ArrowDownRight, ArrowUpRight, type LucideIcon } from 'lucide-react';

export interface StatsCardProps {
  title: string;
  /** Already formatted for display, e.g. "₹12,40,000". */
  value: string;
  /** Percentage change vs. previous period. 2.5 means +2.5%. */
  change?: number;
  icon: LucideIcon;
  /** Tailwind gradient classes for the icon chip, e.g. "from-violet-500 to-fuchsia-500". */
  gradient?: string;
  hint?: string;
}

export function StatsCard({
  title,
  value,
  change,
  icon: Icon,
  gradient = 'from-violet-500 to-cyan-500',
  hint,
}: StatsCardProps) {
  const reduce = useReducedMotion();
  const positive = (change ?? 0) >= 0;
  const Trend = positive ? ArrowUpRight : ArrowDownRight;

  return (
    <motion.div
      whileHover={reduce ? undefined : { y: -5 }}
      transition={{ type: 'spring', stiffness: 300, damping: 22 }}
      className="glass-card rounded-3xl p-6"
    >
      <div className="relative z-10 flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm text-white/60">{title}</p>
          <h2 className="mt-1 truncate text-2xl font-bold tabular-nums text-white">{value}</h2>
          {change !== undefined && (
            <p
              className={`mt-2 flex items-center gap-1 text-sm ${
                positive ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              <Trend size={16} aria-hidden="true" />
              <span>
                {positive ? '+' : ''}
                {change.toFixed(2)}%
              </span>
              {hint && <span className="ml-1 text-white/50">{hint}</span>}
            </p>
          )}
        </div>
        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${gradient} shadow-lg shadow-black/30`}
        >
          <Icon size={22} className="text-white" aria-hidden="true" />
        </div>
      </div>
    </motion.div>
  );
}
