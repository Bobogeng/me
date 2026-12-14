export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
  prompt: () => Promise<void>;
}

export interface PwaInstallSnapshot {
  canPrompt: boolean;
  isStandalone: boolean;
  isIosSafari: boolean;
  installed: boolean;
  updateReady: boolean;
}

const listeners = new Set<() => void>();
let deferredPrompt: BeforeInstallPromptEvent | null = null;
let waitingWorker: ServiceWorker | null = null;
let installedFlag = false;

function notify(): void {
  for (const listener of listeners) {
    listener();
  }
}

export function isRunningStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia?.("(display-mode: standalone)")?.matches === true || nav.standalone === true
  );
}

export function isIosSafariBrowser(): boolean {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent || "";
  const isIos = /iPad|iPhone|iPod/i.test(ua);
  const isWebKit = /WebKit/i.test(ua);
  const isOtherBrowser = /CriOS|FxiOS|OPiOS|EdgiOS/i.test(ua);
  return isIos && isWebKit && !isOtherBrowser;
}

export function setDeferredInstallPrompt(event: BeforeInstallPromptEvent | null): void {
  deferredPrompt = event;
  notify();
}

export function setWaitingServiceWorker(worker: ServiceWorker | null): void {
  waitingWorker = worker;
  notify();
}

export function applyServiceWorkerUpdate(): void {
  if (!waitingWorker) {
    window.location.reload();
    return;
  }
  const target = waitingWorker;
  waitingWorker = null;
  notify();
  target.postMessage({ type: "SKIP_WAITING" });
}

export function markPwaInstalled(): void {
  deferredPrompt = null;
  installedFlag = true;
  notify();
}

export function getPwaInstallSnapshot(): PwaInstallSnapshot {
  const standalone = isRunningStandalone();
  return {
    canPrompt: Boolean(deferredPrompt) && !standalone && !installedFlag,
    isStandalone: standalone,
    isIosSafari: isIosSafariBrowser() && !standalone && !installedFlag,
    installed: installedFlag || standalone,
    updateReady: Boolean(waitingWorker),
  };
}

export function subscribePwaInstall(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export async function triggerPwaInstallPrompt(): Promise<"accepted" | "dismissed" | "unavailable"> {
  if (!deferredPrompt) return "unavailable";
  const promptEvent = deferredPrompt;
  deferredPrompt = null;
  notify();
  try {
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    if (choice.outcome === "accepted") {
      installedFlag = true;
      notify();
    }
    return choice.outcome;
  } catch {
    return "dismissed";
  }
}
