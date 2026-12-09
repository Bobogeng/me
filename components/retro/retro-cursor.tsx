"use client";

import { useEffect, useRef } from "react";

type CursorMode =
  | "crosshair"
  | "pointer"
  | "text"
  | "dragging-text"
  | "grab"
  | "grabbing"
  | "disabled"
  | "autoscroll-idle"
  | "autoscroll-up"
  | "autoscroll-down";

const ACTION_SELECTOR =
  'a, button, [role="tab"], [role="button"], [role="menuitem"], [role="option"], summary, label[for]';
const INTERACTIVE_SELECTOR = `${ACTION_SELECTOR}, [data-retro-card="true"]`;
const NATIVE_FORM_SELECTOR =
  'input:not([type="button"]):not([type="submit"]):not([type="checkbox"]):not([type="radio"]), textarea, select, [contenteditable="true"]';
const GRAB_SELECTOR = '[draggable="true"], [data-retro-grab="true"]';
const SELECTABLE_TEXT_SELECTOR = "p, li, dd, dt, blockquote, pre, code, h1, h2, h3, h4, figcaption";
const DISABLED_SELECTOR = ':disabled, [aria-disabled="true"]';

const DRAG_THRESHOLD_PX = 6;
const AUTOSCROLL_DEADZONE_PX = 10;
const AUTOSCROLL_HOLD_THRESHOLD_PX = 12;
const AUTOSCROLL_EDGE_ZONE_PX = 28;
const AUTOSCROLL_FAST_SPEED_PX = 36;

function findScrollContainer(startEl: Element | null): HTMLElement | Window {
  let node = startEl instanceof HTMLElement ? startEl : null;
  while (node && node !== document.body && node !== document.documentElement) {
    const style = window.getComputedStyle(node);
    const canScrollY =
      (style.overflowY === "auto" || style.overflowY === "scroll") &&
      node.scrollHeight > node.clientHeight + 2;
    const canScrollX =
      (style.overflowX === "auto" || style.overflowX === "scroll") &&
      node.scrollWidth > node.clientWidth + 2;
    if (canScrollY || canScrollX) return node;
    node = node.parentElement;
  }
  return window;
}

/**
 * Progressive non-linear velocity curve matching native Windows/Chromium
 * autoscroll: gentle precision near the anchor, smooth quadratic ramp across
 * the screen, and an edge-push overdrive multiplier in the final 28px bezel.
 */
function computeScrollSpeed(deltaPx: number, pointerCoord: number, viewportSize: number): number {
  const abs = Math.abs(deltaPx);
  if (abs <= AUTOSCROLL_DEADZONE_PX) return 0;

  const dir = Math.sign(deltaPx);
  const effective = abs - AUTOSCROLL_DEADZONE_PX;
  const baseSpeed = effective * 0.06 + Math.pow(effective, 2.05) * 0.00056;

  const clampedCoord = Math.min(viewportSize, Math.max(0, pointerCoord));
  const distToEdge = dir > 0 ? viewportSize - clampedCoord : clampedCoord;
  const edgePressure =
    distToEdge < AUTOSCROLL_EDGE_ZONE_PX
      ? (AUTOSCROLL_EDGE_ZONE_PX - distToEdge) / AUTOSCROLL_EDGE_ZONE_PX
      : 0;
  const edgeMultiplier = 1 + edgePressure * 1.15;
  const edgeFloor = edgePressure * 34;

  const speed = Math.min(320, baseSpeed * edgeMultiplier + edgeFloor);
  return dir * speed;
}

/**
 * Custom Oscilloscope Reticle Cursor (Board 01 Option A — Full UX Edition):
 * - Fine-pointer desktop only (never activates on touch devices)
 * - 60fps direct DOM transforms (zero React re-renders on pointermove)
 * - Modes: crosshair, pointer (+ 4 #FF6600 corner snap brackets), precision
 *   retro I-beam on selectable text, active text-selection drag, 4-way grab &
 *   locked amber dragging reticle, disabled lock, and Custom Retro CRT
 *   Middle-Click Autoscroll (replacing Chrome/Edge's native grey autoscroll UI)
 * - Preserves middle-click open-in-new-tab on links (`a[href]`)
 * - Resyncs hover/snap state cleanly while scrolling with the mouse wheel
 */
export function RetroCursor(): React.JSX.Element {
  const reticleRef = useRef<HTMLDivElement | null>(null);
  const snapRef = useRef<HTMLDivElement | null>(null);
  const anchorRef = useRef<HTMLDivElement | null>(null);
  const ripplesRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    if (!finePointer.matches) return;

    const reticle = reticleRef.current;
    const snap = snapRef.current;
    const anchor = anchorRef.current;
    const ripplesHost = ripplesRef.current;
    if (!reticle || !snap || !anchor || !ripplesHost) return;

    document.documentElement.setAttribute("data-retro-cursor", "active");

    let mouseX = -100;
    let mouseY = -100;
    let visible = false;
    let isPressed = false;
    let isDragging = false;
    let isNativeDrag = false;
    let dragKind: "text" | "element" = "element";
    let downX = 0;
    let downY = 0;
    let downOnInteractive = false;
    let downOnText = false;
    let mode: CursorMode = "crosshair";
    let snappedEl: HTMLElement | null = null;
    let rafId: number | null = null;

    /* Custom Retro Middle-Click Autoscroll state */
    let autoscrollActive = false;
    let autoscrollHeld = false;
    let autoscrollMovedPastHold = false;
    let autoscrollFast = false;
    let autoscrollPointerId: number | null = null;
    let anchorX = 0;
    let anchorY = 0;
    let scrollTarget: HTMLElement | Window = window;
    let autoscrollRafId: number | null = null;
    let autoscrollLastTs = 0;

    const isOverViewportScrollbar = (clientX: number, clientY: number): boolean => {
      const docEl = document.documentElement;
      return (
        clientX >= docEl.clientWidth || clientY >= docEl.clientHeight || clientX < 0 || clientY < 0
      );
    };

    const isSelectableTextElement = (el: Element | null): boolean => {
      if (!el) return false;
      const textHost = el.closest<HTMLElement>(SELECTABLE_TEXT_SELECTOR);
      if (!textHost) return false;
      const style = window.getComputedStyle(textHost);
      return style.userSelect !== "none";
    };

    const spawnRipple = (x: number, y: number, accent: boolean): void => {
      const ripple = document.createElement("span");
      ripple.className = accent
        ? "retro-click-ripple retro-click-ripple-accent"
        : "retro-click-ripple";
      ripple.style.left = `${x}px`;
      ripple.style.top = `${y}px`;
      ripplesHost.appendChild(ripple);
      window.setTimeout(() => ripple.remove(), 420);
    };

    const syncSnapRect = (): void => {
      if (!snappedEl || isDragging || isNativeDrag || autoscrollActive || mode !== "pointer") {
        snap.style.opacity = "0";
        return;
      }
      const rect = snappedEl.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) {
        snap.style.opacity = "0";
        return;
      }
      const pad = isPressed ? 2 : 4;
      snap.style.opacity = "1";
      snap.style.transform = `translate3d(${rect.left - pad}px, ${rect.top - pad}px, 0)`;
      snap.style.width = `${rect.width + pad * 2}px`;
      snap.style.height = `${rect.height + pad * 2}px`;
    };

    const render = (): void => {
      rafId = null;

      if (autoscrollActive) {
        anchor.style.opacity = "1";
        anchor.style.transform = `translate3d(${anchorX}px, ${anchorY}px, 0) translate(-50%, -50%)`;
        anchor.dataset.autoscrollDir =
          mode === "autoscroll-up" ? "up" : mode === "autoscroll-down" ? "down" : "idle";
      } else {
        anchor.style.opacity = "0";
      }

      if (!visible) {
        reticle.style.opacity = "0";
        snap.style.opacity = "0";
        return;
      }

      if (reticle.dataset.cursorMode !== mode) {
        reticle.dataset.cursorMode = mode;
      }
      const fastFlag = autoscrollActive && autoscrollFast ? "true" : "false";
      if (reticle.dataset.autoscrollFast !== fastFlag) {
        reticle.dataset.autoscrollFast = fastFlag;
      }

      const scale = autoscrollActive
        ? 1
        : mode === "grabbing"
          ? 0.92
          : mode === "dragging-text"
            ? 1
            : isPressed
              ? 0.78
              : mode === "pointer"
                ? 0.88
                : 1;

      reticle.style.opacity = "1";
      reticle.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) translate(-50%, -50%) scale(${scale})`;

      syncSnapRect();
    };

    const schedule = (): void => {
      if (rafId === null) {
        rafId = requestAnimationFrame(render);
      }
    };

    const updateAutoscrollMode = (): void => {
      const dy = mouseY - anchorY;
      if (dy < -AUTOSCROLL_DEADZONE_PX) {
        mode = "autoscroll-up";
      } else if (dy > AUTOSCROLL_DEADZONE_PX) {
        mode = "autoscroll-down";
      } else {
        mode = "autoscroll-idle";
      }
      const speed = Math.abs(computeScrollSpeed(dy, mouseY, window.innerHeight));
      autoscrollFast = speed >= AUTOSCROLL_FAST_SPEED_PX;
    };

    const releaseAutoscrollCapture = (): void => {
      if (autoscrollPointerId !== null) {
        try {
          if (document.documentElement.hasPointerCapture?.(autoscrollPointerId)) {
            document.documentElement.releasePointerCapture(autoscrollPointerId);
          }
        } catch {
          /* ignore if capture already released by browser */
        }
        autoscrollPointerId = null;
      }
    };

    const stopAutoscroll = (resyncUnderPointer = true): void => {
      if (!autoscrollActive) return;
      autoscrollActive = false;
      autoscrollHeld = false;
      autoscrollMovedPastHold = false;
      autoscrollFast = false;
      releaseAutoscrollCapture();
      if (autoscrollRafId !== null) {
        cancelAnimationFrame(autoscrollRafId);
        autoscrollRafId = null;
      }
      if (resyncUnderPointer && visible && !isOverViewportScrollbar(mouseX, mouseY)) {
        const under = document.elementFromPoint(mouseX, mouseY);
        resolveHoverState(under);
      } else {
        mode = "crosshair";
        snappedEl = null;
      }
      schedule();
    };

    const autoscrollTick = (now: number): void => {
      if (!autoscrollActive) {
        autoscrollRafId = null;
        return;
      }
      const dt = Math.min(48, Math.max(4, now - autoscrollLastTs));
      autoscrollLastTs = now;
      const frameScale = dt / 16.6667;

      const vy = computeScrollSpeed(mouseY - anchorY, mouseY, window.innerHeight) * frameScale;
      const vx =
        scrollTarget !== window
          ? computeScrollSpeed(mouseX - anchorX, mouseX, window.innerWidth) * frameScale
          : 0;

      if (vy !== 0 || vx !== 0) {
        /* behavior: "instant" bypasses CSS scroll-behavior: smooth so 60fps scrolling has zero lag */
        scrollTarget.scrollBy({ left: vx, top: vy, behavior: "instant" });
      }

      autoscrollRafId = requestAnimationFrame(autoscrollTick);
    };

    const startAutoscroll = (x: number, y: number, rawTarget: Element | null): void => {
      autoscrollActive = true;
      autoscrollHeld = true;
      autoscrollMovedPastHold = false;
      anchorX = x;
      anchorY = y;
      mouseX = x;
      mouseY = y;
      visible = true;
      snappedEl = null;
      isPressed = false;
      isDragging = false;
      scrollTarget = findScrollContainer(rawTarget);
      mode = "autoscroll-idle";

      autoscrollLastTs = performance.now();
      if (autoscrollRafId !== null) cancelAnimationFrame(autoscrollRafId);
      autoscrollRafId = requestAnimationFrame(autoscrollTick);
      schedule();
    };

    function resolveHoverState(rawTarget: Element | null): void {
      if (autoscrollActive) {
        updateAutoscrollMode();
        snappedEl = null;
        return;
      }

      if (isNativeDrag) {
        mode = "grabbing";
        snappedEl = null;
        return;
      }

      if (isDragging) {
        const hasSelection = Boolean(window.getSelection()?.toString().length);
        mode = dragKind === "text" || hasSelection ? "dragging-text" : "grabbing";
        snappedEl = null;
        return;
      }

      if (rawTarget?.closest(DISABLED_SELECTOR)) {
        mode = "disabled";
        snappedEl = null;
        return;
      }

      const grabEl = rawTarget?.closest<HTMLElement>(GRAB_SELECTOR) ?? null;
      if (grabEl) {
        mode = isPressed ? "grabbing" : "grab";
        snappedEl = null;
        return;
      }

      const interactive = rawTarget?.closest<HTMLElement>(INTERACTIVE_SELECTOR) ?? null;
      if (interactive) {
        mode = "pointer";
        snappedEl = interactive;
        return;
      }

      if (isSelectableTextElement(rawTarget)) {
        mode = "text";
        snappedEl = null;
        return;
      }

      mode = "crosshair";
      snappedEl = null;
    }

    /* Intercept middle mouse button on mousedown to completely suppress Chrome/Edge native autoscroll */
    const handleMouseDown = (event: MouseEvent): void => {
      if (autoscrollActive) {
        if (event.button === 1) {
          event.preventDefault();
        }
        stopAutoscroll(true);
        return;
      }

      if (event.button !== 1) return;
      if (isOverViewportScrollbar(event.clientX, event.clientY)) return;

      const rawTarget = event.target instanceof Element ? event.target : null;
      /* Preserve standard middle-click open-in-new-tab on links */
      if (rawTarget?.closest("a[href]")) return;

      event.preventDefault();
      startAutoscroll(event.clientX, event.clientY, rawTarget);
    };

    const handleMouseUp = (event: MouseEvent): void => {
      if (!autoscrollActive || event.button !== 1) return;
      autoscrollHeld = false;
      releaseAutoscrollCapture();
      /* Hold-and-drag autoscroll exits automatically on release; quick middle-click stays toggled */
      if (autoscrollMovedPastHold) {
        stopAutoscroll(true);
      }
    };

    const handleMove = (event: PointerEvent): void => {
      if (event.pointerType !== "mouse") return;
      mouseX = event.clientX;
      mouseY = event.clientY;

      if (autoscrollActive) {
        if (autoscrollHeld) {
          const dist = Math.hypot(mouseX - anchorX, mouseY - anchorY);
          if (dist > AUTOSCROLL_HOLD_THRESHOLD_PX) {
            autoscrollMovedPastHold = true;
          }
        }
        visible = true;
        updateAutoscrollMode();
        schedule();
        return;
      }

      /* Recover cleanly if mouse button was released outside viewport or on scrollbar */
      if (event.buttons === 0 && (isPressed || isDragging)) {
        isPressed = false;
        isDragging = false;
      }

      if (isOverViewportScrollbar(mouseX, mouseY)) {
        visible = false;
        snappedEl = null;
        schedule();
        return;
      }

      const rawTarget = event.target instanceof Element ? event.target : null;
      if (!isDragging && rawTarget?.closest(NATIVE_FORM_SELECTOR)) {
        visible = false;
        snappedEl = null;
        schedule();
        return;
      }

      /* Promote press -> drag once pointer travels past threshold */
      if (isPressed && !isDragging && (event.buttons & 1) === 1) {
        const dist = Math.hypot(mouseX - downX, mouseY - downY);
        if (dist > DRAG_THRESHOLD_PX) {
          isDragging = true;
          const activeSelection = Boolean(window.getSelection()?.toString().length);
          dragKind = downOnText || activeSelection ? "text" : "element";
          snappedEl = null;
        }
      }

      visible = true;
      resolveHoverState(rawTarget);
      schedule();
    };

    const handleDown = (event: PointerEvent): void => {
      if (event.pointerType !== "mouse") return;
      /* Capture middle-button pointer so hold-drag keeps streaming clientY even past viewport edges */
      if (
        event.button === 1 &&
        !autoscrollActive &&
        !isOverViewportScrollbar(event.clientX, event.clientY)
      ) {
        const target = event.target instanceof Element ? event.target : null;
        if (!target?.closest("a[href]")) {
          try {
            document.documentElement.setPointerCapture?.(event.pointerId);
            autoscrollPointerId = event.pointerId;
          } catch {
            autoscrollPointerId = null;
          }
        }
        return;
      }

      if (event.button !== 0) return;
      if (autoscrollActive) return;
      if (isOverViewportScrollbar(event.clientX, event.clientY)) return;

      const rawTarget = event.target instanceof Element ? event.target : null;
      if (rawTarget?.closest(NATIVE_FORM_SELECTOR) || rawTarget?.closest(DISABLED_SELECTOR)) {
        return;
      }

      mouseX = event.clientX;
      mouseY = event.clientY;
      downX = event.clientX;
      downY = event.clientY;
      isPressed = true;
      isDragging = false;

      const actionEl = rawTarget?.closest<HTMLElement>(ACTION_SELECTOR) ?? null;
      const grabEl = rawTarget?.closest<HTMLElement>(GRAB_SELECTOR) ?? null;
      downOnInteractive = Boolean(actionEl);
      downOnText = !actionEl && !grabEl && isSelectableTextElement(rawTarget);
      dragKind = downOnText ? "text" : "element";

      /* Instant tactile ripple on actionable controls; cards/background wait for clean click */
      if (downOnInteractive && !grabEl) {
        spawnRipple(event.clientX, event.clientY, true);
      }

      resolveHoverState(rawTarget);
      schedule();
    };

    const handleUp = (event: PointerEvent): void => {
      if (event.pointerType !== "mouse") return;
      if (autoscrollActive) {
        if (event.button === 1) {
          autoscrollHeld = false;
          releaseAutoscrollCapture();
          if (autoscrollMovedPastHold) {
            stopAutoscroll(true);
          }
        }
        return;
      }

      const wasDragging = isDragging;
      const wasPressed = isPressed;
      const wasInteractive = downOnInteractive;

      isPressed = false;
      isDragging = false;
      isNativeDrag = false;
      downOnInteractive = false;
      downOnText = false;

      if (
        wasPressed &&
        !wasDragging &&
        !wasInteractive &&
        event.button === 0 &&
        !isOverViewportScrollbar(event.clientX, event.clientY)
      ) {
        const rawTarget = event.target instanceof Element ? event.target : null;
        if (!rawTarget?.closest(NATIVE_FORM_SELECTOR) && !rawTarget?.closest(DISABLED_SELECTOR)) {
          spawnRipple(event.clientX, event.clientY, false);
        }
      }

      const rawTarget = event.target instanceof Element ? event.target : null;
      resolveHoverState(rawTarget);
      schedule();
    };

    const handleDragStart = (event: DragEvent): void => {
      stopAutoscroll(false);
      isNativeDrag = true;
      isDragging = true;
      snappedEl = null;
      mouseX = event.clientX;
      mouseY = event.clientY;
      mode = "grabbing";
      visible = !isOverViewportScrollbar(mouseX, mouseY);
      schedule();
    };

    const handleDragOver = (event: DragEvent): void => {
      if (!isNativeDrag) return;
      mouseX = event.clientX;
      mouseY = event.clientY;
      mode = "grabbing";
      visible = !isOverViewportScrollbar(mouseX, mouseY);
      schedule();
    };

    const handleDragEnd = (): void => {
      isNativeDrag = false;
      isDragging = false;
      isPressed = false;
      const el = document.elementFromPoint(mouseX, mouseY);
      resolveHoverState(el);
      schedule();
    };

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (autoscrollActive && event.key === "Escape") {
        stopAutoscroll(true);
      }
    };

    const handleMouseLeave = (event: MouseEvent): void => {
      if (autoscrollActive) {
        /* Keep autoscrolling at full edge-push intensity when pointer reaches viewport bezel */
        mouseX = Math.min(window.innerWidth, Math.max(0, event.clientX));
        mouseY = Math.min(window.innerHeight, Math.max(0, event.clientY));
        if (autoscrollHeld) {
          autoscrollMovedPastHold = true;
        }
        updateAutoscrollMode();
        schedule();
        return;
      }
      handleReset();
    };

    const handleReset = (): void => {
      stopAutoscroll(false);
      visible = false;
      snappedEl = null;
      isPressed = false;
      isDragging = false;
      isNativeDrag = false;
      schedule();
    };

    const handleScroll = (): void => {
      if (!visible || isDragging || autoscrollActive) return;
      if (isOverViewportScrollbar(mouseX, mouseY)) return;
      /* Resync hovered target & snap brackets smoothly as wheel scrolling moves content under mouse */
      const under = document.elementFromPoint(mouseX, mouseY);
      resolveHoverState(under);
      schedule();
    };

    window.addEventListener("mousedown", handleMouseDown, { passive: false, capture: true });
    window.addEventListener("mouseup", handleMouseUp, { passive: true, capture: true });
    window.addEventListener("pointermove", handleMove, { passive: true });
    window.addEventListener("pointerdown", handleDown, { passive: true });
    window.addEventListener("pointerup", handleUp, { passive: true });
    window.addEventListener("pointercancel", handleReset, { passive: true });
    window.addEventListener("dragstart", handleDragStart, { passive: true });
    window.addEventListener("dragover", handleDragOver, { passive: true });
    window.addEventListener("dragend", handleDragEnd, { passive: true });
    window.addEventListener("drop", handleDragEnd, { passive: true });
    window.addEventListener("keydown", handleKeyDown, { passive: true });
    window.addEventListener("contextmenu", handleReset, { passive: true });
    document.addEventListener("mouseleave", handleMouseLeave);
    document.addEventListener("visibilitychange", handleReset);
    window.addEventListener("blur", handleReset);
    window.addEventListener("scroll", handleScroll, { passive: true, capture: true });

    return () => {
      document.documentElement.removeAttribute("data-retro-cursor");
      window.removeEventListener("mousedown", handleMouseDown, { capture: true });
      window.removeEventListener("mouseup", handleMouseUp, { capture: true });
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerdown", handleDown);
      window.removeEventListener("pointerup", handleUp);
      window.removeEventListener("pointercancel", handleReset);
      window.removeEventListener("dragstart", handleDragStart);
      window.removeEventListener("dragover", handleDragOver);
      window.removeEventListener("dragend", handleDragEnd);
      window.removeEventListener("drop", handleDragEnd);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("contextmenu", handleReset);
      document.removeEventListener("mouseleave", handleMouseLeave);
      document.removeEventListener("visibilitychange", handleReset);
      window.removeEventListener("blur", handleReset);
      window.removeEventListener("scroll", handleScroll, { capture: true });
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (autoscrollRafId !== null) cancelAnimationFrame(autoscrollRafId);
    };
  }, []);

  return (
    <>
      {/* Click ripples portal layer */}
      <div
        ref={ripplesRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[9990] overflow-hidden"
      />

      {/* Corner bracket snap target box */}
      <div
        ref={snapRef}
        data-retro-cursor-snap="true"
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-[9995] opacity-0 transition-[transform,width,height,opacity] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[transform,width,height]"
      >
        <span className="border-accent-orange absolute top-0 left-0 size-2 border-t-[1.5px] border-l-[1.5px]" />
        <span className="border-accent-orange absolute top-0 right-0 size-2 border-t-[1.5px] border-r-[1.5px]" />
        <span className="border-accent-orange absolute bottom-0 left-0 size-2 border-b-[1.5px] border-l-[1.5px]" />
        <span className="border-accent-orange absolute right-0 bottom-0 size-2 border-r-[1.5px] border-b-[1.5px]" />
      </div>

      {/* Retro CRT Middle-Click Autoscroll Origin Anchor (replaces Chrome's native grey circle) */}
      <div
        ref={anchorRef}
        data-retro-autoscroll-anchor="true"
        data-autoscroll-dir="idle"
        aria-hidden="true"
        className="retro-autoscroll-anchor pointer-events-none fixed top-0 left-0 z-[9995] opacity-0 transition-opacity duration-150 will-change-transform"
      >
        <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
          <path
            d="M4 1H21L27 7V27H1V4L4 1Z"
            fill="rgba(17, 16, 14, 0.94)"
            stroke="#ff6600"
            strokeWidth="1.25"
          />
          <path className="retro-anchor-up" d="M14 5.5L10.5 9.5H17.5L14 5.5Z" fill="#f5f0e6" />
          <rect x="12.5" y="12.5" width="3" height="3" fill="#ff6600" />
          <path className="retro-anchor-down" d="M14 22.5L10.5 18.5H17.5L14 22.5Z" fill="#f5f0e6" />
        </svg>
      </div>

      {/* Multi-mode Oscilloscope Reticle Cursor */}
      <div
        ref={reticleRef}
        data-retro-cursor-ui="true"
        data-cursor-mode="crosshair"
        aria-hidden="true"
        className="retro-cursor-reticle pointer-events-none fixed top-0 left-0 z-[9999] opacity-0 transition-opacity duration-150 will-change-transform"
      >
        <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
          {/* Default / Pointer Oscilloscope Crosshair */}
          <g className="retro-cursor-layer retro-cursor-layer-crosshair">
            <path
              d="M13 1V8M13 18V25M1 13H8M18 13H25"
              stroke="#f5f0e6"
              strokeWidth="1.25"
              strokeLinecap="square"
            />
            <rect x="11.5" y="11.5" width="3" height="3" fill="#ff6600" />
          </g>

          {/* Selectable Text / Drag-Selection Precision Retro I-Beam */}
          <g className="retro-cursor-layer retro-cursor-layer-text">
            <path d="M13 4V22" stroke="#f5f0e6" strokeWidth="1.25" strokeLinecap="square" />
            <path
              d="M9.5 4H16.5M9.5 22H16.5"
              stroke="#ff6600"
              strokeWidth="1.5"
              strokeLinecap="square"
            />
            <rect
              className="retro-cursor-text-mid"
              x="11.75"
              y="11.75"
              width="2.5"
              height="2.5"
              fill="#ff6600"
            />
          </g>

          {/* 4-Way Grab / Active Drag Lock Reticle */}
          <g className="retro-cursor-layer retro-cursor-layer-grab">
            <path
              className="retro-cursor-grab-arrows"
              d="M13 2.5L10.5 5.5H15.5L13 2.5ZM13 23.5L10.5 20.5H15.5L13 23.5ZM2.5 13L5.5 10.5V15.5L2.5 13ZM23.5 13L20.5 10.5V15.5L23.5 13Z"
              fill="#f5f0e6"
            />
            <rect
              className="retro-cursor-grab-frame"
              x="9"
              y="9"
              width="8"
              height="8"
              stroke="#ff6600"
              strokeWidth="1.25"
            />
            <rect x="11.75" y="11.75" width="2.5" height="2.5" fill="#ff6600" />
          </g>

          {/* Disabled Control Locked Reticle */}
          <g className="retro-cursor-layer retro-cursor-layer-disabled">
            <path d="M7 5H19L21 7V19L19 21H7L5 19V7L7 5Z" stroke="#a69e92" strokeWidth="1.25" />
            <path
              d="M8.5 17.5L17.5 8.5"
              stroke="#a69e92"
              strokeWidth="1.35"
              strokeLinecap="square"
            />
          </g>

          {/* Middle-Click Retro Autoscroll Directional Reticle (double chevron at overdrive speed) */}
          <g className="retro-cursor-layer retro-cursor-layer-autoscroll">
            <path
              className="retro-cursor-as-up-boost"
              d="M13 0.5L9.5 4.25H16.5L13 0.5Z"
              fill="#ff6600"
            />
            <path
              className="retro-cursor-as-up"
              d="M13 4.25L8.75 9.25H17.25L13 4.25Z"
              fill="#f5f0e6"
            />
            <rect x="11.5" y="11.5" width="3" height="3" fill="#ff6600" />
            <path
              className="retro-cursor-as-down"
              d="M13 21.75L8.75 16.75H17.25L13 21.75Z"
              fill="#f5f0e6"
            />
            <path
              className="retro-cursor-as-down-boost"
              d="M13 25.5L9.5 21.75H16.5L13 25.5Z"
              fill="#ff6600"
            />
          </g>
        </svg>
      </div>
    </>
  );
}
