import { TechIcon } from "@/components/icons/tech-icons";
import { cn } from "@/lib/utils";

interface TechTagProps {
  label: string;
  size?: "sm" | "md";
  className?: string;
}

export function TechTag({ label, size = "md", className }: TechTagProps): React.JSX.Element {
  return (
    <span
      className={cn(
        "group/tag border-border bg-surface-deep text-text-secondary hover:border-border-strong hover:text-foreground inline-flex items-center gap-1.5 rounded-sm border font-mono transition-colors duration-150",
        size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs",
        className
      )}
    >
      <TechIcon
        name={label}
        className={cn(
          "text-foreground/85 group-hover/tag:text-accent-orange shrink-0 transition-colors duration-150",
          size === "sm" ? "h-3 w-3" : "h-3.5 w-3.5"
        )}
      />
      <span>{label}</span>
    </span>
  );
}
