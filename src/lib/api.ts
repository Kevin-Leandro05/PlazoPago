import type {
  CuentaPrueba,
  LoginResponse,
  LookupResponse,
  RegisterPayload,
  TipoDocumento,
  Usuario,
} from "@/lib/types";
import { SEED_USUARIOS } from "@/lib/seed";

const MAX_INTENTOS = 3;
const BLOQUEO_MS = 60_000;
const SESSION_KEY = "plazopago_session";

export class ApiError extends Error {
  status: number;
  code?: string;
  lockedUntil?: string | null;

  constructor(
    message: string,
    options: { status?: number; code?: string; lockedUntil?: string | null } = {},
  ) {
    super(message);
    this.name = "ApiError";
    this.status = options.status ?? 400;
    this.code = options.code;
    this.lockedUntil = options.lockedUntil ?? null;
  }
}

const usuarios: Usuario[] = SEED_USUARIOS.map((usuario) => ({ ...usuario }));

const passwords: Record<string, string> = {
  "72345678": "maria123",
  "45678912": "carlos123",
  "20123456789": "bodega123",
  "40000001": "admin123",
};

const intentos: Record<string, number> = {};
const bloqueos: Record<string, number> = {};
let nextId = usuarios.length + 1;

export const CUENTAS_PRUEBA: CuentaPrueba[] = [
  { rol: "Administrador", documento: "40000001", password: "admin123" },
  { rol: "Ciudadano · DNI", documento: "72345678", password: "maria123" },
  { rol: "Ciudadano · RUC", documento: "20123456789", password: "bodega123" },
];

export function listarUsuarios(): Usuario[] {
  return usuarios.map((usuario) => ({ ...usuario }));
}

const NOMBRES = [
  "Luis",
  "Ana",
  "Jorge",
  "Rosa",
  "Miguel",
  "Lucia",
  "Pedro",
  "Carmen",
  "Diego",
  "Elena",
  "Sofia",
  "Rafael",
];

const APELLIDOS = [
  "Huaman",
  "Quispe",
  "Rojas",
  "Flores",
  "Castillo",
  "Vargas",
  "Mendoza",
  "Torres",
  "Rios",
  "Salazar",
  "Chavez",
  "Paredes",
];

function delay(ms = 240) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function generarNombre(documento: string): string {
  const suma = documento
    .split("")
    .reduce((acc, char) => acc + Number(char), 0);
  const nombre = NOMBRES[suma % NOMBRES.length];
  const apellido1 = APELLIDOS[(suma * 3) % APELLIDOS.length];
  const apellido2 = APELLIDOS[(suma * 7 + 5) % APELLIDOS.length];
  if (documento.length === 11) {
    return `${apellido1} ${apellido2} S.A.C.`;
  }
  return `${nombre} ${apellido1} ${apellido2}`;
}

function saveSession(usuario: Usuario) {
  try {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(usuario));
  } catch {
    /* almacenamiento no disponible */
  }
}

export function getSession(): Usuario | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as Usuario) : null;
  } catch {
    return null;
  }
}

export function logout(): void {
  try {
    window.localStorage.removeItem(SESSION_KEY);
  } catch {
    /* almacenamiento no disponible */
  }
}

export async function login(
  documento: string,
  password: string,
): Promise<LoginResponse> {
  await delay();

  const ahora = Date.now();
  const bloqueoHasta = bloqueos[documento];
  if (bloqueoHasta && ahora < bloqueoHasta) {
    const lockedUntil = new Date(bloqueoHasta).toISOString();
    throw new ApiError(
      "Tu cuenta esta bloqueada temporalmente por demasiados intentos.",
      { status: 429, code: "LOCKED", lockedUntil },
    );
  }
  if (bloqueoHasta && ahora >= bloqueoHasta) {
    delete bloqueos[documento];
  }

  const usuario = usuarios.find((item) => item.documento === documento);

  if (!usuario) {
    throw new ApiError("Documento o contrasena incorrectos.", {
      status: 401,
      code: "INVALID_CREDENTIALS",
    });
  }

  if (passwords[documento] !== password) {
    const intentosPrevios = (intentos[documento] ?? 0) + 1;
    if (intentosPrevios >= MAX_INTENTOS) {
      const hasta = Date.now() + BLOQUEO_MS;
      bloqueos[documento] = hasta;
      intentos[documento] = 0;
      usuario.intentos_fallidos = 0;
      usuario.bloqueado_hasta = new Date(hasta).toISOString();
      throw new ApiError(
        "Superaste el numero maximo de intentos. Tu cuenta quedo bloqueada por 1 minuto.",
        {
          status: 429,
          code: "LOCKED",
          lockedUntil: usuario.bloqueado_hasta,
        },
      );
    }

    intentos[documento] = intentosPrevios;
    usuario.intentos_fallidos = intentosPrevios;
    const restantes = MAX_INTENTOS - intentosPrevios;
    throw new ApiError(
      `Documento o contrasena incorrectos. Te ${
        restantes === 1 ? "queda 1 intento" : `quedan ${restantes} intentos`
      }.`,
      { status: 401, code: "INVALID_CREDENTIALS" },
    );
  }

  intentos[documento] = 0;
  delete bloqueos[documento];
  usuario.intentos_fallidos = 0;
  usuario.bloqueado_hasta = null;
  saveSession(usuario);

  return { usuario };
}

export async function me(): Promise<Usuario> {
  await delay(120);
  const usuario = getSession();
  if (!usuario) {
    throw new ApiError("No hay una sesion activa.", {
      status: 401,
      code: "UNAUTHENTICATED",
    });
  }
  return usuario;
}

export async function register(
  payload: RegisterPayload,
): Promise<{ usuario: Usuario }> {
  await delay();

  if (usuarios.some((item) => item.documento === payload.documento)) {
    throw new ApiError("Ya existe una cuenta con ese documento.", {
      status: 409,
      code: "DOCUMENTO_DUPLICADO",
    });
  }
  if (
    usuarios.some(
      (item) => item.email.toLowerCase() === payload.email.toLowerCase(),
    )
  ) {
    throw new ApiError("Ya existe una cuenta con ese correo.", {
      status: 409,
      code: "EMAIL_DUPLICADO",
    });
  }
  if (payload.password.length < 8) {
    throw new ApiError("La contrasena debe tener al menos 8 caracteres.", {
      status: 400,
      code: "PASSWORD_CORTA",
    });
  }

  const usuario: Usuario = {
    id: nextId++,
    documento: payload.documento,
    tipo_documento: payload.tipo_documento,
    nombre: payload.nombre,
    email: payload.email,
    telefono: payload.telefono ?? null,
    rol: "CIUDADANO",
    intentos_fallidos: 0,
    bloqueado_hasta: null,
    canal_notificacion: "CORREO",
    acepta_notificaciones: payload.acepta_notificaciones ?? false,
    creado_en: new Date().toISOString(),
  };

  usuarios.push(usuario);
  passwords[payload.documento] = payload.password;

  return { usuario };
}

export async function lookup(documento: string): Promise<LookupResponse> {
  await delay(340);

  const doc = documento.trim();
  if (!/^\d+$/.test(doc)) {
    throw new ApiError("Ingresa solo digitos (sin espacios ni letras).", {
      status: 400,
      code: "FORMATO_INVALIDO",
    });
  }
  if (doc.length !== 8 && doc.length !== 11) {
    throw new ApiError(
      "El documento debe tener 8 digitos (DNI) u 11 digitos (RUC).",
      { status: 400, code: "LONGITUD_INVALIDA" },
    );
  }
  if (/^0+$/.test(doc)) {
    throw new ApiError("No pudimos verificar tu documento. Intenta nuevamente.", {
      status: 404,
      code: "NO_ENCONTRADO",
    });
  }

  const tipo_documento: TipoDocumento = doc.length === 8 ? "DNI" : "RUC";
  const existente = usuarios.find((item) => item.documento === doc);
  const nombre = existente?.nombre ?? generarNombre(doc);

  return { documento: doc, tipo_documento, nombre };
}
