import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import './index.css';
import App from './App';
import { applyThemeToDocument } from './hooks/useTheme';

try {
  const savedTheme = localStorage.getItem('pingme-theme');
  if (savedTheme === 'dark' || savedTheme === 'light') {
    applyThemeToDocument(savedTheme);
  }
} catch {
  // ignore
}

if ('serviceWorker' in navigator) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  let refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || refreshing) return;
    refreshing = true;
    window.location.reload();
  });
}

registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
