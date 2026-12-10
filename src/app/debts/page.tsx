"use client";

import { AppHeader } from "@/components/ui/AppHeader";
import { SessionLoader } from "@/components/ui/SessionLoader";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { useRequireRole } from "@/lib/use-session";
import {
  cuotasDeDeuda,
  deudasDeUsuario,
  resumenDeudasUsuario,
} from "@/lib/data";
import { formatearFecha, formatearMonto } from "@/lib/format";
import type { EstadoDeuda } from "@/lib/types";
import { cn } from "@/lib/cn";
import { CalendarIcon, ReceiptIcon, ShieldIcon } from "@/components/ui/icons";

const VARIANTE_ESTADO: Record<EstadoDeuda, "amber" | "indigo" | "green"> = {
  PENDIENTE: "amber",
  FRACCIONADO: "indigo",
  PAGADA: "green",
};

export default function DebtsPage() {
  const { usuario, autorizado } = useRequireRole("CIUDADANO");

  if (!autorizado || !usuario) return <SessionLoader />;

  const deudas = deudasDeUsuario(usuario.id);
  const resumen = resumenDeudasUsuario(usuario.id);
  const nombreCorto = usuario.nombre.split(" ")[0];
  const proximoVencimiento = deudas
    .filter((deuda) => deuda.estado !== "PAGADA")
    .sort((a, b) => a.fecha_vencimiento.localeCompare(b.fecha_vencimiento))[0];

  return (
    <div className="min-h-screen">
      <AppHeader active="debts" />
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Badge variant="green">Ciudadano</Badge>
              <Badge variant="slate">{usuario.tipo_documento} {usuario.documento}</Badge>
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
              Mis deudas
            </h1>
            <p className="mt-1 text-sm text-muted">
              Hola, {nombreCorto}. Estas son tus obligaciones registradas.
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Card className="p-5 sm:p-6">
            <p className="text-[11px] font-semibold tracking-wider text-muted uppercase">
              Total por pagar
            </p>
            <p className="mt-1 text-3xl font-bold tracking-tight">
              {formatearMonto(resumen.total)}
            </p>
            <p className="mt-1 text-xs text-muted">
              {resumen.activas}{" "}
              {resumen.activas === 1 ? "obligación activa" : "obligaciones activas"}
              {resumen.cuotasPendientes > 0
                ? ` · ${resumen.cuotasPendientes} cuotas pendientes`
                : ""}
            </p>
          </Card>
          <Card className="p-5 sm:p-6">
            <p className="text-[11px] font-semibold tracking-wider text-muted uppercase">
              Próximo vencimiento
            </p>
            {proximoVencimiento ? (
              <>
                <p className="mt-1 text-lg font-semibold tracking-tight">
                  {proximoVencimiento.concepto}
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
                  <CalendarIcon className="size-3.5" />
                  {formatearFecha(proximoVencimiento.fecha_vencimiento)} ·{" "}
                  {proximoVencimiento.entidad}
                </p>
              </>
            ) : (
              <p className="mt-2 text-sm text-success">
                No tienes deudas pendientes.
              </p>
            )}
          </Card>
        </div>

        <div className="mt-6 space-y-4">
          {deudas.length === 0 ? (
            <Card className="flex items-start gap-3 border-dashed p-6">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-success-soft text-success">
                <ReceiptIcon className="size-5" />
              </span>
              <div>
                <h2 className="text-sm font-semibold">
                  Sin deudas registradas
                </h2>
                <p className="mt-1 text-sm text-muted">
                  Cuando tus entidades registren obligaciones, aparecerán aquí.
                </p>
              </div>
            </Card>
          ) : (
            deudas.map((deuda) => {
              const cuotas = cuotasDeDeuda(deuda.id);
              const pendientes = cuotas.filter(
                (cuota) => cuota.estado !== "PAGADA",
              );
              const saldo = pendientes.reduce(
                (acc, cuota) => acc + cuota.monto,
                0,
              );

              return (
                <Card
                  key={deuda.id}
                  hover
                  className={cn(
                    "p-5 sm:p-6",
                    deuda.estado === "PAGADA" && "opacity-70",
                  )}
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={VARIANTE_ESTADO[deuda.estado]}>
                          {deuda.etiquetaEstado}
                        </Badge>
                        <span className="text-xs font-semibold tracking-wider text-muted uppercase">
                          {deuda.entidad}
                        </span>
                      </div>
                      <h2 className="mt-2 text-base font-semibold tracking-tight">
                        {deuda.concepto}
                      </h2>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
                        <CalendarIcon className="size-3.5" />
                        Vence el {formatearFecha(deuda.fecha_vencimiento)}
                      </p>
                      {deuda.estado === "FRACCIONADO" && cuotas.length > 0 ? (
                        <p className="mt-1 text-xs text-muted">
                          {pendientes.length} de {cuotas.length} cuotas
                          pendientes · {formatearMonto(saldo)} restante
                        </p>
                      ) : null}
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold tracking-tight">
                        {formatearMonto(deuda.monto)}
                      </p>
                      {deuda.estado === "PENDIENTE" &&
                      deuda.elegible_fraccionamiento ? (
                        <p className="text-[11px] text-muted">
                          Elegible para fraccionar
                        </p>
                      ) : null}
                    </div>
                  </div>
                </Card>
              );
            })
          )}
        </div>

        <Card className="mt-6 flex items-start gap-3 border-dashed p-5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-success-soft text-success">
            <ShieldIcon className="size-5" />
          </span>
          <div>
            <h2 className="text-sm font-semibold">Pago seguro</h2>
            <p className="mt-1 text-sm text-muted">
              El módulo de pagos y fraccionamientos estará disponible
              próximamente. Tus operaciones se procesarán con cifrado de extremo
              a extremo.
            </p>
          </div>
        </Card>
      </main>
    </div>
  );
}
