import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { registerSW } from 'virtual:pwa-register';
import App from './App.jsx';
import AuthProvider from './context/AuthProvider.jsx';
import OfflineProvider from './context/OfflineProvider.jsx';
import ToastProvider from './context/ToastProvider.jsx';
import './index.css';

// Service worker: menyimpan file tampilan di cache agar aplikasi tetap terbuka saat offline.
// Request API dan foto struk tidak pernah di-cache (lihat vite.config.js).
registerSW({ immediate: true });

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <OfflineProvider>
            <App />
          </OfflineProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  </StrictMode>,
);
