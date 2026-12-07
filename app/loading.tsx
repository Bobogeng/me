import GhostIcon from "@/components/icons/ghost";

export default function Loading(): React.JSX.Element {
  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-surface-deep flex min-h-svh w-full flex-col items-center justify-center px-6"
    >
      <div className="w-full max-w-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="inline-flex items-center gap-2.5">
            <GhostIcon className="text-accent-orange size-6" />
            <span className="font-display text-foreground text-base font-semibold">BOBOGENG</span>
          </div>
          <span className="text-accent-orange font-mono text-xs tabular-nums">SYNC</span>
        </div>

        {/* Phosphor sweep bar */}
        <div className="bg-card border-border relative h-1.5 w-full overflow-hidden rounded-sm border">
          <div className="crt-suspense-bar bg-accent-orange absolute inset-y-0 left-0 w-1/2" />
        </div>

        <p className="text-text-secondary font-mono text-xs">
          Calibrating CRT display &amp; loading content…
        </p>
      </div>
    </div>
  );
}
