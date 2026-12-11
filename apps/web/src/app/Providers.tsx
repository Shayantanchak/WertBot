import type { ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { ErrorBoundary } from '../components/feedback/ErrorBoundary';
import { queryClient } from '../lib/query-client';

/**
 * App-wide providers. In src/main.tsx:
 *
 *   import './styles/app.css';
 *   import { applyStoredTheme } from './lib/theme/useTheme';
 *   import { Providers } from './app/Providers';
 *   import { enterDemoFromUrl } from './lib/demo/demo-mode';
 *   applyStoredTheme();
 *   enterDemoFromUrl();
 *   createRoot(document.getElementById('root')!).render(<Providers><App /></Providers>);
 */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <ErrorBoundary area="WertBot">
      <QueryClientProvider client={queryClient}>
        {children}
        <Toaster
          position="bottom-right"
          toastOptions={{
            className: '!rounded-xl !text-sm dark:!bg-slate-800 dark:!text-slate-100',
            duration: 4000,
          }}
        />
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
