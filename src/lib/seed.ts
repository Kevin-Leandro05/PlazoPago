import type {
  CanalNotificacion,
  Deuda,
  Entidad,
  EstadoCuota,
  EstadoFraccionamiento,
  EstadoPago,
  TipoTarjeta,
  Usuario,
} from "@/lib/types";

export interface Pago {
  id: number;
  usuario_id: number;
  deuda_id: number | null;
  cuota_id: number | null;
  tarjeta_id: number | null;
  monto: number;
  estado: EstadoPago;
  referencia_unica: string;
  codigo_verificacion: string | null;
  fecha: string;
}

export interface Tarjeta {
  id: number;
  usuario_id: number;
  token: string;
  ultimos4: string;
  marca: string;
  activa: boolean;
  tipo: TipoTarjeta;
  consentimiento_en: string;
}

export interface Fraccionamiento {
  id: number;
  deuda_id: number;
  nro_cuotas: number;
  estado: EstadoFraccionamiento;
  creado_en: string;
}

export interface Cuota {
  id: number;
  fraccionamiento_id: number;
  numero: number;
  monto: number;
  fecha_vencimiento: string;
  estado: EstadoCuota;
}

export interface Notificacion {
  id: number;
  usuario_id: number;
  canal: CanalNotificacion;
  tipo: string;
  mensaje: string;
  enviado_en: string;
}

export interface LogAuditoria {
  id: number;
  usuario_id: number | null;
  evento: string;
  detalle: string | null;
  ip: string | null;
  fecha: string;
  recurso: string | null;
}

export const SEED_USUARIOS: Usuario[] = [
  {
    id: 1,
    documento: "72345678",
    tipo_documento: "DNI",
    nombre: "Maria Torres Quispe",
    email: "maria.torres@correo.test",
    telefono: "987654321",
    rol: "CIUDADANO",
    intentos_fallidos: 0,
    bloqueado_hasta: null,
    canal_notificacion: "CORREO",
    acepta_notificaciones: true,
    creado_en: "2026-09-01T12:00:00.000Z",
  },
  {
    id: 2,
    documento: "45678912",
    tipo_documento: "DNI",
    nombre: "Carlos Ramos Diaz",
    email: "carlos.ramos@correo.test",
    telefono: "976543210",
    rol: "CIUDADANO",
    intentos_fallidos: 0,
    bloqueado_hasta: null,
    canal_notificacion: "CORREO",
    acepta_notificaciones: true,
    creado_en: "2026-09-01T12:00:00.000Z",
  },
  {
    id: 3,
    documento: "20123456789",
    tipo_documento: "RUC",
    nombre: "Bodega Los Andes S.A.C.",
    email: "contacto@bodegaandes.test",
    telefono: "965432109",
    rol: "CIUDADANO",
    intentos_fallidos: 0,
    bloqueado_hasta: null,
    canal_notificacion: "CORREO",
    acepta_notificaciones: true,
    creado_en: "2026-09-01T12:00:00.000Z",
  },
  {
    id: 4,
    documento: "40000001",
    tipo_documento: "DNI",
    nombre: "Admin PlazoPago",
    email: "admin@plazopago.test",
    telefono: null,
    rol: "ADMIN",
    intentos_fallidos: 0,
    bloqueado_hasta: null,
    canal_notificacion: "CORREO",
    acepta_notificaciones: true,
    creado_en: "2026-09-01T12:00:00.000Z",
  },
];

export const SEED_ENTIDADES: Entidad[] = [
  { id: 1, nombre: "SUNAT", tipo: "SUNAT" },
  { id: 2, nombre: "SAT Lima", tipo: "SAT" },
  {
    id: 3,
    nombre: "Municipalidad Provincial de Huaura",
    tipo: "MUNICIPALIDAD",
  },
  { id: 4, nombre: "Municipalidad de Huacho", tipo: "MUNICIPALIDAD" },
];

export const SEED_DEUDAS: Deuda[] = [
  {
    id: 1,
    usuario_id: 1,
    entidad_id: 1,
    concepto: "Impuesto a la renta 2025",
    monto: 850,
    fecha_vencimiento: "2026-11-05",
    estado: "PENDIENTE",
    codigo_externo: null,
    elegible_fraccionamiento: true,
  },
  {
    id: 2,
    usuario_id: 1,
    entidad_id: 2,
    concepto: "Papeleta de transito C-14",
    monto: 462,
    fecha_vencimiento: "2026-10-20",
    estado: "PENDIENTE",
    codigo_externo: null,
    elegible_fraccionamiento: false,
  },
  {
    id: 3,
    usuario_id: 1,
    entidad_id: 4,
    concepto: "Arbitrios municipales 2026",
    monto: 600,
    fecha_vencimiento: "2026-12-15",
    estado: "FRACCIONADO",
    codigo_externo: null,
    elegible_fraccionamiento: false,
  },
  {
    id: 4,
    usuario_id: 2,
    entidad_id: 4,
    concepto: "Impuesto predial 2026",
    monto: 320.5,
    fecha_vencimiento: "2026-11-30",
    estado: "PENDIENTE",
    codigo_externo: null,
    elegible_fraccionamiento: true,
  },
  {
    id: 5,
    usuario_id: 2,
    entidad_id: 2,
    concepto: "Multa de transito",
    monto: 215,
    fecha_vencimiento: "2026-09-30",
    estado: "PAGADA",
    codigo_externo: null,
    elegible_fraccionamiento: false,
  },
  {
    id: 6,
    usuario_id: 3,
    entidad_id: 1,
    concepto: "IGV septiembre 2026",
    monto: 2450,
    fecha_vencimiento: "2026-10-25",
    estado: "PENDIENTE",
    codigo_externo: null,
    elegible_fraccionamiento: true,
  },
  {
    id: 7,
    usuario_id: 3,
    entidad_id: 1,
    concepto: "Renta mensual agosto 2026",
    monto: 1800,
    fecha_vencimiento: "2026-09-18",
    estado: "PAGADA",
    codigo_externo: null,
    elegible_fraccionamiento: false,
  },
];

export const SEED_TARJETAS: Tarjeta[] = [
  {
    id: 1,
    usuario_id: 1,
    token: "tok_test_maria_0001",
    ultimos4: "4242",
    marca: "VISA",
    activa: true,
    tipo: "CREDITO",
    consentimiento_en: "2026-09-25T10:00:00",
  },
  {
    id: 2,
    usuario_id: 2,
    token: "tok_test_carlos_0001",
    ultimos4: "5100",
    marca: "MASTERCARD",
    activa: true,
    tipo: "CREDITO",
    consentimiento_en: "2026-09-25T10:00:00",
  },
  {
    id: 3,
    usuario_id: 3,
    token: "tok_test_bodega_0001",
    ultimos4: "1111",
    marca: "VISA",
    activa: true,
    tipo: "CREDITO",
    consentimiento_en: "2026-09-25T10:00:00",
  },
];

export const SEED_FRACCIONAMIENTOS: Fraccionamiento[] = [
  {
    id: 1,
    deuda_id: 3,
    nro_cuotas: 3,
    estado: "ACTIVO",
    creado_en: "2026-09-20T10:00:00",
  },
];

export const SEED_CUOTAS: Cuota[] = [
  {
    id: 1,
    fraccionamiento_id: 1,
    numero: 1,
    monto: 200,
    fecha_vencimiento: "2026-10-15",
    estado: "PAGADA",
  },
  {
    id: 2,
    fraccionamiento_id: 1,
    numero: 2,
    monto: 200,
    fecha_vencimiento: "2026-11-15",
    estado: "PENDIENTE",
  },
  {
    id: 3,
    fraccionamiento_id: 1,
    numero: 3,
    monto: 200,
    fecha_vencimiento: "2026-12-15",
    estado: "PENDIENTE",
  },
];

export const SEED_PAGOS: Pago[] = [
  {
    id: 1,
    usuario_id: 2,
    deuda_id: 5,
    cuota_id: null,
    tarjeta_id: 2,
    monto: 215,
    estado: "APROBADO",
    referencia_unica: "REF-20260930-0001",
    codigo_verificacion: "VER-A1B2C3",
    fecha: "2026-09-30T10:15:00",
  },
  {
    id: 2,
    usuario_id: 3,
    deuda_id: 7,
    cuota_id: null,
    tarjeta_id: 3,
    monto: 1800,
    estado: "APROBADO",
    referencia_unica: "REF-20260918-0002",
    codigo_verificacion: "VER-D4E5F6",
    fecha: "2026-09-18T09:00:00",
  },
  {
    id: 3,
    usuario_id: 1,
    deuda_id: null,
    cuota_id: 1,
    tarjeta_id: 1,
    monto: 200,
    estado: "APROBADO",
    referencia_unica: "REF-20261015-0003",
    codigo_verificacion: "VER-G7H8I9",
    fecha: "2026-10-15T08:00:00",
  },
  {
    id: 4,
    usuario_id: 1,
    deuda_id: 2,
    cuota_id: null,
    tarjeta_id: 1,
    monto: 462,
    estado: "RECHAZADO",
    referencia_unica: "REF-20261016-0004",
    codigo_verificacion: null,
    fecha: "2026-10-16T11:30:00",
  },
];

export const SEED_NOTIFICACIONES: Notificacion[] = [
  {
    id: 1,
    usuario_id: 1,
    canal: "CORREO",
    tipo: "RECORDATORIO_5D",
    mensaje: "Tu papeleta de transito vence en 5 dias.",
    enviado_en: "2026-10-10T08:00:00",
  },
  {
    id: 2,
    usuario_id: 2,
    canal: "SMS",
    tipo: "PAGO_EXITOSO",
    mensaje: "Tu pago de S/ 215.00 fue aprobado.",
    enviado_en: "2026-09-30T10:16:00",
  },
];

export const SEED_LOGS: LogAuditoria[] = [
  {
    id: 1,
    usuario_id: 1,
    evento: "LOGIN_FALLIDO",
    detalle: "Contrasena incorrecta (intento 1)",
    ip: "190.12.34.56",
    fecha: "2026-10-16T09:05:00",
    recurso: null,
  },
  {
    id: 2,
    usuario_id: 2,
    evento: "IDOR_DETECTADO",
    detalle: "Intento de consultar deudas del documento 72345678",
    ip: "190.12.34.99",
    fecha: "2026-10-16T09:40:00",
    recurso: "/api/deudas/72345678",
  },
];
