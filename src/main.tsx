import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  const host = window.location.hostname.toLowerCase();
  const isDevOrPreview =
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.includes('ais-dev-') ||
    host.includes('ais-pre-') ||
    host.endsWith('.run.app') ||
    host.endsWith('.usercontent.goog');

  window.addEventListener('load', () => {
    if (isDevOrPreview) {
      navigator.serviceWorker
        .getRegistrations()
        .then((regs) => Promise.all(regs.map((r) => r.unregister())))
        .catch(() => undefined);
      if ('caches' in window) {
        caches
          .keys()
          .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
          .catch(() => undefined);
      }
      return;
    }

    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (reloaded) return;
      reloaded = true;
      window.location.reload();
    });

    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((reg) => {
        reg.update().catch(() => undefined);
      })
      .catch(() => {
        // Ignore service worker registration errors in unsupported contexts
      });
  });
}
