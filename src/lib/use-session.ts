"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import type { Rol, Usuario } from "@/lib/types";

const SESSION_KEY = "plazopago_session";
const SESSION_EVENT = "plazopago:session";

function subscribeSesion(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(SESSION_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(SESSION_EVENT, callback);
  };
}

function getSesionSnapshot(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(SESSION_KEY);
}

function getServerSnapshot(): string | null {
  return null;
}

function subscribeMontado() {
  return () => {};
}

function getMontadoSnapshot() {
  return true;
}

function getMontadoServerSnapshot() {
  return false;
}

export function useMounted(): boolean {
  return useSyncExternalStore(
    subscribeMontado,
    getMontadoSnapshot,
    getMontadoServerSnapshot,
  );
}

export function useSession(): Usuario | null {
  const raw = useSyncExternalStore(
    subscribeSesion,
    getSesionSnapshot,
    getServerSnapshot,
  );
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Usuario;
  } catch {
    return null;
  }
}

export function notifySessionChange() {
  window.dispatchEvent(new Event(SESSION_EVENT));
}

export function useRequireRole(rol: Rol) {
  const montado = useMounted();
  const usuario = useSession();
  const router = useRouter();
  const destino = rol === "ADMIN" ? "/debts" : "/admin";

  useEffect(() => {
    if (!montado) return;
    if (!usuario) {
      router.replace("/login");
      return;
    }
    if (usuario.rol !== rol) {
      router.replace(destino);
    }
  }, [montado, usuario, router, rol, destino]);

  return { usuario, autorizado: montado && usuario?.rol === rol };
}
