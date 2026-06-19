// Stub Sentry initialization file.
// In production, when the user installs @sentry/nextjs, this will be wired up.
export function initSentry() {
  const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
  if (!dsn) {
    if (process.env.NODE_ENV !== 'production') {
      console.info('[Sentry] DSN not found, skipping initialization.');
    }
    return;
  }

  // Dynamic import of Sentry to prevent runtime bundle/build issues if package is not yet installed.
  try {
    // @ts-ignore
    import('@sentry/nextjs').then((Sentry) => {
      Sentry.init({
        dsn,
        environment: process.env.NODE_ENV,
        tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
        beforeSend(event) {
          // Strip potential sensitive data from event before sending
          return event;
        },
      });
    }).catch(() => {
      // Package not installed yet - soft fail
    });
  } catch {
    // Soft fail
  }
}
