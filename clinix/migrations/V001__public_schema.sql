-- ══════════════════════════════════════════════
-- V001 — SCHEMA PUBLIC — tablas del sistema
-- ══════════════════════════════════════════════

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS tenants (
  id                 UUID         DEFAULT gen_random_uuid() PRIMARY KEY,
  nombre             VARCHAR(200) NOT NULL,
  slug               VARCHAR(100) UNIQUE NOT NULL,
  schema_name        VARCHAR(100) UNIQUE NOT NULL,
  plan               VARCHAR(20)  NOT NULL DEFAULT 'trial',
  email_contacto     VARCHAR(255) NOT NULL,
  telefono           VARCHAR(20),
  activo             BOOLEAN      NOT NULL DEFAULT true,
  stripe_customer_id VARCHAR(100),
  stripe_sub_id      VARCHAR(100),
  trial_ends_at      TIMESTAMPTZ,
  created_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
  id              UUID         DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id       UUID         NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  email           VARCHAR(255) UNIQUE NOT NULL,
  password_hash   VARCHAR(255) NOT NULL,
  rol             VARCHAR(20)  NOT NULL,
  nombre          VARCHAR(200),
  activo          BOOLEAN      NOT NULL DEFAULT true,
  totp_secret_enc TEXT,
  totp_activo     BOOLEAN      NOT NULL DEFAULT false,
  backup_codes    TEXT[],
  last_login_at   TIMESTAMPTZ,
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS refresh_tokens (
  id          UUID         DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id     UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash  VARCHAR(255) NOT NULL UNIQUE,
  expires_at  TIMESTAMPTZ  NOT NULL,
  used_at     TIMESTAMPTZ,
  revoked     BOOLEAN      NOT NULL DEFAULT false,
  ip_address  INET,
  user_agent  TEXT,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS subscriptions (
  id                 UUID         DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id          UUID         NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  stripe_sub_id      VARCHAR(100) UNIQUE,
  stripe_customer_id VARCHAR(100),
  plan               VARCHAR(20)  NOT NULL,
  precio_mensual     DECIMAL(8,2) NOT NULL,
  estado             VARCHAR(20)  NOT NULL DEFAULT 'active',
  periodo_inicio     DATE,
  periodo_fin        DATE,
  cancel_at          TIMESTAMPTZ,
  created_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id         UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id    UUID        NOT NULL,
  tenant_id  UUID        NOT NULL,
  action     VARCHAR(50) NOT NULL,
  tabla      VARCHAR(100),
  record_id  UUID,
  payload    JSONB,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

REVOKE UPDATE, DELETE ON audit_logs FROM PUBLIC;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY audit_insert_only ON audit_logs FOR INSERT WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_users_tenant       ON users(tenant_id);
CREATE INDEX IF NOT EXISTS idx_users_email        ON users(email);
CREATE INDEX IF NOT EXISTS idx_refresh_token_hash ON refresh_tokens(token_hash);
CREATE INDEX IF NOT EXISTS idx_refresh_user       ON refresh_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_tenant_date  ON audit_logs(tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_user_date    ON audit_logs(user_id, created_at DESC);
