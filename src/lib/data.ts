import { listarUsuarios } from "@/lib/api";
import {
  SEED_CUOTAS,
  SEED_DEUDAS,
  SEED_ENTIDADES,
  SEED_FRACCIONAMIENTOS,
  SEED_LOGS,
  SEED_PAGOS,
} from "@/lib/seed";
import type { Deuda, EstadoDeuda } from "@/lib/types";
import { formatearMonto } from "@/lib/format";

const ETIQUETA_ESTADO: Record<EstadoDeuda, string> = {
  PENDIENTE: "Pendiente",
  FRACCIONADO: "Fraccionado",
  PAGADA: "Pagada",
};

export function nombreEntidad(entidadId: number): string {
  return (
    SEED_ENTIDADES.find((entidad) => entidad.id === entidadId)?.nombre ??
    "Entidad"
  );
}

export interface DeudaDetalle extends Deuda {
  entidad: string;
  etiquetaEstado: string;
}

export function cuotasDeDeuda(deudaId: number) {
  const fraccionamiento = SEED_FRACCIONAMIENTOS.find(
    (item) => item.deuda_id === deudaId,
  );
  if (!fraccionamiento) return [];
  return SEED_CUOTAS.filter(
    (cuota) => cuota.fraccionamiento_id === fraccionamiento.id,
  );
}

export function deudasDeUsuario(usuarioId: number): DeudaDetalle[] {
  return SEED_DEUDAS.filter((deuda) => deuda.usuario_id === usuarioId).map(
    (deuda) => ({
      ...deuda,
      entidad: nombreEntidad(deuda.entidad_id),
      etiquetaEstado: ETIQUETA_ESTADO[deuda.estado],
    }),
  );
}

export function resumenDeudasUsuario(usuarioId: number) {
  const deudas = SEED_DEUDAS.filter((deuda) => deuda.usuario_id === usuarioId);

  const pendienteDirecto = deudas
    .filter((deuda) => deuda.estado === "PENDIENTE")
    .reduce((acc, deuda) => acc + deuda.monto, 0);

  const deudasFraccionadas = deudas.filter(
    (deuda) => deuda.estado === "FRACCIONADO",
  );
  const fraccionamientoIds = SEED_FRACCIONAMIENTOS.filter((fraccionamiento) =>
    deudasFraccionadas.some((deuda) => deuda.id === fraccionamiento.deuda_id),
  ).map((fraccionamiento) => fraccionamiento.id);

  const cuotasPendientes = SEED_CUOTAS.filter(
    (cuota) =>
      fraccionamientoIds.includes(cuota.fraccionamiento_id) &&
      cuota.estado !== "PAGADA",
  );

  const pendienteFraccionado = cuotasPendientes.reduce(
    (acc, cuota) => acc + cuota.monto,
    0,
  );

  return {
    total: pendienteDirecto + pendienteFraccionado,
    pendienteDirecto,
    pendienteFraccionado,
    activas: deudas.filter((deuda) => deuda.estado !== "PAGADA").length,
    cuotasPendientes: cuotasPendientes.length,
  };
}

export function resumenAdmin() {
  const usuarios = listarUsuarios();
  const ciudadanos = usuarios.filter((usuario) => usuario.rol === "CIUDADANO");
  const administradores = usuarios.filter(
    (usuario) => usuario.rol === "ADMIN",
  );

  const pendientes = SEED_DEUDAS.filter(
    (deuda) => deuda.estado === "PENDIENTE",
  );
  const montoPendiente = pendientes.reduce(
    (acc, deuda) => acc + deuda.monto,
    0,
  );

  const aprobados = SEED_PAGOS.filter((pago) => pago.estado === "APROBADO");
  const recaudadoTotal = aprobados.reduce((acc, pago) => acc + pago.monto, 0);

  const ahora = new Date();
  const recaudadoMes = aprobados
    .filter((pago) => {
      const fecha = new Date(pago.fecha);
      return (
        fecha.getFullYear() === ahora.getFullYear() &&
        fecha.getMonth() === ahora.getMonth()
      );
    })
    .reduce((acc, pago) => acc + pago.monto, 0);

  return {
    usuarios: usuarios.length,
    ciudadanos: ciudadanos.length,
    admins: administradores.length,
    deudasPendientes: pendientes.length,
    montoPendiente,
    pagosAprobados: aprobados.length,
    recaudadoTotal,
    recaudadoMes,
  };
}

export interface Actividad {
  id: string;
  titulo: string;
  detalle: string;
  fecha: string;
  etiqueta: string;
  variant: "indigo" | "green" | "red" | "amber" | "slate";
}

function nombreDeUsuario(usuarioId: number | null): string {
  if (usuarioId === null) return "Sistema";
  return (
    listarUsuarios().find((usuario) => usuario.id === usuarioId)?.nombre ??
    "Usuario"
  );
}

export function actividadReciente(limite = 6): Actividad[] {
  const pagos: Actividad[] = SEED_PAGOS.map((pago) => ({
    id: `pago-${pago.id}`,
    titulo: `Pago ${pago.estado.toLowerCase()} · ${formatearMonto(pago.monto)}`,
    detalle: `${nombreDeUsuario(pago.usuario_id)} · ${pago.referencia_unica}`,
    fecha: pago.fecha,
    etiqueta: pago.estado,
    variant:
      pago.estado === "APROBADO"
        ? "green"
        : pago.estado === "RECHAZADO"
          ? "red"
          : "amber",
  }));

  const logs: Actividad[] = SEED_LOGS.map((log) => ({
    id: `log-${log.id}`,
    titulo: log.evento.replace(/_/g, " ").toLowerCase(),
    detalle: `${nombreDeUsuario(log.usuario_id)} · ${log.detalle ?? ""}`.trim(),
    fecha: log.fecha,
    etiqueta: "Auditoría",
    variant: "slate",
  }));

  return [...pagos, ...logs]
    .sort((a, b) => b.fecha.localeCompare(a.fecha))
    .slice(0, limite);
}
