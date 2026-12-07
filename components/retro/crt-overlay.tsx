/**
 * Always-on analog Amber CRT screen finish (static, zero blur, zero client JS).
 * Combines subtle horizontal phosphor scanlines, faint aperture texture, and
 * a soft CRT tube-edge vignette while preserving crisp foreground legibility.
 */
export function CrtOverlay(): React.JSX.Element {
  return (
    <div
      aria-hidden="true"
      data-crt-overlay=""
      className="pointer-events-none fixed inset-0 z-[70]"
    >
      {/* Subtle horizontal CRT phosphor scanlines */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "repeating-linear-gradient(0deg, rgba(245, 240, 230, 0.024) 0px, rgba(245, 240, 230, 0.024) 1px, rgba(0, 0, 0, 0.14) 1px, rgba(0, 0, 0, 0.14) 2px, transparent 2px, transparent 4px)",
        }}
      />

      {/* Soft curved-glass CRT corner vignette */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 82% 80% at 50% 50%, transparent 64%, rgba(8, 7, 6, 0.44) 100%)",
        }}
      />

      {/* Faint warm phosphor top rim sheen */}
      <div
        className="absolute inset-x-0 top-0 h-px"
        style={{
          backgroundImage:
            "linear-gradient(90deg, transparent 10%, rgba(255, 102, 0, 0.22) 50%, transparent 90%)",
        }}
      />
    </div>
  );
}
