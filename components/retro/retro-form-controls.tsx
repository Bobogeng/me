"use client";

import { forwardRef, useRef, type InputHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { Checkbox } from "@base-ui/react/checkbox";
import { Select } from "@base-ui/react/select";
import { Switch } from "@base-ui/react/switch";
import { RetroCheckIcon } from "@/components/icons/retro-ui-icons";
import { RetroCombobox } from "@/components/retro/retro-combobox";
import { cn } from "@/lib/utils";

export interface RetroSelectOption {
  readonly value: string;
  readonly label: string;
  readonly meta?: string;
}

const DEFAULT_COMBOBOX_THRESHOLD = 6;
const EMPTY_SELECT_SENTINEL = "__retro_select_empty__";

function toSelectValue(val: string): string {
  return val === "" ? EMPTY_SELECT_SENTINEL : val;
}

function fromSelectValue(val: string): string {
  return val === EMPTY_SELECT_SENTINEL ? "" : val;
}

interface RetroSelectProps {
  id?: string;
  label?: string;
  required?: boolean;
  value: string;
  onValueChange: (value: string) => void;
  options: readonly RetroSelectOption[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  triggerClassName?: string;
  menuTitle?: string;
  ariaLabel?: string;
  /** Force searchable combobox mode (defaults to auto-enabled when options.length >= comboboxThreshold). */
  searchable?: boolean;
  /** Threshold at which RetroSelect automatically upgrades into a searchable RetroCombobox (default: 6). */
  comboboxThreshold?: number;
  searchPlaceholder?: string;
  emptyText?: string;
  clearable?: boolean;
}

/**
 * Custom Amber CRT hardware dropdown powered by @base-ui/react/select.
 * Automatically upgrades into a searchable RetroCombobox when options.length >= 6
 * (or when searchable={true}), eliminating native OS <select> menus everywhere.
 */
export function RetroSelect({
  id,
  label,
  required,
  value,
  onValueChange,
  options,
  placeholder = "Select option",
  disabled = false,
  className,
  triggerClassName,
  menuTitle = "SELECT // OPTION",
  ariaLabel,
  searchable,
  comboboxThreshold = DEFAULT_COMBOBOX_THRESHOLD,
  searchPlaceholder,
  emptyText,
  clearable = false,
}: RetroSelectProps): React.JSX.Element {
  const useCombobox = searchable ?? options.length >= comboboxThreshold;

  if (useCombobox) {
    return (
      <RetroCombobox
        id={id}
        label={label}
        required={required}
        value={value}
        onValueChange={onValueChange}
        options={options}
        placeholder={placeholder}
        searchPlaceholder={searchPlaceholder}
        emptyText={emptyText}
        disabled={disabled}
        clearable={clearable}
        className={className}
        triggerClassName={triggerClassName}
        menuTitle={menuTitle}
        ariaLabel={ariaLabel}
      />
    );
  }

  const selectedOption = options.find((opt) => opt.value === value);
  const internalValue = toSelectValue(value);

  return (
    <div className={cn("flex flex-col", className)}>
      {label ? (
        <label
          htmlFor={id}
          className="text-muted-foreground mb-1.5 block font-mono text-[11px] uppercase"
        >
          {label} {required ? <span className="text-accent-orange">*</span> : null}
        </label>
      ) : null}

      <Select.Root
        value={internalValue}
        onValueChange={(next) => {
          if (typeof next === "string") onValueChange(fromSelectValue(next));
        }}
        disabled={disabled}
      >
        <Select.Trigger
          id={id}
          aria-label={ariaLabel ?? label ?? placeholder}
          className={cn(
            "border-border-strong bg-card text-foreground hover:border-accent-orange/70 focus-visible:border-accent-orange focus-visible:ring-accent-orange/35 data-[popup-open]:border-accent-orange group inline-flex h-10 w-full cursor-pointer items-center justify-between gap-3 border px-3 text-left text-sm transition-colors outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50",
            triggerClassName
          )}
        >
          <span className="flex min-w-0 items-center gap-2">
            <span
              aria-hidden="true"
              className="bg-accent-orange/80 group-data-[popup-open]:bg-accent-orange size-1.5 shrink-0"
            />
            <span className="truncate font-mono text-xs sm:text-[13px]">
              {selectedOption ? selectedOption.label : placeholder}
            </span>
          </span>

          <Select.Icon className="text-muted-foreground group-hover:text-accent-orange group-data-[popup-open]:text-accent-orange shrink-0 transition-transform duration-150 group-data-[popup-open]:rotate-180">
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.6}
              strokeLinecap="square"
              className="size-3.5"
              aria-hidden="true"
            >
              <path d="M4 6L8 10L12 6" />
            </svg>
          </Select.Icon>
        </Select.Trigger>

        <Select.Portal>
          <Select.Positioner sideOffset={5} align="start" className="z-[95] outline-none">
            <Select.Popup className="border-accent-orange/60 bg-surface-deep min-w-[var(--anchor-width)] overflow-hidden border shadow-[6px_6px_0px_#060504] outline-none">
              <div
                aria-hidden="true"
                className="border-border retro-hatch-header text-muted-foreground flex items-center justify-between border-b px-3 py-1.5 font-mono text-[9.5px] tracking-[0.08em] uppercase"
              >
                <span>{menuTitle}</span>
                <span>[{String(options.length).padStart(2, "0")}]</span>
              </div>

              <div className="max-h-64 overflow-y-auto py-1">
                {options.map((opt) => {
                  const optInternalVal = toSelectValue(opt.value);
                  return (
                    <Select.Item
                      key={optInternalVal}
                      value={optInternalVal}
                      className="text-text-secondary data-[highlighted]:bg-accent-orange/15 data-[highlighted]:text-foreground data-[selected]:text-foreground relative flex cursor-pointer items-center justify-between gap-3 px-3 py-2 font-mono text-xs transition-colors outline-none select-none"
                    >
                      <span
                        aria-hidden="true"
                        className="bg-accent-orange absolute inset-y-0 left-0 w-0.5 opacity-0 transition-opacity in-data-[highlighted]:opacity-100 in-data-[selected]:opacity-100"
                      />

                      <span className="flex min-w-0 items-center gap-2">
                        <Select.ItemText className="truncate">{opt.label}</Select.ItemText>
                        {opt.meta ? (
                          <span className="text-muted-foreground text-[10px] uppercase">
                            {opt.meta}
                          </span>
                        ) : null}
                      </span>

                      <Select.ItemIndicator className="text-accent-orange shrink-0">
                        <RetroCheckIcon className="size-3.5" />
                      </Select.ItemIndicator>
                    </Select.Item>
                  );
                })}
              </div>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
    </div>
  );
}

interface RetroCheckboxProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  className?: string;
}

export function RetroCheckbox({
  checked,
  onCheckedChange,
  label,
  description,
  disabled = false,
  className,
}: RetroCheckboxProps): React.JSX.Element {
  return (
    <label
      className={cn(
        "group inline-flex cursor-pointer items-start gap-2.5 select-none",
        disabled && "cursor-not-allowed opacity-50",
        className
      )}
    >
      <Checkbox.Root
        checked={checked}
        onCheckedChange={(next) => onCheckedChange(Boolean(next))}
        disabled={disabled}
        className="border-border-strong bg-surface-deep group-hover:border-accent-orange/70 data-[checked]:border-accent-orange data-[checked]:bg-accent-orange/18 focus-visible:ring-accent-orange mt-0.5 inline-flex size-[18px] shrink-0 cursor-pointer items-center justify-center border transition-colors outline-none focus-visible:ring-2"
      >
        <Checkbox.Indicator className="text-accent-orange flex items-center justify-center">
          <RetroCheckIcon className="size-3.5" />
        </Checkbox.Indicator>
      </Checkbox.Root>

      <span className="flex flex-col">
        <span className="text-foreground font-mono text-xs uppercase">{label}</span>
        {description ? (
          <span className="text-muted-foreground mt-0.5 text-xs">{description}</span>
        ) : null}
      </span>
    </label>
  );
}

interface RetroSwitchProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
  className?: string;
}

export function RetroSwitch({
  checked,
  onCheckedChange,
  label,
  disabled = false,
  className,
}: RetroSwitchProps): React.JSX.Element {
  return (
    <label
      className={cn(
        "inline-flex cursor-pointer items-center gap-3 select-none",
        disabled && "cursor-not-allowed opacity-50",
        className
      )}
    >
      <Switch.Root
        checked={checked}
        onCheckedChange={(next) => onCheckedChange(Boolean(next))}
        disabled={disabled}
        className="border-border-strong bg-surface-deep data-[checked]:border-accent-orange data-[checked]:bg-accent-orange/25 focus-visible:ring-accent-orange relative inline-flex h-5 w-10 shrink-0 cursor-pointer items-center border p-0.5 transition-colors outline-none focus-visible:ring-2"
      >
        <Switch.Thumb className="bg-muted-foreground data-[checked]:bg-accent-orange block h-3.5 w-3.5 translate-x-0 transition-transform duration-150 data-[checked]:translate-x-[18px]" />
      </Switch.Root>
      <span className="text-foreground font-mono text-xs uppercase">{label}</span>
    </label>
  );
}

export const RetroInput = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement> & { error?: boolean }
>(function RetroInput({ className, error, ...props }, ref) {
  return (
    <input
      ref={ref}
      aria-invalid={error || undefined}
      className={cn(
        "border-border-strong bg-card text-foreground placeholder:text-muted-foreground hover:border-foreground/30 focus:border-accent-orange focus:ring-accent-orange/30 w-full border px-3 py-2 text-sm transition-colors outline-none focus:ring-2",
        error && "border-destructive focus:border-destructive",
        className
      )}
      {...props}
    />
  );
});

export const RetroTextarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement> & { error?: boolean }
>(function RetroTextarea({ className, error, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      aria-invalid={error || undefined}
      className={cn(
        "border-border-strong bg-card text-foreground placeholder:text-muted-foreground hover:border-foreground/30 focus:border-accent-orange focus:ring-accent-orange/30 w-full resize-y border px-3 py-2 text-sm leading-relaxed transition-colors outline-none focus:ring-2",
        error && "border-destructive focus:border-destructive",
        className
      )}
      {...props}
    />
  );
});

/**
 * 6-digit segmented hardware OTP input for TOTP 2FA verification (paste-friendly).
 */
export function RetroOtpInput({
  value,
  onChange,
  disabled = false,
}: {
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
}): React.JSX.Element {
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] ?? "");

  const updateAt = (index: number, raw: string): void => {
    const clean = raw.replace(/\D/g, "");
    if (clean.length > 1) {
      const nextVal = clean.slice(0, 6);
      onChange(nextVal);
      refs.current[Math.min(nextVal.length, 5)]?.focus();
      return;
    }
    const nextDigits = [...digits];
    nextDigits[index] = clean;
    onChange(nextDigits.join("").slice(0, 6));
    if (clean && index < 5) {
      refs.current[index + 1]?.focus();
    }
  };

  return (
    <div className="grid grid-cols-6 gap-2" role="group" aria-label="6-digit authenticator code">
      {digits.map((digit, idx) => (
        <input
          key={idx}
          ref={(el) => {
            refs.current[idx] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={idx === 0 ? "one-time-code" : "off"}
          maxLength={6}
          disabled={disabled}
          value={digit}
          aria-label={`Digit ${idx + 1} of 6`}
          onChange={(e) => updateAt(idx, e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !digit && idx > 0) {
              refs.current[idx - 1]?.focus();
            } else if (e.key === "ArrowLeft" && idx > 0) {
              refs.current[idx - 1]?.focus();
            } else if (e.key === "ArrowRight" && idx < 5) {
              refs.current[idx + 1]?.focus();
            }
          }}
          className="border-border-strong bg-surface-deep text-accent-orange focus:border-accent-orange focus:ring-accent-orange/35 h-12 w-full border text-center font-mono text-lg font-semibold outline-none focus:ring-2"
        />
      ))}
    </div>
  );
}
