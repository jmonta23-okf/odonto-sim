/**
 * themeContext.ts — context de tema (clar/fosc) de l'aplicació.
 * El proveïdor viu a ThemeProvider.tsx; aquí només hi ha el context i el hook
 * (així ThemeProvider.tsx només exporta components i es manté net).
 *
 * © ODONTO-SIM v1.0 · Josep Montañà Piqué · GPL-3.0
 */
import { createContext, useContext } from 'react';

export type Theme = 'light' | 'dark';

export interface ThemeContextValue {
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
}

export const ThemeContext = createContext<ThemeContextValue | null>(null);

export const useTheme = (): ThemeContextValue => {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
};
