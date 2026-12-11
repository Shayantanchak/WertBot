import { useId } from 'react';
import { motion } from 'framer-motion';

export interface GlassTab<T extends string> {
  id: T;
  label: string;
}

interface GlassTabsProps<T extends string> {
  tabs: GlassTab<T>[];
  value: T;
  onChange: (id: T) => void;
  label?: string;
}

/** Floating glass tab strip with a sliding liquid highlight. */
export function GlassTabs<T extends string>({
  tabs,
  value,
  onChange,
  label = 'Sections',
}: GlassTabsProps<T>) {
  const group = useId();
  return (
    <div role="tablist" aria-label={label} className="glass-tabs inline-flex gap-1 rounded-full p-1">
      {tabs.map((t) => {
        const active = t.id === value;
        return (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(t.id)}
            className="glass-focus relative rounded-full px-4 py-1.5 text-sm font-medium text-white/70 transition-colors hover:text-white aria-selected:text-white"
          >
            {active && (
              <motion.span
                layoutId={`tab-pill-${group}`}
                className="glass-pill absolute inset-0 rounded-full"
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              />
            )}
            <span className="relative z-10">{t.label}</span>
          </button>
        );
      })}
    </div>
  );
}
