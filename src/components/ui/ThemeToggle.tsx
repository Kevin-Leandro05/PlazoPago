"use client";

import { useLayoutEffect } from "react";
import { applyTheme, resolveTheme, toggleTheme } from "@/lib/theme";
import { cn } from "@/lib/cn";
import { MoonIcon, SunIcon } from "./icons";

interface ThemeToggleProps {
  className?: string;
}

export function ThemeToggle({ className }: ThemeToggleProps) {
  useLayoutEffect(() => {
    applyTheme(resolveTheme());
  }, []);

  return (
    <button
      type="button"
      onClick={() => toggleTheme()}
      aria-label="Cambiar tema"
      className={cn(
        "inline-flex size-10 items-center justify-center rounded-control border border-card-border bg-card text-muted transition-colors hover:bg-surface hover:text-foreground focus-visible:ring-4 focus-visible:ring-accent/20 focus-visible:outline-none",
        className,
      )}
    >
      <MoonIcon className="size-[18px] dark:hidden" />
      <SunIcon className="hidden size-[18px] dark:block" />
    </button>
  );
}
