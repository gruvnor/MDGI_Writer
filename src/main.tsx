import React from 'react';
import { createRoot } from 'react-dom/client';
import { ThemeProvider } from '@openuidev/react-ui';
import '@openuidev/react-ui/styles/index.css';
import '../css/app.css';
import '../css/preview.css';
import '../css/print.css';
import App from './App';

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <React.StrictMode>
      <ThemeProvider>
        <App />
      </ThemeProvider>
    </React.StrictMode>
  );
}
