"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import {
  AlertTriangleIcon,
  ArrowRightIcon,
  CheckIcon,
  ClockIcon,
  EyeIcon,
  EyeOffIcon,
  IdCardIcon,
  ShieldIcon,
  SparklesIcon,
} from "@/components/ui/icons";
import { ApiError, CUENTAS_PRUEBA, login, me } from "@/lib/api";
import type { TipoDocumento } from "@/lib/types";
import { cn } from "@/lib/cn";

const BENEFICIOS = [
  "Consulta centralizada de todas tus deudas pendientes.",
  "Fracciona y programa tus pagos en cuotas.",
  "Recordatorios automáticos antes del vencimiento.",
];

export default function LoginPage() {
  const router = useRouter();
  const [tipo, setTipo] = useState<TipoDocumento>("DNI");
  const [documento, setDocumento] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [lockUntil, setLockUntil] = useState<number | null>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (!lockUntil) return;
    const tick = () => {
      const actual = Date.now();
      setNow(actual);
      if (actual >= lockUntil) setLockUntil(null);
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [lockUntil]);

  const bloqueado = lockUntil !== null && lockUntil > now;
  const restante = bloqueado
    ? Math.max(0, Math.ceil((lockUntil - now) / 1000))
    : 0;

  const countdown = useMemo(() => {
    const minutos = String(Math.floor(restante / 60)).padStart(2, "0");
    const segundos = String(restante % 60).padStart(2, "0");
    return `${minutos}:${segundos}`;
  }, [restante]);

  function elegirTipo(nuevo: TipoDocumento) {
    setTipo(nuevo);
    setDocumento((actual) => actual.slice(0, nuevo === "DNI" ? 8 : 11));
    setError(null);
  }

  function usarCuenta(cuenta: (typeof CUENTAS_PRUEBA)[number]) {
    setTipo(cuenta.documento.length === 8 ? "DNI" : "RUC");
    setDocumento(cuenta.documento);
    setPassword(cuenta.password);
    setError(null);
    setLockUntil(null);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const doc = documento.trim();
    const esperado = tipo === "DNI" ? 8 : 11;
    if (doc.length !== esperado) {
      setError(`El ${tipo} debe tener ${esperado} dígitos.`);
      return;
    }
    if (!password) {
      setError("Ingresa tu contraseña.");
      return;
    }

    setLoading(true);
    try {
      await login(doc, password);
      const usuario = await me();
      router.push(usuario.rol === "ADMIN" ? "/admin" : "/debts");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.code === "LOCKED" && err.lockedUntil) {
          const hasta = new Date(err.lockedUntil).getTime();
          setLockUntil(hasta);
          setNow(Date.now());
        }
      } else {
        setError("Ocurrió un error inesperado. Intenta nuevamente.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-bg min-h-screen">
      <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-4 py-6 sm:px-6 sm:py-8 lg:px-12">
        <header className="flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-2xl font-bold tracking-tight">
              <span className="text-slate-900 dark:text-slate-100">Plazo</span>
              <span className="text-accent">Pago</span>
            </span>
            <span className="text-[11px] font-semibold tracking-wider text-muted uppercase sm:text-xs">
              Tributos al día
            </span>
          </div>
          <ThemeToggle />
        </header>

        <main className="grid flex-1 items-center gap-10 py-8 lg:grid-cols-2 lg:gap-16 lg:py-10">
          <section className="hidden lg:flex lg:flex-col">
            <div className="animate-fade-up max-w-lg">
              <span className="inline-flex items-center gap-2 rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent">
                <SparklesIcon className="size-3.5" />
                Una sola plataforma
              </span>
              <h1 className="mt-5 text-3xl leading-tight font-bold tracking-tight sm:text-4xl">
                Tus tributos, en un solo lugar.
              </h1>
              <p className="mt-4 text-[15px] leading-relaxed text-muted">
                Consulta y paga tus obligaciones con SUNAT, SAT y
                municipalidades desde un panel único, seguro y siempre
                disponible.
              </p>
              <ul className="mt-8 space-y-4">
                {BENEFICIOS.map((beneficio) => (
                  <li key={beneficio} className="flex items-start gap-3">
                    <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
                      <CheckIcon className="size-3" strokeWidth={2.5} />
                    </span>
                    <span className="text-sm text-foreground/90">
                      {beneficio}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-12 text-sm text-muted">
                Hecho para contribuyentes del Perú.
              </p>
            </div>
          </section>

          <section className="flex justify-center lg:justify-end">
            <Card className="animate-fade-up w-full max-w-md p-5 sm:p-8">
              <div className="text-center">
                <span className="text-2xl font-bold tracking-tight">
                  <span className="text-slate-900 dark:text-slate-100">
                    Plazo
                  </span>
                  <span className="text-accent">Pago</span>
                </span>
                <p className="mt-1 text-sm text-muted">
                  Accede a tu panel de contribuyente
                </p>
              </div>

              {bloqueado ? (
                <div className="animate-fade-in mt-5 flex items-start gap-2.5 rounded-control border border-dashed border-warning/50 bg-warning-soft px-3.5 py-3 text-sm text-warning">
                  <AlertTriangleIcon className="mt-0.5 size-4 shrink-0" />
                  <div className="flex-1">
                    <p className="font-semibold">
                      Cuenta bloqueada temporalmente
                    </p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-1 text-warning/90">
                      <ClockIcon className="size-3.5" />
                      Podrás intentar de nuevo en
                      <span className="font-mono font-semibold tabular-nums">
                        {countdown}
                      </span>
                      ·
                      <Link
                        href="/recuperar"
                        className="font-medium underline underline-offset-2"
                      >
                        Recuperar contraseña
                      </Link>
                    </p>
                  </div>
                </div>
              ) : null}

              <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
                <div className="grid grid-cols-2 gap-1 rounded-xl bg-surface p-1">
                  {(["DNI", "RUC"] as const).map((opcion) => (
                    <button
                      key={opcion}
                      type="button"
                      data-cy={`tipo-${opcion.toLowerCase()}`}
                      onClick={() => elegirTipo(opcion)}
                      className={cn(
                        "h-9 rounded-lg text-sm font-medium transition-colors",
                        tipo === opcion
                          ? "bg-accent text-white shadow-sm"
                          : "bg-card text-muted hover:text-foreground",
                      )}
                    >
                      {opcion}
                    </button>
                  ))}
                </div>

                <Input
                  label={tipo}
                  data-cy="input-documento"
                  inputMode="numeric"
                  autoComplete="username"
                  placeholder={
                    tipo === "DNI" ? "8 dígitos" : "11 dígitos"
                  }
                  maxLength={tipo === "DNI" ? 8 : 11}
                  value={documento}
                  disabled={bloqueado}
                  trailing={
                    <span className="flex size-9 items-center justify-center text-muted">
                      <IdCardIcon className="size-[18px]" />
                    </span>
                  }
                  onChange={(event) =>
                    setDocumento(
                      event.target.value.replace(/\D/g, "").slice(0, tipo === "DNI" ? 8 : 11),
                    )
                  }
                />

                <Input
                  label="Contraseña"
                  data-cy="input-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Tu contraseña"
                  value={password}
                  disabled={bloqueado}
                  onChange={(event) => setPassword(event.target.value)}
                  trailing={
                    <button
                      type="button"
                      onClick={() => setShowPassword((valor) => !valor)}
                      aria-label={
                        showPassword
                          ? "Ocultar contraseña"
                          : "Mostrar contraseña"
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
                  <div
                    data-cy="login-error"
                    className="animate-fade-in flex items-start gap-2 rounded-control border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-sm text-danger"
                  >
                    <AlertTriangleIcon className="mt-0.5 size-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                ) : null}

                <Button
                  type="submit"
                  data-cy="btn-login"
                  size="lg"
                  fullWidth
                  loading={loading}
                  disabled={bloqueado}
                  className={cn(
                    bloqueado &&
                      "bg-slate-300 text-slate-500 hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-400",
                  )}
                >
                  {bloqueado ? "Bloqueado temporalmente" : "Ingresar"}
                  {!bloqueado && !loading ? (
                    <ArrowRightIcon className="size-4" />
                  ) : null}
                </Button>
              </form>

              <div className="mt-4 flex items-center justify-between text-sm">
                <Link
                  href="/recuperar"
                  className="font-medium text-accent transition-colors hover:text-accent-hover"
                >
                  ¿Olvidaste tu contraseña?
                </Link>
                <Link
                  href="/register"
                  className="font-medium text-accent transition-colors hover:text-accent-hover"
                >
                  Regístrate
                </Link>
              </div>

              <div className="mt-6 rounded-control border border-dashed border-accent/40 bg-accent-soft p-3">
                <p className="text-[11px] font-semibold tracking-wider text-accent uppercase">
                  Cuentas de prueba
                </p>
                <div className="mt-2 space-y-1">
                  {CUENTAS_PRUEBA.map((cuenta) => (
                    <button
                      key={cuenta.documento}
                      type="button"
                      data-cy="cuenta-prueba"
                      onClick={() => usarCuenta(cuenta)}
                      className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-card/70"
                    >
                      <span className="flex-1">
                        <span className="block text-xs font-medium text-foreground">
                          {cuenta.rol}
                        </span>
                        <span className="block font-mono text-[11px] text-muted">
                          {cuenta.documento} · {cuenta.password}
                        </span>
                      </span>
                      <span className="text-[11px] font-semibold text-accent">
                        Usar
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <p className="mt-5 flex items-center justify-center gap-1.5 text-center text-[11px] text-muted">
                <ShieldIcon className="size-3.5" />
                Sesión cifrada · se cierra tras 15 minutos de inactividad
              </p>
            </Card>
          </section>
        </main>
      </div>
    </div>
  );
}