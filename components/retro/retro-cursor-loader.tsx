"use client";

import { useSyncExternalStore } from "react";
import dynamic from "next/dynamic";

const LazyRetroCursor = dynamic(
  () => import("@/components/retro/retro-cursor").then((mod) => mod.RetroCursor),
  { ssr: false }
);

const FINE_POINTER_QUERY = "(hover: hover) and (pointer: fine)";

function subscribeFinePointer(callback: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const mql = window.matchMedia(FINE_POINTER_QUERY);
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

function getFinePointerSnapshot(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia(FINE_POINTER_QUERY).matches;
}

function getServerSnapshot(): boolean {
  return false;
}

/**
 * Only downloads and mounts the 792-line desktop oscilloscope reticle cursor on
 * fine-pointer devices (`(hover: hover) and (pointer: fine)`). Touch/mobile
 * devices pay zero JS parse cost and zero DOM nodes.
 */
export function RetroCursorLoader(): React.JSX.Element | null {
  const enabled = useSyncExternalStore(
    subscribeFinePointer,
    getFinePointerSnapshot,
    getServerSnapshot
  );

  if (!enabled) return null;
  return <LazyRetroCursor />;
}
