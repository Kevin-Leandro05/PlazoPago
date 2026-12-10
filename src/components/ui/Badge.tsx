import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type Variant = "indigo" | "green" | "red" | "amber" | "slate";

const variantes: Record<Variant, string> = {
  indigo: "bg-accent-soft text-accent",
  green: "bg-success-soft text-success",
  red: "bg-danger-soft text-danger",
  amber: "bg-warning-soft text-warning",
  slate: "bg-surface text-muted",
};

interface BadgeProps {
  variant?: Variant;
  className?: string;
  children: ReactNode;
}

export function Badge({ variant = "slate", className, children }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide",
        variantes[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}
