"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const mssql_1 = __importDefault(require("mssql"));
const node_crypto_1 = __importDefault(require("node:crypto"));
const db_1 = require("./db");
const store_1 = require("./store");
const app = (0, express_1.default)();
const port = Number(process.env.PORT ?? 4000);
const authSecret = process.env.AUTH_SECRET ?? "plazopago-development-secret-change-before-production";
const frontendUrl = process.env.FRONTEND_URL ?? "http://localhost:3000";
app.use((0, cors_1.default)({
    origin: frontendUrl,
    credentials: true,
}));
app.use(express_1.default.json());
app.use((0, cookie_parser_1.default)());
function error(response, message, status = 400, code, extra = {}) {
    return response.status(status).json({ error: message, code, ...extra });
}
function requireAuth(request, response, next) {
    const token = request.cookies?.plazopago_auth;
    if (!token)
        return error(response, "No hay una sesion activa.", 401, "UNAUTHENTICATED");
    try {
        const payload = jsonwebtoken_1.default.verify(token, authSecret);
        if (!payload.sub || !payload.rol)
            throw new Error("Invalid payload");
        request.usuario = { id: Number(payload.sub), rol: payload.rol };
        next();
    }
    catch {
        return error(response, "No hay una sesion activa.", 401, "UNAUTHENTICATED");
    }
}
function setSession(response, usuario) {
    const token = jsonwebtoken_1.default.sign({ rol: usuario.rol }, authSecret, { subject: String(usuario.id), expiresIn: "15m" });
    response.cookie("plazopago_auth", token, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        maxAge: 15 * 60 * 1000,
    });
}
app.get("/api/health", (_request, response) => {
    response.json({
        ok: true,
        database: db_1.databaseEnabled ? "sqlserver" : "memory",
    });
});
app.post("/api/auth/login", async (request, response) => {
    const documento = String(request.body.documento ?? "").trim();
    const password = String(request.body.password ?? "");
    if (!documento || !password) {
        return error(response, "Documento o contraseña requeridos.", 400, "DATOS_INCOMPLETOS");
    }
    const db = await (0, db_1.getDb)();
    if (db_1.databaseEnabled && db) {
        const result = await db
            .request()
            .input("documento", mssql_1.default.VarChar(11), documento)
            .query(`
        SELECT id, documento, tipo_documento, nombre, email, telefono, rol,
               intentos_fallidos, bloqueado_hasta, canal_notificacion,
               acepta_notificaciones, creado_en, password_hash
        FROM usuario WHERE documento = @documento
      `);
        const row = result.recordset[0];
        if (!row)
            return error(response, "Documento o contraseña incorrectos.", 401, "INVALID_CREDENTIALS");
        if (row.bloqueado_hasta && new Date(row.bloqueado_hasta) > new Date()) {
            return error(response, "Tu cuenta esta bloqueada temporalmente por demasiados intentos.", 429, "LOCKED", { lockedUntil: new Date(row.bloqueado_hasta).toISOString() });
        }
        let valid = false;
        if (String(row.password_hash).startsWith("$2")) {
            valid = await bcryptjs_1.default.compare(password, row.password_hash);
        }
        else {
            valid = store_1.passwords[documento] === password;
        }
        if (!valid) {
            const intentosActuales = Number(row.intentos_fallidos) + 1;
            if (intentosActuales >= 3) {
                const hasta = new Date(Date.now() + 60_000);
                await db.request()
                    .input("id", mssql_1.default.Int, row.id)
                    .input("hasta", mssql_1.default.DateTime, hasta)
                    .query("UPDATE usuario SET intentos_fallidos = 0, bloqueado_hasta = @hasta WHERE id = @id");
                return error(response, "Superaste el numero maximo de intentos. Tu cuenta quedo bloqueada por 1 minuto.", 429, "LOCKED", { lockedUntil: hasta.toISOString() });
            }
            await db.request()
                .input("id", mssql_1.default.Int, row.id)
                .input("intentos", mssql_1.default.Int, intentosActuales)
                .query("UPDATE usuario SET intentos_fallidos = @intentos WHERE id = @id");
            const restantes = 3 - intentosActuales;
            return error(response, `Documento o contraseña incorrectos. ${restantes === 1 ? "Te queda 1 intento" : `Te quedan ${restantes} intentos`}.`, 401, "INVALID_CREDENTIALS");
        }
        await db.request()
            .input("id", mssql_1.default.Int, row.id)
            .query("UPDATE usuario SET intentos_fallidos = 0, bloqueado_hasta = NULL WHERE id = @id");
        const usuario = {
            id: row.id,
            documento: row.documento,
            tipo_documento: row.tipo_documento,
            nombre: row.nombre,
            email: row.email,
            telefono: row.telefono,
            rol: row.rol,
            intentos_fallidos: 0,
            bloqueado_hasta: null,
            canal_notificacion: row.canal_notificacion,
            acepta_notificaciones: Boolean(row.acepta_notificaciones),
            creado_en: new Date(row.creado_en).toISOString(),
        };
        setSession(response, usuario);
        return response.json({ usuario });
    }
    const usuario = store_1.usuarios.find((item) => item.documento === documento);
    if (!usuario)
        return error(response, "Documento o contraseña incorrectos.", 401, "INVALID_CREDENTIALS");
    const bloqueo = store_1.bloqueos[documento];
    if (bloqueo && bloqueo > Date.now()) {
        return error(response, "Tu cuenta esta bloqueada temporalmente por demasiados intentos.", 429, "LOCKED", { lockedUntil: new Date(bloqueo).toISOString() });
    }
    if (bloqueo && bloqueo <= Date.now())
        delete store_1.bloqueos[documento];
    if (store_1.passwords[documento] !== password) {
        const valor = (store_1.intentos[documento] ?? 0) + 1;
        if (valor >= 3) {
            const hasta = Date.now() + 60_000;
            store_1.bloqueos[documento] = hasta;
            store_1.intentos[documento] = 0;
            usuario.bloqueado_hasta = new Date(hasta).toISOString();
            return error(response, "Superaste el numero maximo de intentos. Tu cuenta quedo bloqueada por 1 minuto.", 429, "LOCKED", { lockedUntil: usuario.bloqueado_hasta });
        }
        store_1.intentos[documento] = valor;
        usuario.intentos_fallidos = valor;
        const restantes = 3 - valor;
        return error(response, `Documento o contraseña incorrectos. ${restantes === 1 ? "Te queda 1 intento" : `Te quedan ${restantes} intentos`}.`, 401, "INVALID_CREDENTIALS");
    }
    store_1.intentos[documento] = 0;
    delete store_1.bloqueos[documento];
    usuario.intentos_fallidos = 0;
    usuario.bloqueado_hasta = null;
    setSession(response, usuario);
    return response.json({ usuario: { ...usuario } });
});
app.get("/api/auth/me", requireAuth, async (request, response) => {
    const db = await (0, db_1.getDb)();
    if (db_1.databaseEnabled && db) {
        const result = await db.request()
            .input("id", mssql_1.default.Int, request.usuario.id)
            .query(`
        SELECT id, documento, tipo_documento, nombre, email, telefono, rol,
               intentos_fallidos, bloqueado_hasta, canal_notificacion,
               acepta_notificaciones, creado_en
        FROM usuario WHERE id = @id
      `);
        const row = result.recordset[0];
        if (!row)
            return error(response, "No hay una sesion activa.", 401, "UNAUTHENTICATED");
        return response.json({ usuario: {
                id: row.id,
                documento: row.documento,
                tipo_documento: row.tipo_documento,
                nombre: row.nombre,
                email: row.email,
                telefono: row.telefono,
                rol: row.rol,
                intentos_fallidos: row.intentos_fallidos,
                bloqueado_hasta: row.bloqueado_hasta ? new Date(row.bloqueado_hasta).toISOString() : null,
                canal_notificacion: row.canal_notificacion,
                acepta_notificaciones: Boolean(row.acepta_notificaciones),
                creado_en: new Date(row.creado_en).toISOString(),
            } });
    }
    const usuario = store_1.usuarios.find((item) => item.id === request.usuario.id);
    if (!usuario)
        return error(response, "No hay una sesion activa.", 401, "UNAUTHENTICATED");
    return response.json({ usuario: { ...usuario } });
});
app.post("/api/auth/logout", (_request, response) => {
    response.clearCookie("plazopago_auth", { httpOnly: true, sameSite: "lax" });
    response.json({ ok: true });
});
app.post("/api/auth/lookup", async (request, response) => {
    const documento = String(request.body.documento ?? "").trim();
    if (!/^\d+$/.test(documento))
        return error(response, "Ingresa solo digitos (sin espacios ni letras).", 400, "FORMATO_INVALIDO");
    if (documento.length !== 8 && documento.length !== 11)
        return error(response, "El documento debe tener 8 digitos (DNI) u 11 digitos (RUC).", 400, "LONGITUD_INVALIDA");
    if (/^0+$/.test(documento))
        return error(response, "No pudimos verificar tu documento. Intenta nuevamente.", 404, "NO_ENCONTRADO");
    const tipo_documento = documento.length === 8 ? "DNI" : "RUC";
    const existente = store_1.usuarios.find((item) => item.documento === documento);
    if (existente)
        return response.json({ documento, tipo_documento, nombre: existente.nombre });
    const db = await (0, db_1.getDb)();
    if (db_1.databaseEnabled && db) {
        const result = await db.request()
            .input("documento", mssql_1.default.VarChar(11), documento)
            .query("SELECT nombre FROM usuario WHERE documento = @documento");
        if (result.recordset[0])
            return response.json({ documento, tipo_documento, nombre: result.recordset[0].nombre });
    }
    const suma = documento.split("").reduce((total, char) => total + Number(char), 0);
    const nombres = ["Luis Huaman Rojas", "Ana Quispe Flores", "Jorge Rojas Torres"];
    const apellidos = ["Huaman", "Quispe", "Rojas", "Flores", "Castillo", "Vargas"];
    const nombre = tipo_documento === "RUC"
        ? `${apellidos[suma % apellidos.length]} ${apellidos[(suma * 3) % apellidos.length]} S.A.C.`
        : nombres[suma % nombres.length];
    return response.json({ documento, tipo_documento, nombre });
});
app.post("/api/auth/register", async (request, response) => {
    const documento = String(request.body.documento ?? "").trim();
    const tipo_documento = documento.length === 11 ? "RUC" : "DNI";
    const nombre = String(request.body.nombre ?? "").trim();
    const email = String(request.body.email ?? "").trim().toLowerCase();
    const password = String(request.body.password ?? "");
    if (!/^(?:\d{8}|\d{11})$/.test(documento))
        return error(response, "Documento invalido.", 400, "LONGITUD_INVALIDA");
    if (!nombre)
        return error(response, "Primero verifica tu documento.", 400, "NOMBRE_REQUERIDO");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
        return error(response, "Correo invalido.", 400, "EMAIL_INVALIDO");
    if (password.length < 8)
        return error(response, "La contrasena debe tener al menos 8 caracteres.", 400, "PASSWORD_CORTA");
    const db = await (0, db_1.getDb)();
    if (db_1.databaseEnabled && db) {
        const existente = await db.request()
            .input("documento", mssql_1.default.VarChar(11), documento)
            .input("email", mssql_1.default.VarChar(150), email)
            .query("SELECT id FROM usuario WHERE documento = @documento OR email = @email");
        if (existente.recordset[0])
            return error(response, "Ya existe una cuenta con ese documento o correo.", 409, "CUENTA_DUPLICADA");
        const passwordHash = await bcryptjs_1.default.hash(password, 12);
        const inserted = await db.request()
            .input("documento", mssql_1.default.VarChar(11), documento)
            .input("tipo_documento", mssql_1.default.VarChar(3), tipo_documento)
            .input("nombre", mssql_1.default.VarChar(150), nombre)
            .input("email", mssql_1.default.VarChar(150), email)
            .input("password_hash", mssql_1.default.VarChar(255), passwordHash)
            .input("acepta", mssql_1.default.Bit, request.body.acepta_notificaciones ? 1 : 0)
            .query(`
        INSERT INTO usuario (documento, tipo_documento, nombre, email, password_hash, rol, canal_notificacion, acepta_notificaciones)
        OUTPUT inserted.id, inserted.documento, inserted.tipo_documento, inserted.nombre, inserted.email,
               inserted.telefono, inserted.rol, inserted.intentos_fallidos, inserted.bloqueado_hasta,
               inserted.canal_notificacion, inserted.acepta_notificaciones, inserted.creado_en
        VALUES (@documento, @tipo_documento, @nombre, @email, @password_hash, 'CIUDADANO', 'CORREO', @acepta)
      `);
        const row = inserted.recordset[0];
        const usuario = {
            id: row.id, documento: row.documento, tipo_documento: row.tipo_documento,
            nombre: row.nombre, email: row.email, telefono: row.telefono, rol: row.rol,
            intentos_fallidos: 0, bloqueado_hasta: null, canal_notificacion: row.canal_notificacion,
            acepta_notificaciones: Boolean(row.acepta_notificaciones),
            creado_en: new Date(row.creado_en).toISOString(),
        };
        return response.status(201).json({ usuario });
    }
    if (store_1.usuarios.some((item) => item.documento === documento))
        return error(response, "Ya existe una cuenta con ese documento.", 409, "DOCUMENTO_DUPLICADO");
    if (store_1.usuarios.some((item) => item.email.toLowerCase() === email))
        return error(response, "Ya existe una cuenta con ese correo.", 409, "EMAIL_DUPLICADO");
    const usuario = {
        id: (0, store_1.allocateUserId)(), documento, tipo_documento: tipo_documento,
        nombre, email, telefono: null, rol: "CIUDADANO", intentos_fallidos: 0,
        bloqueado_hasta: null, canal_notificacion: "CORREO",
        acepta_notificaciones: Boolean(request.body.acepta_notificaciones),
        creado_en: new Date().toISOString(),
    };
    store_1.usuarios.push(usuario);
    store_1.passwords[documento] = password;
    return response.status(201).json({ usuario });
});
app.post("/api/auth/recover", async (request, response) => {
    const documento = String(request.body.documento ?? "").trim();
    if (!/^(?:\d{8}|\d{11})$/.test(documento))
        return error(response, "Ingresa un DNI o RUC valido.", 400, "DOCUMENTO_INVALIDO");
    const db = await (0, db_1.getDb)();
    if (db_1.databaseEnabled && db) {
        const result = await db.request()
            .input("documento", mssql_1.default.VarChar(11), documento)
            .query("SELECT id FROM usuario WHERE documento = @documento");
        if (result.recordset[0]) {
            const tokenHash = node_crypto_1.default.createHash("sha256").update(node_crypto_1.default.randomBytes(32).toString("hex")).digest("hex");
            await db.request()
                .input("usuario_id", mssql_1.default.Int, result.recordset[0].id)
                .input("token_hash", mssql_1.default.VarChar(255), tokenHash)
                .input("expira_en", mssql_1.default.DateTime, new Date(Date.now() + 30 * 60_000))
                .query("INSERT INTO recuperacion_password (usuario_id, token_hash, expira_en) VALUES (@usuario_id, @token_hash, @expira_en)");
        }
    }
    return response.json({ message: "Si el documento existe, recibirás instrucciones para recuperar el acceso." });
});
app.get("/api/deudas", requireAuth, async (request, response) => {
    if (request.usuario?.rol !== "CIUDADANO")
        return error(response, "No tienes permisos para consultar estas deudas.", 403, "FORBIDDEN");
    const userId = request.usuario.id;
    const db = await (0, db_1.getDb)();
    if (db_1.databaseEnabled && db) {
        const debts = await db.request().input("usuario_id", mssql_1.default.Int, userId).query(`
      SELECT d.id, d.usuario_id, d.entidad_id, d.concepto, d.monto,
             d.fecha_vencimiento, d.estado, d.codigo_externo,
             d.elegible_fraccionamiento, e.nombre AS entidad
      FROM deuda d JOIN entidad e ON e.id = d.entidad_id
      WHERE d.usuario_id = @usuario_id ORDER BY d.fecha_vencimiento
    `);
        const fractionRows = await db.request().input("usuario_id", mssql_1.default.Int, userId).query(`
      SELECT c.id, c.fraccionamiento_id, c.numero, c.monto, c.fecha_vencimiento, c.estado
      FROM cuota c JOIN fraccionamiento f ON f.id = c.fraccionamiento_id
      JOIN deuda d ON d.id = f.deuda_id WHERE d.usuario_id = @usuario_id
    `);
        const userDebts = debts.recordset.map((row) => ({
            ...row, monto: Number(row.monto),
            elegible_fraccionamiento: Boolean(row.elegible_fraccionamiento),
            etiquetaEstado: row.estado === "PENDIENTE" ? "Pendiente" : row.estado === "FRACCIONADO" ? "Fraccionado" : "Pagada",
        }));
        const userCuotas = fractionRows.recordset.map((row) => ({ ...row, monto: Number(row.monto) }));
        const direct = userDebts.filter((item) => item.estado === "PENDIENTE").reduce((total, item) => total + item.monto, 0);
        const pendingCuotas = userCuotas.filter((item) => item.estado !== "PAGADA");
        const fraction = pendingCuotas.reduce((total, item) => total + item.monto, 0);
        return response.json({ deudas: userDebts, cuotas: userCuotas, resumen: { total: direct + fraction, pendienteDirecto: direct, pendienteFraccionado: fraction, activas: userDebts.filter((item) => item.estado !== "PAGADA").length, cuotasPendientes: pendingCuotas.length } });
    }
    const userDebts = store_1.deudas.filter((item) => item.usuario_id === userId).map((item) => ({
        ...item,
        entidad: store_1.entidades.find((entity) => entity.id === item.entidad_id)?.nombre ?? "Entidad",
        etiquetaEstado: item.estado === "PENDIENTE" ? "Pendiente" : item.estado === "FRACCIONADO" ? "Fraccionado" : "Pagada",
    }));
    const allowedFractions = store_1.fraccionamientos
        .filter((fraction) => store_1.deudas.some((debt) => debt.id === fraction.deuda_id && debt.usuario_id === userId))
        .map((fraction) => fraction.id);
    const userCuotas = store_1.cuotas.filter((item) => allowedFractions.includes(item.fraccionamiento_id));
    const direct = userDebts.filter((item) => item.estado === "PENDIENTE").reduce((total, item) => total + item.monto, 0);
    const pendingCuotas = userCuotas.filter((item) => item.estado !== "PAGADA");
    const fraction = pendingCuotas.reduce((total, item) => total + item.monto, 0);
    return response.json({ deudas: userDebts, cuotas: userCuotas, resumen: { total: direct + fraction, pendienteDirecto: direct, pendienteFraccionado: fraction, activas: userDebts.filter((item) => item.estado !== "PAGADA").length, cuotasPendientes: pendingCuotas.length } });
});
app.get("/api/admin/resumen", requireAuth, async (request, response) => {
    if (request.usuario?.rol !== "ADMIN")
        return error(response, "No tienes permisos administrativos.", 403, "FORBIDDEN");
    const db = await (0, db_1.getDb)();
    if (db_1.databaseEnabled && db) {
        const result = await db.request().query(`
      SELECT
        (SELECT COUNT(*) FROM usuario) AS usuarios,
        (SELECT COUNT(*) FROM usuario WHERE rol='CIUDADANO') AS ciudadanos,
        (SELECT COUNT(*) FROM usuario WHERE rol='ADMIN') AS admins,
        (SELECT COUNT(*) FROM deuda WHERE estado='PENDIENTE') AS deudas_pendientes,
        (SELECT ISNULL(SUM(monto),0) FROM deuda WHERE estado='PENDIENTE') AS monto_pendiente,
        (SELECT COUNT(*) FROM pago WHERE estado='APROBADO') AS pagos_aprobados,
        (SELECT ISNULL(SUM(monto),0) FROM pago WHERE estado='APROBADO') AS recaudado_total,
        (SELECT ISNULL(SUM(monto),0) FROM pago WHERE estado='APROBADO' AND YEAR(fecha)=YEAR(GETDATE()) AND MONTH(fecha)=MONTH(GETDATE())) AS recaudado_mes
    `);
        const row = result.recordset[0];
        return response.json({ usuarios: row.usuarios, ciudadanos: row.ciudadanos, admins: row.admins, deudasPendientes: row.deudas_pendientes, montoPendiente: Number(row.monto_pendiente), pagosAprobados: row.pagos_aprobados, recaudadoTotal: Number(row.recaudado_total), recaudadoMes: Number(row.recaudado_mes) });
    }
    const pendientes = store_1.deudas.filter((item) => item.estado === "PENDIENTE");
    const aprobados = store_1.pagos.filter((item) => item.estado === "APROBADO");
    const ahora = new Date();
    const recaudadoMes = aprobados.filter((item) => {
        const fecha = new Date(item.fecha);
        return fecha.getFullYear() === ahora.getFullYear() && fecha.getMonth() === ahora.getMonth();
    }).reduce((total, item) => total + item.monto, 0);
    return response.json({
        usuarios: store_1.usuarios.length,
        ciudadanos: store_1.usuarios.filter((item) => item.rol === "CIUDADANO").length,
        admins: store_1.usuarios.filter((item) => item.rol === "ADMIN").length,
        deudasPendientes: pendientes.length,
        montoPendiente: pendientes.reduce((total, item) => total + item.monto, 0),
        pagosAprobados: aprobados.length,
        recaudadoTotal: aprobados.reduce((total, item) => total + item.monto, 0),
        recaudadoMes,
    });
});
app.get("/api/admin/actividad", requireAuth, async (request, response) => {
    if (request.usuario?.rol !== "ADMIN")
        return error(response, "No tienes permisos administrativos.", 403, "FORBIDDEN");
    const limite = Math.min(Number(request.query.limite ?? 6), 50);
    const db = await (0, db_1.getDb)();
    if (db_1.databaseEnabled && db) {
        const result = await db.request().input("limite", mssql_1.default.Int, limite).query(`
      SELECT TOP (@limite) * FROM (
        SELECT 'pago-' + CAST(p.id AS VARCHAR) AS id, 'Pago ' + LOWER(p.estado) AS titulo,
               p.monto, p.estado, p.referencia_unica AS detalle, p.fecha, u.nombre AS usuario_nombre
        FROM pago p JOIN usuario u ON u.id=p.usuario_id
        UNION ALL
        SELECT 'log-' + CAST(l.id AS VARCHAR), REPLACE(l.evento,'_',' ') AS titulo,
               NULL AS monto, 'AUDITORIA' AS estado, ISNULL(l.detalle,'') AS detalle,
               l.fecha, ISNULL(u.nombre,'Sistema') AS usuario_nombre
        FROM log_auditoria l LEFT JOIN usuario u ON u.id=l.usuario_id
      ) actividad ORDER BY fecha DESC
    `);
        const actividad = result.recordset.map((row) => {
            if (row.estado !== "AUDITORIA") {
                return { id: row.id, titulo: `${row.titulo} · S/ ${Number(row.monto).toFixed(2)}`, detalle: `${row.usuario_nombre} · ${row.detalle}`, fecha: new Date(row.fecha).toISOString(), etiqueta: row.estado, variant: row.estado === "APROBADO" ? "green" : row.estado === "RECHAZADO" ? "red" : "amber" };
            }
            return { id: row.id, titulo: row.titulo.toLowerCase(), detalle: `${row.usuario_nombre} · ${row.detalle}`.trim(), fecha: new Date(row.fecha).toISOString(), etiqueta: "Auditoría", variant: "slate" };
        });
        return response.json({ actividad });
    }
    const nombreUsuario = (id) => id === null ? "Sistema" : store_1.usuarios.find((item) => item.id === id)?.nombre ?? "Usuario";
    const pagosActividad = store_1.pagos.map((pago) => ({ id: `pago-${pago.id}`, titulo: `Pago ${pago.estado.toLowerCase()} · S/ ${pago.monto.toFixed(2)}`, detalle: `${nombreUsuario(pago.usuario_id)} · ${pago.referencia_unica}`, fecha: pago.fecha, etiqueta: pago.estado, variant: pago.estado === "APROBADO" ? "green" : pago.estado === "RECHAZADO" ? "red" : "amber" }));
    const logsActividad = store_1.logs.map((log) => ({ id: `log-${log.id}`, titulo: log.evento.replace(/_/g, " ").toLowerCase(), detalle: `${nombreUsuario(log.usuario_id)} · ${log.detalle}`.trim(), fecha: log.fecha, etiqueta: "Auditoría", variant: "slate" }));
    const actividad = [...pagosActividad, ...logsActividad].sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, limite);
    return response.json({ actividad });
});
app.listen(port, () => {
    console.log(`PlazoPago backend running on http://localhost:${port}`);
    console.log(`Database mode: ${db_1.databaseEnabled ? "SQL Server" : "in-memory seed"}`);
});
