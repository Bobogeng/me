type SentryModule = typeof import("@sentry/nextjs");

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
let sentryModule: SentryModule | null = null;
let sentryBootPromise: Promise<SentryModule | null> | null = null;

function initSentryLazy(): Promise<SentryModule | null> {
  if (!dsn || typeof window === "undefined") return Promise.resolve(null);
  if (sentryBootPromise) return sentryBootPromise;

  sentryBootPromise = import("@sentry/nextjs")
    .then((Sentry) => {
      sentryModule = Sentry;
      Sentry.init({
        dsn,
        environment: process.env.NODE_ENV,

        // Lightweight performance tracing in production (no heavy rrweb Replay or 100% CPU profiler)
        tracesSampleRate: process.env.NODE_ENV === "development" ? 1.0 : 0.1,

        debug: false,

        // Filter out noisy non-actionable browser errors
        beforeSend(event) {
          const msg = event.exception?.values?.[0]?.value ?? "";
          const ignored = [
            "ResizeObserver loop",
            "Non-Error promise rejection captured",
            "Network request failed",
            "Load failed",
            "Cancelled",
          ];

          if (ignored.some((pattern) => msg.includes(pattern))) {
            return null;
          }

          return event;
        },
      });
      return Sentry;
    })
    .catch(() => null);

  return sentryBootPromise;
}

if (dsn && typeof window !== "undefined") {
  let triggered = false;

  const boot = (): void => {
    if (triggered) return;
    triggered = true;
    window.removeEventListener("pointerdown", onInteract);
    window.removeEventListener("keydown", onInteract);
    window.removeEventListener("error", onEarlyError);
    window.removeEventListener("unhandledrejection", onEarlyRejection);
    void initSentryLazy();
  };

  const onInteract = (): void => {
    if (typeof window.requestIdleCallback === "function") {
      window.requestIdleCallback(boot, { timeout: 1500 });
    } else {
      window.setTimeout(boot, 250);
    }
  };

  const onEarlyError = (ev: ErrorEvent): void => {
    const err = ev.error ?? new Error(ev.message || "Unhandled window error");
    boot();
    void initSentryLazy().then((Sentry) => Sentry?.captureException(err));
  };

  const onEarlyRejection = (ev: PromiseRejectionEvent): void => {
    boot();
    void initSentryLazy().then((Sentry) => Sentry?.captureException(ev.reason));
  };

  window.addEventListener("pointerdown", onInteract, { once: true, passive: true });
  window.addEventListener("keydown", onInteract, { once: true, passive: true });
  window.addEventListener("error", onEarlyError, { once: true });
  window.addEventListener("unhandledrejection", onEarlyRejection, { once: true });

  const scheduleDelayedBoot = (): void => {
    window.setTimeout(() => {
      if (typeof window.requestIdleCallback === "function") {
        window.requestIdleCallback(boot, { timeout: 2000 });
      } else {
        boot();
      }
    }, 4500);
  };

  if (document.readyState === "complete") {
    scheduleDelayedBoot();
  } else {
    window.addEventListener("load", scheduleDelayedBoot, { once: true });
  }
}

// Hook into App Router navigation transitions once Sentry has warmed in
export function onRouterTransitionStart(
  href: string,
  navigationType: string
): ReturnType<SentryModule["captureRouterTransitionStart"]> | void {
  return sentryModule?.captureRouterTransitionStart(href, navigationType);
}
