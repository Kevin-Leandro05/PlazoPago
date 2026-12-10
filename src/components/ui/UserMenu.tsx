"use client";

import { useRouter } from "next/navigation";
import { logout } from "@/lib/api";
import { notifySessionChange, useSession } from "@/lib/use-session";
import { cn } from "@/lib/cn";
import { LogOutIcon } from "./icons";

interface UserMenuProps {
  className?: string;
}

export function UserMenu({ className }: UserMenuProps) {
  const usuario = useSession();
  const router = useRouter();

  if (!usuario) return null;

  const iniciales = usuario.nombre
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0])
    .join("")
    .toUpperCase();

  function handleLogout() {
    logout();
    notifySessionChange();
    router.push("/login");
  }

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div className="hidden text-right sm:block">
        <p className="text-sm leading-tight font-medium">{usuario.nombre}</p>
        <p className="text-[11px] tracking-wide text-muted uppercase">
          {usuario.rol}
        </p>
      </div>
      <div className="flex size-9 items-center justify-center rounded-full bg-accent-soft text-xs font-bold text-accent">
        {iniciales}
      </div>
      <button
        type="button"
        onClick={handleLogout}
        aria-label="Cerrar sesión"
        className="inline-flex size-9 items-center justify-center rounded-control text-muted transition-colors hover:bg-surface hover:text-foreground focus-visible:ring-4 focus-visible:ring-accent/20 focus-visible:outline-none"
      >
        <LogOutIcon className="size-[18px]" />
      </button>
    </div>
  );
}
