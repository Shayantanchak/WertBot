import './styles/app.css';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { applyStoredTheme } from './lib/theme/useTheme';
import { enterDemoFromUrl } from './lib/demo/demo-mode';
import { Providers } from './app/Providers';
import App from './App';

applyStoredTheme();
enterDemoFromUrl();

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Providers>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </Providers>
  </React.StrictMode>,
);
