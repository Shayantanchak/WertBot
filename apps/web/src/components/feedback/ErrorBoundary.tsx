import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  /** Short name of the area ("Signals", "Ledger") so one broken widget doesn't blank the page. */
  area?: string;
  onError?: (error: Error, info: ErrorInfo) => void;
}

interface State {
  error: Error | null;
}

/**
 * Wrap each page AND each independent widget. A chart crashing should show a small card,
 * not a white screen.
 */
export class ErrorBoundary extends Component<Props, State> {
  override state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    this.props.onError?.(error, info);
    if (import.meta.env.DEV) console.error(error, info.componentStack);
  }

  private reset = () => this.setState({ error: null });

  override render() {
    if (!this.state.error) return this.props.children;
    return (
      <div
        role="alert"
        className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm dark:border-red-900/60 dark:bg-red-950/40"
      >
        <p className="font-semibold text-red-800 dark:text-red-200">
          {this.props.area ? `${this.props.area} couldn't load.` : 'This section couldn’t load.'}
        </p>
        <p className="mt-1 text-red-700 dark:text-red-300">The rest of the app still works.</p>
        <button
          type="button"
          onClick={this.reset}
          className="mt-3 rounded-md border border-red-300 px-3 py-1.5 font-medium text-red-800 hover:bg-red-100 dark:border-red-800 dark:text-red-200 dark:hover:bg-red-900/40"
        >
          Try again
        </button>
      </div>
    );
  }
}
