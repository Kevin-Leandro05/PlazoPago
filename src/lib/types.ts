export type Rol = "ADMIN" | "CIUDADANO";
export type TipoDocumento = "DNI" | "RUC";
export type CanalNotificacion = "CORREO" | "SMS" | "AMBOS";
export type EstadoDeuda = "PENDIENTE" | "FRACCIONADO" | "PAGADA";
export type EstadoCuota = "PENDIENTE" | "PAGADA" | "VENCIDA";
export type EstadoPago = "APROBADO" | "RECHAZADO" | "PENDIENTE";
export type EstadoFraccionamiento = "ACTIVO" | "COMPLETADO" | "CANCELADO";
export type TipoEntidad = "SUNAT" | "SAT" | "MUNICIPALIDAD" | "OTRO";
export type TipoTarjeta = "CREDITO" | "DEBITO";

export interface Usuario {
  id: number;
  documento: string;
  tipo_documento: TipoDocumento;
  nombre: string;
  email: string;
  telefono: string | null;
  rol: Rol;
  intentos_fallidos: number;
  bloqueado_hasta: string | null;
  canal_notificacion: CanalNotificacion;
  acepta_notificaciones: boolean;
  creado_en: string;
}

export interface LoginResponse {
  usuario: Usuario;
  lockedUntil?: string | null;
}

export interface LookupResponse {
  documento: string;
  tipo_documento: TipoDocumento;
  nombre: string;
}

export interface RegisterPayload {
  documento: string;
  tipo_documento: TipoDocumento;
  nombre: string;
  email: string;
  password: string;
  telefono?: string | null;
  acepta_notificaciones?: boolean;
}

export interface CuentaPrueba {
  rol: string;
  documento: string;
  password: string;
}

export interface Entidad {
  id: number;
  nombre: string;
  tipo: TipoEntidad;
}

export interface Deuda {
  id: number;
  usuario_id: number;
  entidad_id: number;
  concepto: string;
  monto: number;
  fecha_vencimiento: string;
  estado: EstadoDeuda;
  codigo_externo: string | null;
  elegible_fraccionamiento: boolean;
}
