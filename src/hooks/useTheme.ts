import { useEffect } from 'react';
import type { ThemeMode } from '@/types';

export function useThemeEffect(theme: ThemeMode) {
  useEffect(() => {
    const root = document.documentElement;
    const apply = (mode: 'light' | 'dark') => {
      root.classList.toggle('dark', mode === 'dark');
      const meta = document.querySelector('meta[name="theme-color"]:not([media])');
      if (meta) {
        meta.setAttribute('content', mode === 'dark' ? '#09090b' : '#ffffff');
      }
    };

    if (theme === 'system') {
      const mql = window.matchMedia('(prefers-color-scheme: dark)');
      apply(mql.matches ? 'dark' : 'light');
      const handler = (e: MediaQueryListEvent) => apply(e.matches ? 'dark' : 'light');
      mql.addEventListener('change', handler);
      return () => mql.removeEventListener('change', handler);
    } else {
      apply(theme);
    }
  }, [theme]);
}
