/**
 * ThemeProvider.tsx — proveïdor del tema clar/fosc (classe `.dark` a <html>).
 * Desa la preferència a localStorage i l'aplica a la resta de la interfície.
 * El hook `useTheme` viu a themeContext.ts.
 *
 * © ODONTO-SIM v1.0 · Josep Montañà Piqué · GPL-3.0
 */
import React, { useEffect, useState } from 'react';
import { ThemeContext, type Theme } from './themeContext';

const STORAGE_KEY = 'odontosim_theme';

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<Theme>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // localStorage pot no estar disponible (mode privat): es queda el tema clar
    }
    return 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // sense persistència si el navegador bloqueja localStorage
    }
  }, [theme]);

  const toggleTheme = () => setThemeState((prev) => (prev === 'light' ? 'dark' : 'light'));
  const setTheme = (next: Theme) => setThemeState(next);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};
