import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,

  environment: process.env.NODE_ENV,

  sendDefaultPii: true,

  // 100% in dev, 10% in production
  tracesSampleRate: process.env.NODE_ENV === "development" ? 1.0 : 0.1,

  // Session Replay: 10% of all sessions, 100% of sessions with errors
  replaysSessionSampleRate: 0.1,
  replaysOnErrorSampleRate: 1.0,

  enableLogs: true,

  debug: process.env.NODE_ENV === "development",

  integrations: [
    Sentry.replayIntegration(),
    Sentry.browserProfilingIntegration(),
    Sentry.feedbackIntegration({ colorScheme: "system" }),
    Sentry.consoleLoggingIntegration({ levels: ["log", "warn", "error"] }),
  ],

  // Profile 100% of sessions
  profileSessionSampleRate: 1.0,

  // Filter out noisy non-actionable errors
  beforeSend(event) {
    const msg = event.exception?.values?.[0]?.value ?? "";
    const ignored = [
      "ResizeObserver loop", // Browser layout observer noise
      "Non-Error promise rejection captured", // Unhelpful generic errors
      "Network request failed", // Offline/flaky network (handled by UX)
      "Load failed", // Safari fetch failure
      "Cancelled", // Request cancellation
    ];

    if (ignored.some((pattern) => msg.includes(pattern))) {
      return null;
    }

    return event;
  },
});

// Hook into App Router navigation transitions
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
