import { cn } from "@/lib/cn";

interface LogoProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const tamanos = {
  sm: "text-xl",
  md: "text-2xl",
  lg: "text-3xl",
};

export function Logo({ size = "md", className }: LogoProps) {
  return (
    <span
      className={cn("font-bold tracking-tight", tamanos[size], className)}
      aria-label="PlazoPago"
    >
      <span className="text-slate-900 dark:text-slate-100">Plazo</span>
      <span className="text-accent">Pago</span>
    </span>
  );
}
