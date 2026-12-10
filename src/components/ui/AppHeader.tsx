"use client";

import Link from "next/link";
import { cn } from "@/lib/cn";
import { useMounted, useSession } from "@/lib/use-session";
import { ThemeToggle } from "./ThemeToggle";
import { UserMenu } from "./UserMenu";

interface AppHeaderProps {
  active?: "debts" | "admin";
}

function navClass(activo: boolean) {
  return cn(
    "rounded-control px-3 py-2 text-sm font-medium transition-colors",
    activo
      ? "bg-accent-soft text-accent"
      : "text-muted hover:bg-surface hover:text-foreground",
  );
}

export function AppHeader({ active }: AppHeaderProps) {
  const montado = useMounted();
  const usuario = useSession();
  const rol = usuario?.rol;

  return (
    <header className="sticky top-0 z-20 border-b border-card-border bg-card/80 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-4 sm:gap-8">
          <Link href="/" className="text-xl font-bold tracking-tight">
            <span className="text-slate-900 dark:text-slate-100">Plazo</span>
            <span className="text-accent">Pago</span>
          </Link>
          {montado ? (
            <nav className="hidden items-center gap-1 sm:flex">
              {rol === "ADMIN" ? (
                <Link href="/admin" className={navClass(active === "admin")}>
                  Panel general
                </Link>
              ) : (
                <Link href="/debts" className={navClass(active === "debts")}>
                  Mis deudas
                </Link>
              )}
            </nav>
          ) : null}
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {!montado ? (
            <span className="h-9 w-24 animate-pulse rounded-full bg-surface" />
          ) : usuario ? (
            <UserMenu />
          ) : (
            <Link
              href="/login"
              className="rounded-control px-3 py-2 text-sm font-medium text-accent transition-colors hover:bg-accent-soft"
            >
              Ingresar
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
