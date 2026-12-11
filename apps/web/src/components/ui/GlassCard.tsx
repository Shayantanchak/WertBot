import type { ReactNode } from 'react';

interface GlassCardProps {
  id: string;
  title?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}

/** Standard glass panel. Use for every section on every page. */
export function GlassCard({ id, title, action, children, className = '' }: GlassCardProps) {
  return (
    <section aria-labelledby={title ? id : undefined} className={`glass-card rounded-3xl p-6 ${className}`}>
      {(title || action) && (
        <header className="relative z-10 mb-5 flex items-center justify-between gap-3">
          {title && (
            <h2 id={id} className="text-base font-semibold text-white">
              {title}
            </h2>
          )}
          {action}
        </header>
      )}
      <div className="relative z-10">{children}</div>
    </section>
  );
}

export function GlassEmpty({ message }: { message: string }) {
  return (
    <p className="rounded-2xl border border-dashed border-white/20 p-6 text-center text-sm text-white/60">
      {message}
    </p>
  );
}

export function GlassSkeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-3xl bg-white/10 ${className}`} />;
}
