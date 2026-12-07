
CREATE DATABASE plazopago;
GO
USE plazopago;
GO

-- =====================================================================
-- TABLAS
-- =====================================================================

CREATE TABLE usuario (
    id                     INT IDENTITY(1,1) PRIMARY KEY,
    documento              VARCHAR(11)  NOT NULL UNIQUE,          -- DNI (8) o RUC (11)
    tipo_documento         VARCHAR(3)   NOT NULL,
    nombre                 VARCHAR(150) NOT NULL,
    email                  VARCHAR(150) NOT NULL UNIQUE,
    telefono               VARCHAR(20)  NULL,
    password_hash          VARCHAR(255) NOT NULL,                 -- nunca texto plano
    rol                    VARCHAR(10)  NOT NULL DEFAULT 'CIUDADANO',
    intentos_fallidos      INT          NOT NULL DEFAULT 0,
    bloqueado_hasta        DATETIME     NULL,
    canal_notificacion     VARCHAR(10)  NOT NULL DEFAULT 'CORREO',
    creado_en              DATETIME     NOT NULL DEFAULT GETDATE(),
    acepta_notificaciones  BIT          NOT NULL DEFAULT 0,
    CONSTRAINT chk_tipo_doc  CHECK (tipo_documento IN ('DNI','RUC')),
    CONSTRAINT chk_rol       CHECK (rol IN ('CIUDADANO','ADMIN')),
    CONSTRAINT chk_canal     CHECK (canal_notificacion IN ('CORREO','SMS','AMBOS')),
    CONSTRAINT chk_doc_largo CHECK (
        (tipo_documento = 'DNI' AND LEN(documento) = 8) OR
        (tipo_documento = 'RUC' AND LEN(documento) = 11)
    )
);
GO

CREATE TABLE entidad (
    id      INT IDENTITY(1,1) PRIMARY KEY,
    nombre  VARCHAR(150) NOT NULL UNIQUE,
    tipo    VARCHAR(15)  NOT NULL,
    CONSTRAINT chk_entidad_tipo CHECK (tipo IN ('SUNAT','SAT','MUNICIPALIDAD','OTRO'))
);
GO

CREATE TABLE deuda (
    id                        INT IDENTITY(1,1) PRIMARY KEY,
    usuario_id                INT           NOT NULL,
    entidad_id                INT           NOT NULL,
    concepto                  VARCHAR(200)  NOT NULL,
    monto                     DECIMAL(10,2) NOT NULL,
    fecha_vencimiento         DATE          NOT NULL,
    estado                    VARCHAR(12)   NOT NULL DEFAULT 'PENDIENTE',
    codigo_externo            VARCHAR(50)   NULL,
    actualizado_en            DATETIME      NULL,
    elegible_fraccionamiento  BIT           NOT NULL DEFAULT 0,
    CONSTRAINT chk_deuda_monto  CHECK (monto > 0),
    CONSTRAINT chk_deuda_estado CHECK (estado IN ('PENDIENTE','FRACCIONADO','PAGADA')),
    CONSTRAINT fk_deuda_usuario FOREIGN KEY (usuario_id) REFERENCES usuario(id),
    CONSTRAINT fk_deuda_entidad FOREIGN KEY (entidad_id) REFERENCES entidad(id)
);
GO

CREATE TABLE tarjeta (
    id                 INT IDENTITY(1,1) PRIMARY KEY,
    usuario_id         INT          NOT NULL,
    token              VARCHAR(100) NOT NULL UNIQUE,   -- token de la pasarela, NO el numero de tarjeta
    ultimos4           CHAR(4)      NOT NULL,
    marca              VARCHAR(20)  NULL,
    activa             BIT          NOT NULL DEFAULT 1,
    tipo               VARCHAR(7)   NOT NULL DEFAULT 'CREDITO',
    consentimiento_en  DATETIME     NULL,
    CONSTRAINT chk_tarjeta_tipo CHECK (tipo IN ('CREDITO','DEBITO')),
    CONSTRAINT fk_tarjeta_usuario FOREIGN KEY (usuario_id) REFERENCES usuario(id)
);
GO

CREATE TABLE fraccionamiento (
    id          INT IDENTITY(1,1) PRIMARY KEY,
    deuda_id    INT         NOT NULL UNIQUE,
    nro_cuotas  INT         NOT NULL,
    estado      VARCHAR(12) NOT NULL DEFAULT 'ACTIVO',
    creado_en   DATETIME    NOT NULL DEFAULT GETDATE(),
    CONSTRAINT chk_frac_cuotas CHECK (nro_cuotas > 1),
    CONSTRAINT chk_frac_estado CHECK (estado IN ('ACTIVO','COMPLETADO','CANCELADO')),
    CONSTRAINT fk_frac_deuda FOREIGN KEY (deuda_id) REFERENCES deuda(id)
);
GO

CREATE TABLE cuota (
    id                  INT IDENTITY(1,1) PRIMARY KEY,
    fraccionamiento_id  INT           NOT NULL,
    numero              INT           NOT NULL,
    monto               DECIMAL(10,2) NOT NULL,
    fecha_vencimiento   DATE          NOT NULL,
    estado              VARCHAR(10)   NOT NULL DEFAULT 'PENDIENTE',
    CONSTRAINT uq_cuota UNIQUE (fraccionamiento_id, numero),
    CONSTRAINT chk_cuota_monto  CHECK (monto > 0),
    CONSTRAINT chk_cuota_estado CHECK (estado IN ('PENDIENTE','PAGADA','VENCIDA')),
    CONSTRAINT fk_cuota_frac FOREIGN KEY (fraccionamiento_id) REFERENCES fraccionamiento(id)
);
GO

CREATE TABLE pago (
    id                   INT IDENTITY(1,1) PRIMARY KEY,
    usuario_id           INT           NOT NULL,
    deuda_id             INT           NULL,     -- pago de deuda completa
    cuota_id             INT           NULL,     -- o pago de una cuota
    tarjeta_id           INT           NULL,
    monto                DECIMAL(10,2) NOT NULL,
    estado               VARCHAR(10)   NOT NULL,
    referencia_unica     VARCHAR(100)  NOT NULL UNIQUE,  -- evita cobros duplicados
    codigo_verificacion  VARCHAR(100)  NULL,             -- para el QR de la constancia
    fecha                DATETIME      NOT NULL DEFAULT GETDATE(),
    CONSTRAINT chk_pago_monto  CHECK (monto > 0),
    CONSTRAINT chk_pago_estado CHECK (estado IN ('APROBADO','RECHAZADO','PENDIENTE')),
    CONSTRAINT chk_pago_origen CHECK (deuda_id IS NOT NULL OR cuota_id IS NOT NULL),
    CONSTRAINT fk_pago_usuario FOREIGN KEY (usuario_id) REFERENCES usuario(id),
    CONSTRAINT fk_pago_deuda   FOREIGN KEY (deuda_id)   REFERENCES deuda(id),
    CONSTRAINT fk_pago_cuota   FOREIGN KEY (cuota_id)   REFERENCES cuota(id),
    CONSTRAINT fk_pago_tarjeta FOREIGN KEY (tarjeta_id) REFERENCES tarjeta(id)
);
GO

CREATE TABLE pago_programado (
    id          INT IDENTITY(1,1) PRIMARY KEY,
    cuota_id    INT NOT NULL UNIQUE,
    tarjeta_id  INT NOT NULL,
    activo      BIT NOT NULL DEFAULT 1,
    CONSTRAINT fk_pp_cuota   FOREIGN KEY (cuota_id)   REFERENCES cuota(id),
    CONSTRAINT fk_pp_tarjeta FOREIGN KEY (tarjeta_id) REFERENCES tarjeta(id)
);
GO

CREATE TABLE notificacion (
    id          INT IDENTITY(1,1) PRIMARY KEY,
    usuario_id  INT          NOT NULL,
    canal       VARCHAR(10)  NOT NULL,
    tipo        VARCHAR(20)  NOT NULL,
    mensaje     VARCHAR(500) NOT NULL,
    enviado_en  DATETIME     NOT NULL DEFAULT GETDATE(),
    CONSTRAINT chk_notif_canal CHECK (canal IN ('CORREO','SMS')),
    CONSTRAINT chk_notif_tipo  CHECK (tipo IN ('RECORDATORIO_5D','RECORDATORIO_1D','PAGO_EXITOSO','COBRO_PROGRAMADO')),
    CONSTRAINT fk_notif_usuario FOREIGN KEY (usuario_id) REFERENCES usuario(id)
);
GO

CREATE TABLE log_auditoria (
    id          INT IDENTITY(1,1) PRIMARY KEY,
    usuario_id  INT          NULL,            -- NULL si fue un intento sin sesion
    evento      VARCHAR(50)  NOT NULL,        -- LOGIN_FALLIDO, IDOR_DETECTADO, etc.
    detalle     VARCHAR(500) NULL,
    ip          VARCHAR(45)  NULL,
    fecha       DATETIME     NOT NULL DEFAULT GETDATE(),
    recurso     VARCHAR(200) NULL,
    CONSTRAINT fk_log_usuario FOREIGN KEY (usuario_id) REFERENCES usuario(id)
);
GO

CREATE TABLE recuperacion_password (
    id          INT IDENTITY(1,1) PRIMARY KEY,
    usuario_id  INT          NOT NULL,
    token_hash  VARCHAR(255) NOT NULL,        -- guardar hash, nunca el codigo en claro
    expira_en   DATETIME     NOT NULL,
    usado       BIT          NOT NULL DEFAULT 0,
    creado_en   DATETIME     NOT NULL DEFAULT GETDATE(),
    CONSTRAINT fk_rec_usuario FOREIGN KEY (usuario_id) REFERENCES usuario(id)
);
GO

-- =====================================================================
-- INDICES
-- =====================================================================

CREATE INDEX idx_deuda_usuario ON deuda(usuario_id, estado);
CREATE INDEX idx_pago_usuario  ON pago(usuario_id, fecha);
CREATE INDEX idx_cuota_venc    ON cuota(fecha_vencimiento, estado);
CREATE INDEX idx_log_fecha     ON log_auditoria(fecha);

-- En SQL Server un UNIQUE normal solo admite UN NULL, por eso es un indice filtrado
-- (los pagos rechazados tienen codigo_verificacion NULL)
CREATE UNIQUE INDEX uq_pago_codigo ON pago(codigo_verificacion)
WHERE codigo_verificacion IS NOT NULL;
GO

-- =====================================================================
-- DATOS DE PRUEBA (todo ficticio)
-- =====================================================================

INSERT INTO entidad (nombre, tipo) VALUES
('SUNAT', 'SUNAT'),
('SAT Lima', 'SAT'),
('Municipalidad Provincial de Huaura', 'MUNICIPALIDAD'),
('Municipalidad de Huacho', 'MUNICIPALIDAD');

-- Los password_hash son falsos. El backend real debe generarlos con bcrypt/argon2.
INSERT INTO usuario (documento, tipo_documento, nombre, email, telefono, password_hash, rol, acepta_notificaciones) VALUES
('72345678',    'DNI', 'Maria Torres Quispe',     'maria.torres@correo.test',  '987654321', '$2b$10$FAKEHASHmariaXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX', 'CIUDADANO', 1),
('45678912',    'DNI', 'Carlos Ramos Diaz',       'carlos.ramos@correo.test',  '976543210', '$2b$10$FAKEHASHcarlosXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX', 'CIUDADANO', 1),
('20123456789', 'RUC', 'Bodega Los Andes S.A.C.', 'contacto@bodegaandes.test', '965432109', '$2b$10$FAKEHASHbodegaXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX', 'CIUDADANO', 1),
('40000001',    'DNI', 'Admin PlazoPago',         'admin@plazopago.test',      NULL,        '$2b$10$FAKEHASHadminXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',  'ADMIN',     1);

INSERT INTO deuda (usuario_id, entidad_id, concepto, monto, fecha_vencimiento, estado, elegible_fraccionamiento) VALUES
(1, 1, 'Impuesto a la renta 2025',    850.00,  '2026-11-05', 'PENDIENTE',   1),
(1, 2, 'Papeleta de transito C-14',   462.00,  '2026-10-20', 'PENDIENTE',   0),
(1, 4, 'Arbitrios municipales 2026',  600.00,  '2026-12-15', 'FRACCIONADO', 0),
(2, 4, 'Impuesto predial 2026',       320.50,  '2026-11-30', 'PENDIENTE',   1),
(2, 2, 'Multa de transito',           215.00,  '2026-09-30', 'PAGADA',      0),
(3, 1, 'IGV septiembre 2026',        2450.00,  '2026-10-25', 'PENDIENTE',   1),
(3, 1, 'Renta mensual agosto 2026',  1800.00,  '2026-09-18', 'PAGADA',      0);

INSERT INTO tarjeta (usuario_id, token, ultimos4, marca, consentimiento_en) VALUES
(1, 'tok_test_maria_0001',  '4242', 'VISA',       GETDATE()),
(2, 'tok_test_carlos_0001', '5100', 'MASTERCARD', GETDATE()),
(3, 'tok_test_bodega_0001', '1111', 'VISA',       GETDATE());

-- Deuda 3 (arbitrios) fraccionada en 3 cuotas de S/ 200
INSERT INTO fraccionamiento (deuda_id, nro_cuotas, estado) VALUES
(3, 3, 'ACTIVO');

INSERT INTO cuota (fraccionamiento_id, numero, monto, fecha_vencimiento, estado) VALUES
(1, 1, 200.00, '2026-10-15', 'PAGADA'),
(1, 2, 200.00, '2026-11-15', 'PENDIENTE'),
(1, 3, 200.00, '2026-12-15', 'PENDIENTE');

INSERT INTO pago (usuario_id, deuda_id, cuota_id, tarjeta_id, monto, estado, referencia_unica, codigo_verificacion, fecha) VALUES
(2, 5,    NULL, 2, 215.00,  'APROBADO',  'REF-20260930-0001', 'VER-A1B2C3', '2026-09-30T10:15:00'),
(3, 7,    NULL, 3, 1800.00, 'APROBADO',  'REF-20260918-0002', 'VER-D4E5F6', '2026-09-18T09:00:00'),
(1, NULL, 1,    1, 200.00,  'APROBADO',  'REF-20261015-0003', 'VER-G7H8I9', '2026-10-15T08:00:00'),
(1, 2,    NULL, 1, 462.00,  'RECHAZADO', 'REF-20261016-0004', NULL,         '2026-10-16T11:30:00');

-- Cobro automatico de la cuota 2 con la tarjeta de Maria
INSERT INTO pago_programado (cuota_id, tarjeta_id, activo) VALUES
(2, 1, 1);

INSERT INTO notificacion (usuario_id, canal, tipo, mensaje) VALUES
(1, 'CORREO', 'RECORDATORIO_5D', 'Tu papeleta de transito vence en 5 dias.'),
(2, 'SMS',    'PAGO_EXITOSO',    'Tu pago de S/ 215.00 fue aprobado.');

INSERT INTO log_auditoria (usuario_id, evento, detalle, ip) VALUES
(1, 'LOGIN_FALLIDO',  'Contrasena incorrecta (intento 1)',                  '190.12.34.56'),
(2, 'IDOR_DETECTADO', 'Intento de consultar deudas del documento 72345678', '190.12.34.99');
GO

-- =====================================================================
-- TRIGGERS: log de auditoria inmutable (se crean al final, despues de insertar los datos)
-- =====================================================================

CREATE TRIGGER trg_log_auditoria_no_update
ON log_auditoria
INSTEAD OF UPDATE
AS
BEGIN
    THROW 50001, 'log_auditoria es inmutable', 1;
END;
GO

CREATE TRIGGER trg_log_auditoria_no_delete
ON log_auditoria
INSTEAD OF DELETE
AS
BEGIN
    THROW 50002, 'log_auditoria es inmutable', 1;
END;
GO

-- =====================================================================
-- VERIFICACION: filas por tabla (esperado: 4,4,7,3,1,3,4,1,2,2,0)
-- =====================================================================

SELECT 'entidad' AS tabla, COUNT(*) AS filas FROM entidad
UNION ALL SELECT 'usuario', COUNT(*) FROM usuario
UNION ALL SELECT 'deuda', COUNT(*) FROM deuda
UNION ALL SELECT 'tarjeta', COUNT(*) FROM tarjeta
UNION ALL SELECT 'fraccionamiento', COUNT(*) FROM fraccionamiento
UNION ALL SELECT 'cuota', COUNT(*) FROM cuota
UNION ALL SELECT 'pago', COUNT(*) FROM pago
UNION ALL SELECT 'pago_programado', COUNT(*) FROM pago_programado
UNION ALL SELECT 'notificacion', COUNT(*) FROM notificacion
UNION ALL SELECT 'log_auditoria', COUNT(*) FROM log_auditoria
UNION ALL SELECT 'recuperacion_password', COUNT(*) FROM recuperacion_password;
