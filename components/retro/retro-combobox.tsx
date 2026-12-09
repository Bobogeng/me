"use client";

import { useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Combobox } from "@base-ui/react/combobox";
import { Search, X } from "lucide-react";
import { RetroCheckIcon } from "@/components/icons/retro-ui-icons";
import type { RetroSelectOption } from "@/components/retro/retro-form-controls";
import { cn } from "@/lib/utils";

const CREATE_PREFIX = "__create__:";

function matchesRetroOption(option: RetroSelectOption, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  if (option.value.startsWith(CREATE_PREFIX)) return true;
  return (
    option.label.toLowerCase().includes(q) ||
    option.value.toLowerCase().includes(q) ||
    (option.meta ? option.meta.toLowerCase().includes(q) : false)
  );
}

export interface RetroComboboxProps {
  id?: string;
  label?: string;
  required?: boolean;
  value: string;
  onValueChange: (value: string) => void;
  options: readonly RetroSelectOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  disabled?: boolean;
  clearable?: boolean;
  className?: string;
  triggerClassName?: string;
  menuTitle?: string;
  ariaLabel?: string;
}

/**
 * Searchable single-select Amber CRT Combobox powered by @base-ui/react/combobox.
 * Uses Base UI's trigger + popup-input pattern so the closed state matches RetroSelect
 * identically while opening directly into a keyboard-navigable searchable listbox.
 */
export function RetroCombobox({
  id,
  label,
  required,
  value,
  onValueChange,
  options,
  placeholder = "Select option",
  searchPlaceholder = "Type to filter...",
  emptyText = "No matching options",
  disabled = false,
  clearable = false,
  className,
  triggerClassName,
  menuTitle = "COMBOBOX // SEARCH",
  ariaLabel,
}: RetroComboboxProps): React.JSX.Element {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) ?? null,
    [options, value]
  );

  const matchedCount = useMemo(
    () => options.filter((opt) => matchesRetroOption(opt, query)).length,
    [options, query]
  );

  return (
    <div className={cn("flex flex-col", className)} data-combobox="single">
      {label ? (
        <label
          htmlFor={fieldId}
          className="text-muted-foreground mb-1.5 block font-mono text-[11px] uppercase"
        >
          {label} {required ? <span className="text-accent-orange">*</span> : null}
        </label>
      ) : null}

      <Combobox.Root<RetroSelectOption>
        items={options}
        value={selectedOption}
        onValueChange={(next) => {
          if (next) {
            onValueChange(next.value);
          } else if (clearable) {
            onValueChange("");
          }
        }}
        inputValue={query}
        onInputValueChange={(nextQuery, details) => {
          if (details.reason === "item-press") {
            setQuery("");
            return;
          }
          setQuery(nextQuery);
        }}
        onOpenChange={(open) => {
          if (!open) setQuery("");
        }}
        filter={matchesRetroOption}
        itemToStringLabel={(item) => item.label}
        itemToStringValue={(item) => item.value}
        isItemEqualToValue={(item, val) => item.value === val.value}
        autoHighlight
        disabled={disabled}
      >
        <div className="relative flex w-full items-center">
          <Combobox.Trigger
            id={fieldId}
            aria-label={ariaLabel ?? label ?? placeholder}
            data-combobox-trigger="true"
            className={cn(
              "border-border-strong bg-card text-foreground hover:border-accent-orange/70 focus-visible:border-accent-orange focus-visible:ring-accent-orange/35 data-[popup-open]:border-accent-orange group inline-flex h-10 w-full cursor-pointer items-center justify-between gap-2.5 border px-3 text-left text-sm transition-colors outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50",
              clearable && value && "pr-12",
              triggerClassName
            )}
          >
            <span className="flex min-w-0 items-center gap-2">
              <span
                aria-hidden="true"
                className="bg-accent-orange/80 group-data-[popup-open]:bg-accent-orange size-1.5 shrink-0"
              />
              <span
                className={cn(
                  "truncate font-mono text-xs sm:text-[13px]",
                  !selectedOption && "text-muted-foreground"
                )}
              >
                {selectedOption ? selectedOption.label : placeholder}
              </span>
            </span>

            <Combobox.Icon className="text-muted-foreground group-hover:text-accent-orange group-data-[popup-open]:text-accent-orange shrink-0 transition-transform duration-150 group-data-[popup-open]:rotate-180">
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
            </Combobox.Icon>
          </Combobox.Trigger>

          {clearable && value && !disabled ? (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onValueChange("");
              }}
              aria-label={`Clear ${label ?? ariaLabel ?? "selection"}`}
              className="text-muted-foreground hover:text-accent-orange focus-visible:ring-accent-orange absolute right-8 inline-flex size-6 cursor-pointer items-center justify-center transition-colors outline-none focus-visible:ring-2"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <Combobox.Portal>
          <Combobox.Positioner sideOffset={5} align="start" className="z-[95] outline-none">
            <Combobox.Popup
              initialFocus={searchInputRef}
              className="border-accent-orange/60 bg-surface-deep min-w-[max(var(--anchor-width),16rem)] overflow-hidden border shadow-[6px_6px_0px_#060504] outline-none"
            >
              <div
                aria-hidden="true"
                className="border-border retro-hatch-header text-muted-foreground flex items-center justify-between border-b px-3 py-1.5 font-mono text-[9.5px] tracking-[0.08em] uppercase"
              >
                <span>{menuTitle}</span>
                <span className="tabular-nums">
                  [{String(matchedCount).padStart(2, "0")} /{" "}
                  {String(options.length).padStart(2, "0")}]
                </span>
              </div>

              <div className="border-border bg-card/80 flex items-center gap-2 border-b px-2.5 py-2">
                <Search className="text-accent-orange/80 size-3.5 shrink-0" aria-hidden="true" />
                <Combobox.Input
                  ref={searchInputRef}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  className="text-foreground placeholder:text-muted-foreground w-full bg-transparent font-mono text-xs outline-none"
                />
                {query ? (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      searchInputRef.current?.focus();
                    }}
                    aria-label="Clear search query"
                    className="text-muted-foreground hover:text-foreground cursor-pointer p-0.5"
                  >
                    <X className="size-3" aria-hidden="true" />
                  </button>
                ) : null}
              </div>

              <Combobox.Status className="sr-only">
                {matchedCount === 0
                  ? emptyText
                  : `${matchedCount} ${matchedCount === 1 ? "option" : "options"} available`}
              </Combobox.Status>

              <Combobox.Empty className="text-muted-foreground px-3 py-5 text-center font-mono text-xs empty:hidden">
                {emptyText}
              </Combobox.Empty>

              <Combobox.List className="max-h-60 overflow-y-auto py-1 empty:hidden">
                {(opt: RetroSelectOption) => (
                  <Combobox.Item
                    key={opt.value}
                    value={opt}
                    className="text-text-secondary data-[highlighted]:bg-accent-orange/15 data-[highlighted]:text-foreground data-[selected]:text-foreground relative flex cursor-pointer items-center justify-between gap-3 px-3 py-2 font-mono text-xs transition-colors outline-none select-none"
                  >
                    <span
                      aria-hidden="true"
                      className="bg-accent-orange absolute inset-y-0 left-0 w-0.5 opacity-0 transition-opacity in-data-[highlighted]:opacity-100 in-data-[selected]:opacity-100"
                    />

                    <span className="flex min-w-0 items-center gap-2">
                      <span className="truncate">{opt.label}</span>
                      {opt.meta ? (
                        <span className="text-muted-foreground text-[10px] uppercase">
                          {opt.meta}
                        </span>
                      ) : null}
                    </span>

                    <Combobox.ItemIndicator className="text-accent-orange shrink-0">
                      <RetroCheckIcon className="size-3.5" />
                    </Combobox.ItemIndicator>
                  </Combobox.Item>
                )}
              </Combobox.List>
            </Combobox.Popup>
          </Combobox.Positioner>
        </Combobox.Portal>
      </Combobox.Root>
    </div>
  );
}

export interface RetroMultiComboboxProps {
  id?: string;
  label?: string;
  required?: boolean;
  values: readonly string[];
  onValuesChange: (values: string[]) => void;
  suggestions: readonly RetroSelectOption[];
  creatable?: boolean;
  maxItems?: number;
  placeholder?: string;
  emptyText?: string;
  disabled?: boolean;
  className?: string;
  menuTitle?: string;
  ariaLabel?: string;
}

/**
 * Multi-value Amber CRT Combobox with tag chips, instant search, keyboard backspace
 * chip removal, and optional creatable custom tags (Enter or comma).
 */
export function RetroMultiCombobox({
  id,
  label,
  required,
  values,
  onValuesChange,
  suggestions,
  creatable = true,
  maxItems = 16,
  placeholder = "Search or add tags...",
  emptyText = "No matching tags",
  disabled = false,
  className,
  menuTitle = "MULTI-TAG // SELECT",
  ariaLabel,
}: RetroMultiComboboxProps): React.JSX.Element {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const chipsContainerRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");

  const trimmedQuery = query.trim();

  const baseOptions = useMemo<RetroSelectOption[]>(() => {
    const map = new Map<string, RetroSelectOption>();
    for (const opt of suggestions) {
      const key = opt.value.toLowerCase();
      if (!map.has(key)) map.set(key, opt);
    }
    for (const val of values) {
      const key = val.toLowerCase();
      if (!map.has(key)) {
        map.set(key, { value: val, label: val });
      }
    }
    return Array.from(map.values());
  }, [suggestions, values]);

  const canCreateQuery = useMemo(() => {
    if (!creatable || !trimmedQuery) return false;
    if (values.length >= maxItems) return false;
    const lower = trimmedQuery.toLowerCase();
    return !baseOptions.some(
      (opt) => opt.value.toLowerCase() === lower || opt.label.toLowerCase() === lower
    );
  }, [baseOptions, creatable, maxItems, trimmedQuery, values.length]);

  const allItems = useMemo<RetroSelectOption[]>(() => {
    if (!canCreateQuery) return baseOptions;
    return [
      ...baseOptions,
      {
        value: `${CREATE_PREFIX}${trimmedQuery}`,
        label: `+ Add "${trimmedQuery}"`,
        meta: "NEW",
      },
    ];
  }, [baseOptions, canCreateQuery, trimmedQuery]);

  const selectedOptions = useMemo<RetroSelectOption[]>(() => {
    return values.map((val) => {
      const existing = baseOptions.find((o) => o.value.toLowerCase() === val.toLowerCase());
      return existing ?? { value: val, label: val };
    });
  }, [baseOptions, values]);

  const matchedCount = useMemo(
    () => allItems.filter((opt) => matchesRetroOption(opt, query)).length,
    [allItems, query]
  );

  const commitUniqueValues = (nextRaw: readonly string[]) => {
    const seen = new Set<string>();
    const deduped: string[] = [];
    for (const raw of nextRaw) {
      const clean = raw.startsWith(CREATE_PREFIX)
        ? raw.slice(CREATE_PREFIX.length).trim()
        : raw.trim();
      if (!clean) continue;
      const key = clean.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      deduped.push(clean);
      if (deduped.length >= maxItems) break;
    }
    onValuesChange(deduped);
  };

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "," && creatable && trimmedQuery) {
      event.preventDefault();
      commitUniqueValues([...values, trimmedQuery]);
      setQuery("");
      return;
    }
    if (event.key === "Enter" && creatable && canCreateQuery) {
      // Allow Combobox item selection if user highlighted an existing item; otherwise add custom tag
      const hasExistingMatch = baseOptions.some((o) => matchesRetroOption(o, trimmedQuery));
      if (!hasExistingMatch) {
        event.preventDefault();
        commitUniqueValues([...values, trimmedQuery]);
        setQuery("");
      }
    }
  };

  return (
    <div className={cn("flex flex-col", className)} data-combobox="multi">
      {label ? (
        <label
          htmlFor={fieldId}
          className="text-muted-foreground mb-1.5 flex items-center justify-between font-mono text-[11px] uppercase"
        >
          <span>
            {label} {required ? <span className="text-accent-orange">*</span> : null}
          </span>
          <span className="text-muted-foreground/80 text-[10px] tabular-nums">
            [{values.length}/{maxItems}]
          </span>
        </label>
      ) : null}

      <Combobox.Root<RetroSelectOption, true>
        multiple
        items={allItems}
        value={selectedOptions}
        onValueChange={(nextSelected) => {
          commitUniqueValues(nextSelected.map((opt) => opt.value));
          setQuery("");
        }}
        inputValue={query}
        onInputValueChange={(nextQuery) => setQuery(nextQuery)}
        filter={matchesRetroOption}
        itemToStringLabel={(item) => item.label}
        itemToStringValue={(item) => item.value}
        isItemEqualToValue={(item, val) => item.value.toLowerCase() === val.value.toLowerCase()}
        autoHighlight
        disabled={disabled}
      >
        <Combobox.Chips
          ref={chipsContainerRef}
          className={cn(
            "border-border-strong bg-card focus-within:border-accent-orange focus-within:ring-accent-orange/35 flex min-h-10 w-full flex-wrap items-center gap-1.5 border px-2.5 py-1.5 transition-colors focus-within:ring-2",
            disabled && "cursor-not-allowed opacity-50"
          )}
        >
          {selectedOptions.map((chip) => (
            <Combobox.Chip
              key={chip.value}
              className="border-accent-orange/45 bg-surface-deep text-foreground inline-flex items-center gap-1.5 border px-2 py-0.5 font-mono text-[11px]"
            >
              <span className="max-w-[14rem] truncate">{chip.label}</span>
              <Combobox.ChipRemove
                aria-label={`Remove ${chip.label}`}
                className="text-muted-foreground hover:text-accent-orange focus-visible:ring-accent-orange inline-flex cursor-pointer items-center justify-center outline-none focus-visible:ring-1"
              >
                <X className="size-3" aria-hidden="true" />
              </Combobox.ChipRemove>
            </Combobox.Chip>
          ))}

          <Combobox.Input
            id={fieldId}
            placeholder={values.length === 0 ? placeholder : "Add..."}
            aria-label={ariaLabel ?? label ?? placeholder}
            onKeyDown={handleInputKeyDown}
            disabled={disabled || values.length >= maxItems}
            className="text-foreground placeholder:text-muted-foreground min-w-[7rem] flex-1 bg-transparent py-0.5 font-mono text-xs outline-none"
          />

          {values.length > 0 && !disabled ? (
            <button
              type="button"
              onClick={() => onValuesChange([])}
              aria-label={`Clear all ${label ?? "tags"}`}
              className="text-muted-foreground hover:text-accent-orange ml-auto cursor-pointer px-1 font-mono text-[10px] uppercase"
            >
              CLEAR
            </button>
          ) : null}
        </Combobox.Chips>

        <Combobox.Portal>
          <Combobox.Positioner
            anchor={chipsContainerRef}
            sideOffset={5}
            align="start"
            className="z-[95] outline-none"
          >
            <Combobox.Popup className="border-accent-orange/60 bg-surface-deep min-w-[var(--anchor-width)] overflow-hidden border shadow-[6px_6px_0px_#060504] outline-none">
              <div
                aria-hidden="true"
                className="border-border retro-hatch-header text-muted-foreground flex items-center justify-between border-b px-3 py-1.5 font-mono text-[9.5px] tracking-[0.08em] uppercase"
              >
                <span>{menuTitle}</span>
                <span className="tabular-nums">
                  {creatable ? "ENTER / COMMA TO ADD · " : ""}[
                  {String(matchedCount).padStart(2, "0")}]
                </span>
              </div>

              <Combobox.Status className="sr-only">
                {matchedCount === 0
                  ? emptyText
                  : `${matchedCount} ${matchedCount === 1 ? "option" : "options"} available`}
              </Combobox.Status>

              <Combobox.Empty className="text-muted-foreground px-3 py-4 text-center font-mono text-xs empty:hidden">
                {emptyText}
              </Combobox.Empty>

              <Combobox.List className="max-h-56 overflow-y-auto py-1 empty:hidden">
                {(opt: RetroSelectOption) => (
                  <Combobox.Item
                    key={opt.value}
                    value={opt}
                    className="text-text-secondary data-[highlighted]:bg-accent-orange/15 data-[highlighted]:text-foreground data-[selected]:text-foreground relative flex cursor-pointer items-center justify-between gap-3 px-3 py-2 font-mono text-xs transition-colors outline-none select-none"
                  >
                    <span
                      aria-hidden="true"
                      className="bg-accent-orange absolute inset-y-0 left-0 w-0.5 opacity-0 transition-opacity in-data-[highlighted]:opacity-100 in-data-[selected]:opacity-100"
                    />

                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className={cn(
                          "truncate",
                          opt.value.startsWith(CREATE_PREFIX) && "text-accent-orange font-semibold"
                        )}
                      >
                        {opt.label}
                      </span>
                      {opt.meta ? (
                        <span className="text-muted-foreground text-[10px] uppercase">
                          {opt.meta}
                        </span>
                      ) : null}
                    </span>

                    <Combobox.ItemIndicator className="text-accent-orange shrink-0">
                      <RetroCheckIcon className="size-3.5" />
                    </Combobox.ItemIndicator>
                  </Combobox.Item>
                )}
              </Combobox.List>
            </Combobox.Popup>
          </Combobox.Positioner>
        </Combobox.Portal>
      </Combobox.Root>
    </div>
  );
}
