export type Locale = 'en' | 'hi';

export interface TranslationDictionary {
  [key: string]: string | TranslationDictionary;
}

export interface Translations {
  en: TranslationDictionary;
  hi?: TranslationDictionary;
}

// Simple translation helper stub for i18n scaffolding
export function t(key: string, locale: Locale = 'en'): string {
  // Scaffolding: returns the key itself.
  // In the future, this reads from localized JSON files under lib/i18n/locales/
  return key;
}
