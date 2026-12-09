"use client";

import {
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type DragEvent,
  type KeyboardEvent,
} from "react";
import { Dialog } from "@base-ui/react/dialog";
import {
  AlertTriangle,
  Copy,
  ImagePlus,
  Maximize2,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { RetroCheckIcon } from "@/components/icons/retro-ui-icons";
import { RetroInput } from "@/components/retro/retro-form-controls";
import { cn } from "@/lib/utils";

const MAX_BYTES = 8 * 1024 * 1024;
const ALLOWED_MIME = new Set(["image/png", "image/jpeg", "image/webp", "image/avif"]);

export interface UploadedMediaResult {
  url: string;
  ogUrl?: string | null;
  storage: "r2" | "local";
  bytes: number;
  width?: number | null;
  height?: number | null;
}

export interface RetroMediaDropzoneProps {
  id?: string;
  label: string;
  slotLabel: string;
  value: string;
  onChange: (url: string) => void;
  altValue?: string;
  onAltChange?: (alt: string) => void;
  onUploadFile: (file: File) => Promise<UploadedMediaResult>;
  r2Configured?: boolean;
  compact?: boolean;
  disabled?: boolean;
  helperText?: string;
  onInsertMarkdown?: (markdown: string) => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Accessible Amber CRT image upload dropzone with drag-and-drop, keyboard activation,
 * Ctrl+V clipboard paste, live 16:10 thumbnail preview, dimensions & file size telemetry,
 * Base UI lightbox zoom modal, manual URL override, alt-text editor, and ARIA live announcements.
 */
export function RetroMediaDropzone({
  id,
  label,
  slotLabel,
  value,
  onChange,
  altValue,
  onAltChange,
  onUploadFile,
  r2Configured = false,
  compact = false,
  disabled = false,
  helperText = "PNG, JPEG, WebP, AVIF · Max 8 MB · Drag, click, or focus & Ctrl+V paste",
  onInsertMarkdown,
}: RetroMediaDropzoneProps): React.JSX.Element {
  const generatedId = useId();
  const baseId = id ?? generatedId;
  const hintId = `${baseId}-hint`;
  const errorId = `${baseId}-error`;
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [liveStatus, setLiveStatus] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [meta, setMeta] = useState<{
    url: string;
    bytes?: number;
    storage?: "r2" | "local";
    width?: number | null;
    height?: number | null;
  } | null>(null);
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null);

  const activeMeta = meta && meta.url === value ? meta : null;
  const isImageBroken = Boolean(value && brokenUrl === value);

  const validateFile = (file: File): string | null => {
    if (!ALLOWED_MIME.has(file.type)) {
      return `Unsupported format (${file.type || "unknown"}). Use PNG, JPEG, WebP, or AVIF.`;
    }
    if (file.size === 0 || file.size > MAX_BYTES) {
      return `File is ${formatBytes(file.size)} — maximum allowed size is 8 MB.`;
    }
    return null;
  };

  const processFile = async (file: File): Promise<void> => {
    if (disabled || uploading) return;
    const validationErr = validateFile(file);
    if (validationErr) {
      setErrorText(validationErr);
      setLiveStatus(`Upload rejected: ${validationErr}`);
      return;
    }

    setErrorText(null);
    setUploading(true);
    setLiveStatus(`Uploading ${file.name} (${formatBytes(file.size)})...`);

    try {
      const result = await onUploadFile(file);
      setBrokenUrl(null);
      setMeta({
        url: result.url,
        bytes: result.bytes,
        storage: result.storage,
        width: result.width,
        height: result.height,
      });
      onChange(result.url);
      const dims = result.width && result.height ? `${result.width}×${result.height}px, ` : "";
      const storageName = result.storage === "r2" ? "Cloudflare R2" : "local media";
      setLiveStatus(
        `Uploaded optimized WebP (${dims}${formatBytes(result.bytes)}) to ${storageName}.`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Image upload failed.";
      setErrorText(msg);
      setLiveStatus(`Upload failed: ${msg}`);
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) void processFile(file);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!disabled && !uploading) setDragActive(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
    setDragActive(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragActive(false);
    if (disabled || uploading) return;
    const file = event.dataTransfer.files?.[0];
    if (file) void processFile(file);
  };

  const handlePaste = (event: ClipboardEvent<HTMLDivElement>) => {
    if (disabled || uploading) return;
    const items = event.clipboardData?.items;
    if (!items) return;
    for (const item of Array.from(items)) {
      if (item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) {
          event.preventDefault();
          void processFile(file);
          return;
        }
      }
    }
  };

  const handleDropzoneKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled || uploading) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      fileInputRef.current?.click();
    }
  };

  const handleCopyUrl = () => {
    if (!value) return;
    void navigator.clipboard?.writeText(value);
    setCopied(true);
    setLiveStatus("Image URL copied to clipboard.");
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleRemove = () => {
    onChange("");
    setMeta(null);
    setBrokenUrl(null);
    setErrorText(null);
    setLiveStatus(`${label} cleared.`);
  };

  const effectiveAlt = (altValue ?? "").trim() || label;

  return (
    <div
      className="border-border bg-surface-deep/75 flex flex-col border"
      onPaste={handlePaste}
      data-media-dropzone={slotLabel}
    >
      {/* Header Telemetry Bar */}
      <div className="border-border retro-hatch-header flex items-center justify-between gap-2 border-b px-3 py-1.5 font-mono text-[10px] uppercase">
        <span className="text-foreground inline-flex items-center gap-2">
          <span
            aria-hidden="true"
            className={cn(
              "size-1.5 shrink-0",
              uploading
                ? "bg-accent-orange animate-pulse"
                : value
                  ? "bg-status-positive"
                  : "bg-muted-foreground"
            )}
          />
          <span>
            {label} {"//"} {slotLabel}
          </span>
        </span>
        <span
          className={cn(
            "px-1.5 py-0.5 text-[9.5px]",
            r2Configured || activeMeta?.storage === "r2"
              ? "text-status-positive"
              : "text-muted-foreground"
          )}
        >
          {activeMeta?.storage === "r2" || r2Configured ? "R2 EDGE" : "LOCAL"}
        </span>
      </div>

      {/* Screen-reader live region */}
      <div role="status" aria-live="polite" className="sr-only">
        {liveStatus}
      </div>

      <input
        ref={fileInputRef}
        id={`${baseId}-file`}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/avif"
        disabled={disabled || uploading}
        onChange={handleFileChange}
        className="sr-only"
        aria-label={`Upload image file for ${label}`}
      />

      <div className="space-y-3 p-3">
        {/* Interactive Dropzone / Live Thumbnail Viewport */}
        {value ? (
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            aria-busy={uploading ? "true" : undefined}
            className={cn(
              "border-border-strong bg-background/80 relative overflow-hidden border transition-colors",
              dragActive && "border-accent-orange ring-accent-orange/40 ring-2"
            )}
          >
            <div
              className={cn(
                "relative flex w-full items-center justify-center overflow-hidden bg-[radial-gradient(rgba(255,255,255,0.06)_1px,transparent_1px)] [background-size:14px_14px]",
                compact ? "h-36" : "aspect-[16/10]"
              )}
            >
              {isImageBroken ? (
                <div className="text-muted-foreground flex flex-col items-center gap-2 p-4 text-center font-mono text-[11px]">
                  <AlertTriangle className="text-accent-orange size-5" aria-hidden="true" />
                  <span>Preview failed to load. Check URL or upload a new file.</span>
                </div>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={value}
                  alt={effectiveAlt}
                  onLoad={(event) => {
                    const img = event.currentTarget;
                    setBrokenUrl(null);
                    setMeta((prev) => ({
                      url: value,
                      bytes: prev?.url === value ? prev.bytes : undefined,
                      storage: prev?.url === value ? prev.storage : undefined,
                      width: img.naturalWidth || prev?.width || null,
                      height: img.naturalHeight || prev?.height || null,
                    }));
                  }}
                  onError={() => setBrokenUrl(value)}
                  className="h-full w-full object-contain p-1.5"
                />
              )}

              {dragActive ? (
                <div className="bg-surface-deep/90 text-accent-orange absolute inset-0 flex flex-col items-center justify-center gap-1.5 font-mono text-xs uppercase">
                  <Upload className="size-5" aria-hidden="true" />
                  <span>DROP IMAGE TO REPLACE</span>
                </div>
              ) : null}

              {uploading ? (
                <div className="bg-surface-deep/90 absolute inset-0 flex flex-col items-center justify-center gap-2.5 p-4 font-mono text-[11px] uppercase">
                  <span className="text-accent-orange">OPTIMIZING WEBP &amp; UPLOADING...</span>
                  <div className="bg-border h-1.5 w-44 overflow-hidden">
                    <div className="bg-accent-orange h-full w-2/3 animate-pulse" />
                  </div>
                </div>
              ) : null}
            </div>

            {/* Action & Metadata Strip */}
            <div className="border-border bg-card/90 flex flex-wrap items-center justify-between gap-2 border-t px-2.5 py-2 font-mono text-[10.5px]">
              <span className="text-muted-foreground tabular-nums">
                {activeMeta?.width && activeMeta?.height
                  ? `${activeMeta.width}×${activeMeta.height}px`
                  : "IMAGE READY"}
                {activeMeta?.bytes ? ` · ${formatBytes(activeMeta.bytes)}` : ""}
              </span>

              <div className="flex flex-wrap items-center gap-1.5">
                {!isImageBroken ? (
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    disabled={disabled}
                    aria-label={`Inspect ${label} full size`}
                    className="border-border bg-surface-deep text-foreground hover:border-accent-orange focus-visible:ring-accent-orange inline-flex cursor-pointer items-center gap-1 border px-2 py-1 transition-colors outline-none focus-visible:ring-2"
                  >
                    <Maximize2 className="size-3" aria-hidden="true" />
                    <span>ZOOM</span>
                  </button>
                ) : null}

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={disabled || uploading}
                  aria-label={`Replace ${label} image`}
                  className="border-border bg-surface-deep text-foreground hover:border-accent-orange focus-visible:ring-accent-orange inline-flex cursor-pointer items-center gap-1 border px-2 py-1 transition-colors outline-none focus-visible:ring-2 disabled:opacity-50"
                >
                  <RefreshCw className="size-3" aria-hidden="true" />
                  <span>REPLACE</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyUrl}
                  aria-label={`Copy ${label} URL`}
                  className="border-border bg-surface-deep text-foreground hover:border-accent-orange focus-visible:ring-accent-orange inline-flex cursor-pointer items-center gap-1 border px-2 py-1 transition-colors outline-none focus-visible:ring-2"
                >
                  {copied ? (
                    <RetroCheckIcon className="text-status-positive size-3" />
                  ) : (
                    <Copy className="size-3" aria-hidden="true" />
                  )}
                  <span>{copied ? "COPIED" : "COPY"}</span>
                </button>

                <button
                  type="button"
                  onClick={handleRemove}
                  disabled={disabled || uploading}
                  aria-label={`Remove ${label} image`}
                  className="border-destructive/40 text-destructive hover:bg-destructive/15 focus-visible:ring-destructive inline-flex cursor-pointer items-center gap-1 border px-2 py-1 transition-colors outline-none focus-visible:ring-2 disabled:opacity-50"
                >
                  <Trash2 className="size-3" aria-hidden="true" />
                  <span className="sr-only sm:not-sr-only">DEL</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div
            role="button"
            tabIndex={disabled ? -1 : 0}
            aria-disabled={disabled || uploading ? "true" : undefined}
            aria-busy={uploading ? "true" : undefined}
            aria-describedby={errorText ? `${hintId} ${errorId}` : hintId}
            onClick={() => {
              if (!disabled && !uploading) fileInputRef.current?.click();
            }}
            onKeyDown={handleDropzoneKeyDown}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={cn(
              "border-border-strong bg-background/60 hover:border-accent-orange/80 focus-visible:border-accent-orange focus-visible:ring-accent-orange/40 flex cursor-pointer flex-col items-center justify-center gap-2 border border-dashed text-center transition-colors outline-none focus-visible:ring-2",
              compact ? "px-3 py-5" : "px-4 py-8",
              dragActive && "border-accent-orange bg-accent-orange/10",
              (disabled || uploading) && "cursor-not-allowed opacity-60"
            )}
          >
            <ImagePlus
              className={cn(
                "size-6 transition-colors",
                dragActive || uploading ? "text-accent-orange" : "text-muted-foreground"
              )}
              aria-hidden="true"
            />
            {uploading ? (
              <div className="space-y-1.5 font-mono text-xs">
                <p className="text-accent-orange uppercase">OPTIMIZING WEBP &amp; UPLOADING...</p>
                <div className="bg-border mx-auto h-1.5 w-40 overflow-hidden">
                  <div className="bg-accent-orange h-full w-2/3 animate-pulse" />
                </div>
              </div>
            ) : (
              <>
                <p className="text-foreground font-mono text-xs">
                  {dragActive ? "DROP IMAGE TO UPLOAD" : "DROP IMAGE, CLICK TO BROWSE, OR CTRL+V"}
                </p>
                <p id={hintId} className="text-muted-foreground font-mono text-[10.5px]">
                  {helperText}
                </p>
              </>
            )}
          </div>
        )}

        {/* Validation / Upload Error */}
        {errorText ? (
          <p
            id={errorId}
            role="alert"
            className="border-destructive/50 bg-destructive/10 text-destructive flex items-center gap-2 border px-2.5 py-2 font-mono text-[11px]"
          >
            <AlertTriangle className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{errorText}</span>
          </p>
        ) : null}

        {/* Direct URL Override */}
        <div>
          <label
            htmlFor={`${baseId}-url`}
            className="text-muted-foreground mb-1 block font-mono text-[10px] uppercase"
          >
            Direct Media URL
          </label>
          <RetroInput
            id={`${baseId}-url`}
            value={value}
            onChange={(e) => {
              setErrorText(null);
              setBrokenUrl(null);
              onChange(e.target.value);
            }}
            placeholder="https://media.bobogeng.com/... or /projects/..."
            disabled={disabled || uploading}
            className="h-9 font-mono text-xs"
          />
        </div>

        {/* Optional Alt-Text Editor (Accessibility) */}
        {onAltChange ? (
          <div>
            <label
              htmlFor={`${baseId}-alt`}
              className="text-muted-foreground mb-1 flex items-center justify-between font-mono text-[10px] uppercase"
            >
              <span>Accessible Alt Text / Caption</span>
              <span className="text-muted-foreground/80">WCAG A11Y</span>
            </label>
            <RetroInput
              id={`${baseId}-alt`}
              value={altValue ?? ""}
              onChange={(e) => onAltChange(e.target.value)}
              placeholder="Describe what this screenshot or diagram shows..."
              disabled={disabled}
              className="h-9 text-xs"
            />
          </div>
        ) : null}

        {/* Optional Markdown Insert Button (for Engineering Notes) */}
        {onInsertMarkdown && value ? (
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <code className="text-muted-foreground truncate font-mono text-[10.5px]">
              ![{effectiveAlt}]({value})
            </code>
            <button
              type="button"
              onClick={() => onInsertMarkdown(`![${effectiveAlt}](${value})`)}
              className="border-accent-orange bg-accent-orange/15 text-accent-orange hover:bg-accent-orange/25 focus-visible:ring-accent-orange shrink-0 cursor-pointer border px-3 py-1.5 font-mono text-[11px] uppercase transition-colors outline-none focus-visible:ring-2"
            >
              INSERT INTO MARKDOWN
            </button>
          </div>
        ) : null}
      </div>

      {/* Accessible Full-Resolution Lightbox Modal */}
      <Dialog.Root open={lightboxOpen} onOpenChange={setLightboxOpen}>
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-[110] bg-black/80 backdrop-blur-[1px]" />
          <Dialog.Popup className="border-accent-orange/70 bg-surface-deep fixed top-1/2 left-1/2 z-[120] flex max-h-[90vh] w-[min(94vw,64rem)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden border shadow-[8px_8px_0px_#060504] outline-none">
            <div className="border-border retro-hatch-header flex items-center justify-between gap-3 border-b px-4 py-2.5 font-mono text-xs uppercase">
              <Dialog.Title className="text-foreground truncate">
                MEDIA INSPECT {"//"} {label}
              </Dialog.Title>
              <Dialog.Close
                aria-label="Close media preview"
                className="border-border text-muted-foreground hover:border-accent-orange hover:text-foreground focus-visible:ring-accent-orange inline-flex size-7 cursor-pointer items-center justify-center border outline-none focus-visible:ring-2"
              >
                <X className="size-4" aria-hidden="true" />
              </Dialog.Close>
            </div>

            <Dialog.Description className="sr-only">
              Full-size image preview for {label} ({value})
            </Dialog.Description>

            <div className="bg-background/90 flex min-h-[260px] flex-1 items-center justify-center overflow-auto p-4">
              {value ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={value}
                  alt={effectiveAlt}
                  className="max-h-[70vh] w-auto max-w-full object-contain"
                />
              ) : null}
            </div>

            <div className="border-border bg-card flex flex-wrap items-center justify-between gap-2 border-t px-4 py-2.5 font-mono text-[11px]">
              <span className="text-muted-foreground max-w-[70%] truncate">{value}</span>
              <span className="text-foreground tabular-nums">
                {activeMeta?.width && activeMeta?.height
                  ? `${activeMeta.width} × ${activeMeta.height} px`
                  : ""}
                {activeMeta?.bytes ? ` · ${formatBytes(activeMeta.bytes)}` : ""}
              </span>
            </div>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
