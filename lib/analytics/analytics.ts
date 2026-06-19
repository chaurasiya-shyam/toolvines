export interface AnalyticsEvent {
  name: string;
  properties?: Record<string, string | number | boolean>;
}

export interface AnalyticsProvider {
  track(event: AnalyticsEvent): void;
  page(path: string, title: string): void;
  identify?(userId: string, traits?: Record<string, unknown>): void;
}

class AnalyticsManager {
  private providers: AnalyticsProvider[] = [];

  registerProvider(provider: AnalyticsProvider) {
    this.providers.push(provider);
  }

  track(name: string, properties?: Record<string, string | number | boolean>) {
    const event: AnalyticsEvent = { name, properties };
    this.providers.forEach((provider) => {
      try {
        provider.track(event);
      } catch (err) {
        console.error('Analytics provider track failed:', err);
      }
    });

    // Support existing dataLayer system
    if (typeof window !== 'undefined') {
      const runtimeWindow = window as Window & { dataLayer?: unknown[] };
      runtimeWindow.dataLayer = runtimeWindow.dataLayer || [];
      runtimeWindow.dataLayer.push({ event: name, ...properties });
    }

    if (process.env.NODE_ENV !== 'production') {
      console.info(`[analytics] ${name}`, properties);
    }
  }

  page(path: string, title: string) {
    this.providers.forEach((provider) => {
      try {
        provider.page(path, title);
      } catch (err) {
        console.error('Analytics provider page failed:', err);
      }
    });
  }

  identify(userId: string, traits?: Record<string, unknown>) {
    this.providers.forEach((provider) => {
      try {
        if (provider.identify) {
          provider.identify(userId, traits);
        }
      } catch (err) {
        console.error('Analytics provider identify failed:', err);
      }
    });
  }
}

export const analytics = new AnalyticsManager();

// Automatically initialize default providers on client side
if (typeof window !== 'undefined') {
  const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  if (gaId) {
    import('./providers').then(({ GA4Provider }) => {
      analytics.registerProvider(new GA4Provider(gaId));
    });
  }
  const clarityId = process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID;
  if (clarityId) {
    import('./providers').then(({ ClarityProvider }) => {
      analytics.registerProvider(new ClarityProvider());
    });
  }
}

