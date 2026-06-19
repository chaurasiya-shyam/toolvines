'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { getLocalCurrencySymbol } from '@/lib/currency-detection';

interface CurrencyContextType {
  currencySymbol: string;
  currencyCode: string;
  setCurrency: (symbol: string, code: string) => void;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

function mapSymbolToCode(symbol: string): string {
  switch (symbol) {
    case '₹':
      return 'INR';
    case '$':
      return 'USD';
    case '£':
      return 'GBP';
    case '€':
      return 'EUR';
    case '¥':
      return 'JPY';
    case '₩':
      return 'KRW';
    default:
      return 'USD';
  }
}

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [currencySymbol, setCurrencySymbol] = useState('₹');
  const [currencyCode, setCurrencyCode] = useState('INR');

  useEffect(() => {
    // 1. Try reading cookie
    const match = document.cookie.match(/(?:^|; )tv_currency=([^;]*)/);
    if (match && match[1]) {
      try {
        const parsed = JSON.parse(decodeURIComponent(match[1]));
        if (parsed.symbol && parsed.code) {
          setTimeout(() => {
            setCurrencySymbol(parsed.symbol);
            setCurrencyCode(parsed.code);
          }, 0);
          return;
        }
      } catch {
        // fail silently and fallback
      }
    }

    // 2. Fallback to locale detection
    const detectedSymbol = getLocalCurrencySymbol();
    setTimeout(() => {
      setCurrencySymbol(detectedSymbol);
      setCurrencyCode(mapSymbolToCode(detectedSymbol));
    }, 0);
  }, []);

  const setCurrency = (symbol: string, code: string) => {
    setCurrencySymbol(symbol);
    setCurrencyCode(code);
    // Write cookie that expires in 365 days
    document.cookie = `tv_currency=${encodeURIComponent(
      JSON.stringify({ symbol, code })
    )}; path=/; max-age=31536000; SameSite=Lax`;
  };

  return (
    <CurrencyContext.Provider value={{ currencySymbol, currencyCode, setCurrency }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const context = useContext(CurrencyContext);
  if (!context) {
    throw new Error('useCurrency must be used within a CurrencyProvider');
  }
  return context;
}
