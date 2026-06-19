import type { AnalyticsProvider, AnalyticsEvent } from './analytics';

declare global {
  interface Window {
    gtag?: (...args: any[]) => void;
  }
}

export class GA4Provider implements AnalyticsProvider {
  constructor(private measurementId: string) {}

  track(event: AnalyticsEvent): void {
    if (typeof window !== 'undefined' && window.gtag) {
      window.gtag('event', event.name, event.properties);
    }
  }

  page(path: string, title: string): void {
    if (typeof window !== 'undefined' && window.gtag && this.measurementId) {
      window.gtag('config', this.measurementId, {
        page_path: path,
        page_title: title,
      });
    }
  }
}

export class ClarityProvider implements AnalyticsProvider {
  track(event: AnalyticsEvent): void {
    if (typeof window !== 'undefined' && (window as any).clarity) {
      try {
        (window as any).clarity('event', event.name, event.properties);
      } catch (err) {
        console.error('Clarity track event failed:', err);
      }
    }
  }

  page(path: string, title: string): void {
    if (typeof window !== 'undefined' && (window as any).clarity) {
      try {
        (window as any).clarity('set', 'page_path', path);
      } catch (err) {
        console.error('Clarity page log failed:', err);
      }
    }
  }
}
