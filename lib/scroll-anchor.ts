const NAVBAR_OFFSET_PX = 72; // Matches html { scroll-padding-top: 4.5rem }

let pendingHomeHashMemory: string | null = null;

export function extractHomeHash(href: string): string | null {
  if (href.startsWith("/#")) return href.slice(2) || null;
  if (href.startsWith("#")) return href.slice(1) || null;
  return null;
}

/**
 * Queues a homepage section hash before navigating to "/" from another route
 * (e.g. /notes -> /#contact) so Next.js 16 middleware-rewrite navigation does not
 * concatenate the fragment twice (/#contact#contact).
 */
export function setPendingHomeHash(hashId: string): void {
  pendingHomeHashMemory = hashId;
}

export function consumePendingHomeHash(): string | null {
  const next = pendingHomeHashMemory;
  pendingHomeHashMemory = null;
  return next;
}

/**
 * Collapses duplicate fragments like "#contact#contact" back to "#contact"
 * and returns the clean target ID if a correction was made.
 */
export function sanitizeDuplicateHash(): string | null {
  if (typeof window === "undefined") return null;
  const rawHash = window.location.hash;
  if (!rawHash) return null;
  const segments = rawHash.split("#").filter(Boolean);
  if (segments.length <= 1) return null;
  const cleanId = segments[0];
  window.history.replaceState(
    null,
    "",
    `${window.location.pathname}${window.location.search}#${cleanId}`
  );
  return cleanId;
}

function getScrollBehavior(): ScrollBehavior {
  if (typeof window === "undefined") return "auto";
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
}

function isScrollLocked(): boolean {
  if (typeof window === "undefined") return false;
  const htmlOverflow = window.getComputedStyle(document.documentElement).overflowY;
  const bodyOverflow = window.getComputedStyle(document.body).overflowY;
  return htmlOverflow === "hidden" || bodyOverflow === "hidden";
}

function performScroll(hashId: string): boolean {
  if (typeof window === "undefined") return false;

  const behavior = getScrollBehavior();
  const nextUrl = `${window.location.pathname}${window.location.search}#${hashId}`;
  window.history.replaceState(null, "", nextUrl);

  if (hashId === "top") {
    window.scrollTo({ top: 0, behavior });
    return true;
  }

  const target = document.getElementById(hashId);
  if (!target) return false;

  const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  const targetTop = Math.min(
    maxScroll,
    Math.max(0, Math.round(target.getBoundingClientRect().top + window.scrollY - NAVBAR_OFFSET_PX))
  );
  window.scrollTo({ top: targetTop, behavior });
  return true;
}

/**
 * Smoothly scrolls to a section hash (#top, #about, #projects, #careers, #contact, or article heading),
 * optionally waiting for modal/drawer scroll-lock cleanup or newly mounted DOM before scrolling.
 */
export function scrollToHashTarget(
  hashId: string,
  options: { waitForUnlock?: boolean; waitForTarget?: boolean } = {}
): boolean {
  if (typeof window === "undefined") return false;
  if (!options.waitForTarget && hashId !== "top" && !document.getElementById(hashId)) return false;

  if (!options.waitForUnlock && !options.waitForTarget) {
    return performScroll(hashId);
  }

  const deadline = window.performance.now() + 900;
  const attempt = (): void => {
    const readyForTarget = hashId === "top" || Boolean(document.getElementById(hashId));
    const readyForScroll = !options.waitForUnlock || !isScrollLocked();
    if ((readyForTarget && readyForScroll) || window.performance.now() >= deadline) {
      performScroll(hashId);
      return;
    }
    window.requestAnimationFrame(attempt);
  };
  window.requestAnimationFrame(attempt);
  return true;
}
