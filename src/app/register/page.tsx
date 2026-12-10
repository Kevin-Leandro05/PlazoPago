"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  CheckIcon,
  ClockIcon,
  EyeIcon,
  EyeOffIcon,
  SearchIcon,
  ShieldIcon,
} from "@/components/ui/icons";
import { ApiError, lookup, register } from "@/lib/api";
import type { TipoDocumento } from "@/lib/types";

const POLITICAS = [
  "Tus datos se validan con RENIEC y SUNAT.",
  "Nunca compartimos tu información sin tu permiso.",
  "Puedes eliminar tu cuenta cuando quieras.",
];

export default function RegisterPage() {
  const router = useRouter();
  const [documento, setDocumento] = useState("");
  const [nombre, setNombre] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [looked, setLooked] = useState(false);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const tipo: TipoDocumento = documento.length === 11 ? "RUC" : "DNI";

  function cambiarDocumento(valor: string) {
    const limpio = valor.replace(/\D/g, "").slice(0, 11);
    setDocumento(limpio);
    setNombre("");
    setLooked(false);
    setError(null);
  }

  async function handleBuscar() {
    setError(null);
    const doc = documento.trim();
    if (doc.length !== 8 && doc.length !== 11) {
      setError("Ingresa un DNI (8 dígitos) o un RUC (11 dígitos).");
      return;
    }

    setLookupLoading(true);
    try {
      const resultado = await lookup(doc);
      setNombre(resultado.nombre);
      setLooked(true);
    } catch {
      setNombre("");
      setLooked(false);
      setError("No pudimos verificar tu documento. Intenta nuevamente.");
    } finally {
      setLookupLoading(false);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!looked || !nombre) {
      setError("Primero verifica tu documento con el botón Buscar.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Ingresa un correo electrónico válido.");
      return;
    }
    if (password.length < 8) {
      setError("La contraseña debe tener al menos 8 caracteres.");
      return;
    }

    setSubmitLoading(true);
    try {
      await register({
        documento: documento.trim(),
        tipo_documento: tipo,
        nombre,
        email: email.trim(),
        password,
        acepta_notificaciones: true,
      });
      router.push("/login?registrado=1");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "No pudimos crear tu cuenta. Intenta nuevamente.",
      );
    } finally {
      setSubmitLoading(false);
    }
  }

  return (
    <div className="auth-bg relative min-h-screen">
      <ThemeToggle className="absolute top-4 right-4 z-10 sm:top-6 sm:right-6" />

      <div className="mx-auto grid min-h-screen w-full max-w-6xl items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-10">
        <aside className="hidden lg:flex lg:h-[80vh] lg:flex-col">
          <span className="text-2xl font-bold tracking-tight">
            <span className="text-slate-900 dark:text-slate-100">Plazo</span>
            <span className="text-accent">Pago</span>
          </span>

          <div className="my-auto max-w-md py-10">
            <h1 className="text-3xl leading-tight font-bold tracking-tight">
              Crea tu cuenta en minutos.
            </h1>
            <p className="mt-4 text-[15px] leading-relaxed text-muted">
              Regístrate una sola vez y accede a todas tus obligaciones
              tributarias en un mismo lugar.
            </p>
            <ul className="mt-8 space-y-4">
              {POLITICAS.map((politica) => (
                <li key={politica} className="flex items-start gap-3">
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
                    <CheckIcon className="size-3" strokeWidth={2.5} />
                  </span>
                  <span className="text-sm text-foreground/90">
                    {politica}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <p className="flex items-center gap-2 text-xs text-muted">
            <ShieldIcon className="size-4" />
            Conexión segura y cifrada.
          </p>
        </aside>

        <section className="flex justify-center p-3 sm:p-8">
          <Card className="animate-fade-up w-full max-w-md p-5 sm:p-8">
            <div className="text-center lg:hidden">
              <span className="text-2xl font-bold tracking-tight">
                <span className="text-slate-900 dark:text-slate-100">
                  Plazo
                </span>
                <span className="text-accent">Pago</span>
              </span>
            </div>

            <div className="mt-4 text-center lg:mt-0 lg:text-left">
              <h2 className="text-xl font-bold tracking-tight">Crear cuenta</h2>
              <p className="mt-1 text-sm text-muted">
                Verifica tu documento y completa tus datos.
              </p>
            </div>

            <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
              <div>
                <label
                  htmlFor="documento"
                  className="mb-1.5 block text-[13px] font-medium text-muted"
                >
                  DNI o RUC
                </label>
                <div className="flex flex-col gap-2 min-[360px]:flex-row">
                  <div className="flex-1">
                    <Input
                      id="documento"
                      inputMode="numeric"
                      autoComplete="off"
                      placeholder="8 u 11 dígitos"
                      maxLength={11}
                      value={documento}
                      onChange={(event) =>
                        cambiarDocumento(event.target.value)
                      }
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    loading={lookupLoading}
                    disabled={lookupLoading || documento.length === 0}
                    onClick={handleBuscar}
                    className="w-full shrink-0 min-[360px]:w-auto"
                  >
                    {!lookupLoading ? (
                      <SearchIcon className="size-4" />
                    ) : null}
                    Buscar
                  </Button>
                </div>
              </div>

              <div>
                <Input
                  label="Nombre completo"
                  readOnly
                  value={nombre}
                  placeholder="Se autocompleta con RENIEC/SUNAT"
                  className="cursor-not-allowed opacity-70"
                />
                {looked && nombre ? (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-success">
                    <CheckCircleIcon className="size-4" />
                    Datos verificados correctamente
                  </p>
                ) : null}
              </div>

              <Input
                label="Correo electrónico"
                type="email"
                autoComplete="email"
                placeholder="tucorreo@ejemplo.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />

              <Input
                label="Contraseña"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Mínimo 8 caracteres"
                minLength={8}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                trailing={
                  <button
                    type="button"
                    onClick={() => setShowPassword((valor) => !valor)}
                    aria-label={
                      showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
                    }
                    className="flex size-9 items-center justify-center rounded-lg text-muted transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-accent/30 focus-visible:outline-none"
                  >
                    {showPassword ? (
                      <EyeOffIcon className="size-[18px]" />
                    ) : (
                      <EyeIcon className="size-[18px]" />
                    )}
                  </button>
                }
              />

              {error ? (
                <div className="animate-fade-in flex items-start gap-2 rounded-control border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-sm text-danger">
                  <AlertTriangleIcon className="mt-0.5 size-4 shrink-0" />
                  <span>{error}</span>
                </div>
              ) : null}

              <Button
                type="submit"
                size="lg"
                fullWidth
                loading={submitLoading}
                disabled={!looked}
                className={
                  !looked
                    ? "bg-slate-300 text-slate-500 hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-400"
                    : undefined
                }
              >
                Crear cuenta
              </Button>
            </form>

            <div className="mt-5 flex items-center justify-center gap-1.5 text-sm text-muted">
              <ClockIcon className="size-4" />
              ¿Ya tienes cuenta?
              <Link
                href="/login"
                className="font-medium text-accent transition-colors hover:text-accent-hover"
              >
                Inicia sesión
              </Link>
            </div>
          </Card>
        </section>
      </div>
    </div>
  );
}
