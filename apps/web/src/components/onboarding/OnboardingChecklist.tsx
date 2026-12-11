import clsx from 'clsx';
import { Check } from 'lucide-react';

export interface OnboardingStep {
  id: string;
  title: string;
  description: string;
  done: boolean;
  action: { label: string; onClick: () => void };
}

/**
 * Three steps to a populated dashboard: import → pick cards → watchlist.
 * Show it on the dashboard until every step is done, then hide it.
 */
export function OnboardingChecklist({
  steps,
  onDismiss,
}: {
  steps: OnboardingStep[];
  onDismiss?: () => void;
}) {
  const done = steps.filter((s) => s.done).length;
  if (done === steps.length) return null;
  const next = steps.find((s) => !s.done);

  return (
    <section
      aria-labelledby="onboarding-title"
      className="rounded-2xl border border-brand-100 bg-gradient-to-br from-brand-50 to-white p-5 dark:border-brand-700/40 dark:from-brand-700/10 dark:to-slate-900"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="onboarding-title" className="font-semibold">
            Get set up in about 3 minutes
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {done} of {steps.length} done
          </p>
        </div>
        {onDismiss && (
          <button type="button" onClick={onDismiss} className="text-sm text-slate-500 hover:underline">
            Hide
          </button>
        )}
      </div>

      <div
        className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/70 dark:bg-slate-800"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={steps.length}
        aria-valuenow={done}
        aria-label="Setup progress"
      >
        <div
          className="h-full bg-brand-500 transition-all"
          style={{ width: `${(done / steps.length) * 100}%` }}
        />
      </div>

      <ol className="mt-4 space-y-3">
        {steps.map((step, i) => (
          <li key={step.id} className="flex items-start gap-3">
            <span
              className={clsx(
                'mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold',
                step.done
                  ? 'bg-brand-600 text-white'
                  : 'border border-slate-300 text-slate-500 dark:border-slate-700',
              )}
            >
              {step.done ? <Check className="size-3.5" aria-label="Done" /> : i + 1}
            </span>
            <div className="flex-1">
              <p className={clsx('text-sm font-medium', step.done && 'text-slate-500 line-through')}>
                {step.title}
              </p>
              {!step.done && <p className="text-sm text-slate-600 dark:text-slate-400">{step.description}</p>}
            </div>
            {step === next && (
              <button
                type="button"
                onClick={step.action.onClick}
                className="shrink-0 rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700"
              >
                {step.action.label}
              </button>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
