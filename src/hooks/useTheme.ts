import { useEffect } from 'react';
import type { ThemeMode } from '@/types';

export function applyThemeToDocument(mode: 'light' | 'dark') {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('dark', mode === 'dark');
  document.body?.classList.toggle('dark', mode === 'dark');

  const metas = document.querySelectorAll('meta[name="theme-color"]');
  metas.forEach((meta) => {
    meta.setAttribute('content', mode === 'dark' ? '#171714' : '#FAF6ED');
  });

  try {
    localStorage.setItem('pingme-theme', mode);
  } catch {
    // ignore storage errors
  }
}

export function useThemeEffect(theme: ThemeMode) {
  useEffect(() => {
    applyThemeToDocument(theme === 'dark' ? 'dark' : 'light');
  }, [theme]);
}
