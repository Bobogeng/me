export const OPEN_COMMAND_PALETTE_EVENT = "bobogeng:open-command-palette";
export const OPEN_INQUIRY_EVENT = "bobogeng:open-inquiry";

export function dispatchOpenCommandPalette(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(OPEN_COMMAND_PALETTE_EVENT));
  }
}

export function dispatchOpenInquiry(subject?: string): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(OPEN_INQUIRY_EVENT, { detail: { subject } }));
  }
}
