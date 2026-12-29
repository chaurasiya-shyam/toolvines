'use client';

import { createContext, useContext } from 'react';

/**
 * Starting values a landing page asks for, as a query string.
 * Example: /10-lpa-in-hand-salary-calculator opens the salary tool with "ctc=1000000".
 */
const ToolPresetContext = createContext('');

export const ToolPresetProvider = ToolPresetContext.Provider;

export function useToolPreset(): string {
  return useContext(ToolPresetContext);
}

/** The landing page's starting values, with anything in the visitor's own link taking priority. */
export function readToolQuery(preset: string): URLSearchParams {
  const query = new URLSearchParams(preset);
  if (typeof window !== 'undefined') {
    new URLSearchParams(window.location.search).forEach((value, key) => query.set(key, value));
  }
  return query;
}
