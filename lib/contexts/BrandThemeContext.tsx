'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';

export type BrandTheme = 'indigo' | 'emerald' | 'violet' | 'rose' | 'amber';

interface BrandThemeContextType {
  theme: BrandTheme;
  setTheme: (theme: BrandTheme) => void;
}

const BrandThemeContext = createContext<BrandThemeContextType | undefined>(undefined);

export function BrandThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<BrandTheme>('indigo');

  useEffect(() => {
    // 1. Read theme from cookie or localStorage
    if (typeof window !== 'undefined') {
      const match = document.cookie.match(/(?:^|; )tv_brand_theme=([^;]*)/);
      if (match && match[1]) {
        const savedTheme = match[1] as BrandTheme;
        if (['indigo', 'emerald', 'violet', 'rose', 'amber'].includes(savedTheme)) {
          setTimeout(() => {
            setThemeState(savedTheme);
            document.documentElement.setAttribute('data-brand-theme', savedTheme);
          }, 0);
          return;
        }
      }
      
      const localTheme = localStorage.getItem('tv_brand_theme') as BrandTheme;
      if (localTheme && ['indigo', 'emerald', 'violet', 'rose', 'amber'].includes(localTheme)) {
        setTimeout(() => {
          setThemeState(localTheme);
          document.documentElement.setAttribute('data-brand-theme', localTheme);
        }, 0);
      }
    }
  }, []);

  const setTheme = (newTheme: BrandTheme) => {
    setThemeState(newTheme);
    if (typeof window !== 'undefined') {
      document.documentElement.setAttribute('data-brand-theme', newTheme);
      // Save to localStorage
      localStorage.setItem('tv_brand_theme', newTheme);
      // Save to cookie (lasts 365 days)
      document.cookie = `tv_brand_theme=${newTheme}; path=/; max-age=31536000; SameSite=Lax`;
    }
  };

  return (
    <BrandThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </BrandThemeContext.Provider>
  );
}

export function useBrandTheme() {
  const context = useContext(BrandThemeContext);
  if (!context) {
    throw new Error('useBrandTheme must be used within a BrandThemeProvider');
  }
  return context;
}
