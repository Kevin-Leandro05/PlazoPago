export type Rol = "ADMIN" | "CIUDADANO";

export interface Usuario {
  id: number;
  documento: string;
  tipo_documento: "DNI" | "RUC";
  nombre: string;
  email: string;
  telefono: string | null;
  rol: Rol;
  intentos_fallidos: number;
  bloqueado_hasta: string | null;
  canal_notificacion: "CORREO" | "SMS" | "AMBOS";
  acepta_notificaciones: boolean;
  creado_en: string;
}
