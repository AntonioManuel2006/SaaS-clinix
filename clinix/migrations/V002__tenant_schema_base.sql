-- ══════════════════════════════════════════════
-- V002 — SCHEMA TENANT — tablas por clínica
-- Se ejecuta dentro del schema del tenant
-- ══════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS profesionales (
  id           UUID         DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id      UUID         NOT NULL,
  nombre       VARCHAR(200) NOT NULL,
  especialidad VARCHAR(100),
  color        VARCHAR(7)   DEFAULT '#0DA896',
  activo       BOOLEAN      NOT NULL DEFAULT true,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS servicios (
  id           UUID         DEFAULT gen_random_uuid() PRIMARY KEY,
  nombre       VARCHAR(200) NOT NULL,
  descripcion  TEXT,
  precio_base  DECIMAL(8,2) NOT NULL,
  duracion_min INTEGER      NOT NULL DEFAULT 30,
  activo       BOOLEAN      NOT NULL DEFAULT true,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pacientes (
  id               UUID         DEFAULT gen_random_uuid() PRIMARY KEY,
  nombre           VARCHAR(100) NOT NULL,
  apellidos        VARCHAR(100) NOT NULL,
  fecha_nacimiento DATE,
  sexo             CHAR(1),
  dni_enc          TEXT,
  telefono         VARCHAR(20),
  email            VARCHAR(255),
  direccion        TEXT,
  alergias_enc     TEXT,
  notas            TEXT,
  activo           BOOLEAN      NOT NULL DEFAULT true,
  importado_at     TIMESTAMPTZ,
  created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pacientes_email    ON pacientes(email) WHERE email IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_pacientes_telefono ON pacientes(telefono) WHERE telefono IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_pacientes_nombre   ON pacientes(nombre, apellidos);

CREATE TABLE IF NOT EXISTS citas (
  id               UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  paciente_id      UUID        NOT NULL REFERENCES pacientes(id) ON DELETE RESTRICT,
  profesional_id   UUID        NOT NULL REFERENCES profesionales(id),
  servicio_id      UUID        REFERENCES servicios(id),
  fecha_hora       TIMESTAMPTZ NOT NULL,
  duracion_min     INTEGER     NOT NULL DEFAULT 30,
  estado           VARCHAR(20) NOT NULL DEFAULT 'pendiente',
  sala             VARCHAR(100),
  notas            TEXT,
  recordatorio_24h BOOLEAN     NOT NULL DEFAULT false,
  recordatorio_2h  BOOLEAN     NOT NULL DEFAULT false,
  cancelada_motivo TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_citas_fecha       ON citas(fecha_hora);
CREATE INDEX IF NOT EXISTS idx_citas_paciente    ON citas(paciente_id);
CREATE INDEX IF NOT EXISTS idx_citas_profesional ON citas(profesional_id);
CREATE INDEX IF NOT EXISTS idx_citas_estado      ON citas(estado);
CREATE INDEX IF NOT EXISTS idx_citas_recordatorio ON citas(fecha_hora)
  WHERE recordatorio_24h = false AND estado NOT IN ('cancelada','completada');

ALTER TABLE citas ENABLE ROW LEVEL SECURITY;
CREATE POLICY citas_by_rol ON citas USING (
  current_setting('app.current_rol', true) IN ('admin', 'recepcionista', 'superadmin')
  OR profesional_id::text = current_setting('app.current_user_id', true)
);

CREATE TABLE IF NOT EXISTS historiales (
  id              UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  paciente_id     UUID        NOT NULL REFERENCES pacientes(id) ON DELETE RESTRICT,
  profesional_id  UUID        NOT NULL REFERENCES profesionales(id),
  cita_id         UUID        REFERENCES citas(id),
  motivo_enc      TEXT        NOT NULL,
  diagnostico_enc TEXT,
  tratamiento_enc TEXT,
  observaciones   TEXT,
  fecha           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_historiales_paciente ON historiales(paciente_id, fecha DESC);

CREATE TABLE IF NOT EXISTS documentos_paciente (
  id          UUID         DEFAULT gen_random_uuid() PRIMARY KEY,
  paciente_id UUID         NOT NULL REFERENCES pacientes(id) ON DELETE CASCADE,
  nombre      VARCHAR(200) NOT NULL,
  tipo        VARCHAR(50),
  storage_key VARCHAR(500) NOT NULL,
  mime_type   VARCHAR(100),
  tamanyo_kb  INTEGER,
  subido_por  UUID         NOT NULL,
  subido_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS facturas (
  id             UUID         DEFAULT gen_random_uuid() PRIMARY KEY,
  numero         VARCHAR(20)  NOT NULL UNIQUE,
  paciente_id    UUID         NOT NULL REFERENCES pacientes(id),
  cita_id        UUID         REFERENCES citas(id),
  profesional_id UUID         REFERENCES profesionales(id),
  subtotal       DECIMAL(8,2) NOT NULL,
  descuento      DECIMAL(8,2) NOT NULL DEFAULT 0,
  iva_pct        DECIMAL(5,2) NOT NULL DEFAULT 0,
  total          DECIMAL(8,2) NOT NULL,
  estado         VARCHAR(20)  NOT NULL DEFAULT 'borrador',
  metodo_pago    VARCHAR(30),
  notas          TEXT,
  emitida_at     TIMESTAMPTZ,
  cobrada_at     TIMESTAMPTZ,
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_facturas_paciente ON facturas(paciente_id);
CREATE INDEX IF NOT EXISTS idx_facturas_estado   ON facturas(estado);
CREATE INDEX IF NOT EXISTS idx_facturas_fecha    ON facturas(created_at DESC);

CREATE TABLE IF NOT EXISTS lineas_factura (
  id          UUID         DEFAULT gen_random_uuid() PRIMARY KEY,
  factura_id  UUID         NOT NULL REFERENCES facturas(id) ON DELETE CASCADE,
  servicio_id UUID         REFERENCES servicios(id),
  descripcion VARCHAR(200) NOT NULL,
  precio_unit DECIMAL(8,2) NOT NULL,
  cantidad    INTEGER      NOT NULL DEFAULT 1,
  subtotal    DECIMAL(8,2) NOT NULL
);

CREATE TABLE IF NOT EXISTS schema_migrations (
  version     INTEGER      NOT NULL PRIMARY KEY,
  nombre      VARCHAR(200),
  aplicada_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
