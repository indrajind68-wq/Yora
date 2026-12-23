import React, { createContext, useContext, useEffect } from 'react';

const ThemeContext = createContext();

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
};

export const ThemeProvider = ({ children }) => {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('light');
    root.classList.add('dark');
    try { localStorage.setItem('mcpe-theme', 'dark'); } catch {}
  }, []);

  const toggleTheme = () => {}; // Forced dark mode per user request
  const isDark = true;

  return (
    <ThemeContext.Provider value={{ theme: 'dark', toggleTheme, isDark }}>
      {children}
    </ThemeContext.Provider>
  );
};

export default ThemeContext;












