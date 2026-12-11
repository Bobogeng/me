const NAVBAR_OFFSET_PX = 72; // Matches html { scroll-padding-top: 4.5rem }

export function extractHomeHash(href: string): string | null {
  if (href.startsWith("/#")) return href.slice(2) || null;
  if (href.startsWith("#")) return href.slice(1) || null;
  return null;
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
 * Smoothly scrolls to a homepage section hash (#top, #about, #projects, #careers, #contact),
 * optionally waiting for modal/drawer scroll-lock cleanup before initiating scroll so
 * overlays (such as Base UI fullscreen Sheet or CommandPalette) never swallow the jump.
 */
export function scrollToHashTarget(
  hashId: string,
  options: { waitForUnlock?: boolean } = {}
): boolean {
  if (typeof window === "undefined") return false;
  if (hashId !== "top" && !document.getElementById(hashId)) return false;

  if (!options.waitForUnlock) {
    return performScroll(hashId);
  }

  const deadline = window.performance.now() + 450;
  const attempt = (): void => {
    if (!isScrollLocked() || window.performance.now() >= deadline) {
      performScroll(hashId);
      return;
    }
    window.requestAnimationFrame(attempt);
  };
  window.requestAnimationFrame(attempt);
  return true;
}
