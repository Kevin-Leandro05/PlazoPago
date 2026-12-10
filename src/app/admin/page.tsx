"use client";

import { AppHeader } from "@/components/ui/AppHeader";
import { SessionLoader } from "@/components/ui/SessionLoader";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { useRequireRole } from "@/lib/use-session";
import { actividadReciente, resumenAdmin } from "@/lib/data";
import { formatearFechaHora, formatearMonto } from "@/lib/format";
import {
  CheckCircleIcon,
  CreditCardIcon,
  ReceiptIcon,
  UsersIcon,
} from "@/components/ui/icons";

export default function AdminPage() {
  const { usuario, autorizado } = useRequireRole("ADMIN");

  if (!autorizado || !usuario) return <SessionLoader />;

  const resumen = resumenAdmin();
  const actividad = actividadReciente(6);

  const metricas = [
    {
      etiqueta: "Usuarios registrados",
      valor: String(resumen.usuarios),
      detalle: `${resumen.ciudadanos} ciudadanos · ${resumen.admins} admin`,
      icono: UsersIcon,
      variant: "indigo" as const,
    },
    {
      etiqueta: "Deudas pendientes",
      valor: String(resumen.deudasPendientes),
      detalle: `${formatearMonto(resumen.montoPendiente)} por cobrar`,
      icono: ReceiptIcon,
      variant: "amber" as const,
    },
    {
      etiqueta: "Recaudado este mes",
      valor: formatearMonto(resumen.recaudadoMes),
      detalle: `Acumulado ${formatearMonto(resumen.recaudadoTotal)}`,
      icono: CreditCardIcon,
      variant: "green" as const,
    },
    {
      etiqueta: "Pagos aprobados",
      valor: String(resumen.pagosAprobados),
      detalle: "Histórico de la plataforma",
      icono: CheckCircleIcon,
      variant: "indigo" as const,
    },
  ];

  return (
    <div className="min-h-screen">
      <AppHeader active="admin" />
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Badge variant="indigo">Administración</Badge>
              <Badge variant="slate">Datos de prueba (seed SQL)</Badge>
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
              Panel general
            </h1>
            <p className="mt-1 text-sm text-muted">
              Hola, {usuario.nombre}. Resumen calculado desde las tablas del
              sistema.
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {metricas.map((metrica) => {
            const Icono = metrica.icono;
            return (
              <Card key={metrica.etiqueta} hover className="p-5">
                <div className="flex items-center justify-between">
                  <span className="flex size-10 items-center justify-center rounded-control bg-accent-soft text-accent">
                    <Icono className="size-5" />
                  </span>
                </div>
                <p className="mt-4 text-2xl font-bold tracking-tight">
                  {metrica.valor}
                </p>
                <p className="text-sm text-muted">{metrica.etiqueta}</p>
                <p className="mt-2 flex items-center gap-1 text-xs font-medium text-success">
                  {metrica.detalle}
                </p>
              </Card>
            );
          })}
        </div>

        <Card className="mt-6 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">
                Actividad reciente
              </h2>
              <p className="mt-1 text-sm text-muted">
                Pagos y eventos de auditoría registrados en el sistema.
              </p>
            </div>
            <Badge variant="slate">{actividad.length} eventos</Badge>
          </div>
          <div className="mt-4 divide-y divide-card-border">
            {actividad.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center gap-3 py-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium capitalize">
                    {item.titulo}
                  </p>
                  <p className="truncate text-xs text-muted">{item.detalle}</p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant={item.variant}>{item.etiqueta}</Badge>
                  <span className="text-xs whitespace-nowrap text-muted tabular-nums">
                    {formatearFechaHora(item.fecha)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </main>
    </div>
  );
}
