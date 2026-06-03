import { dbQuery } from './db';

export type AuditAction = 'READ' | 'CREATE' | 'UPDATE' | 'DELETE' | 'LOGIN' | 'LOGOUT' | 'EXPORT' | 'IMPORT';

interface AuditParams {
  userId: string;
  tenantId: string;
  action: AuditAction;
  tabla?: string;
  recordId?: string;
  payload?: object;
  ip?: string;
  userAgent?: string;
}

export function logAction(params: AuditParams): void {
  dbQuery(
    `INSERT INTO audit_logs
     (user_id, tenant_id, action, tabla, record_id, payload, ip_address, user_agent)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [
      params.userId, params.tenantId, params.action,
      params.tabla ?? null, params.recordId ?? null,
      params.payload ? JSON.stringify(params.payload) : null,
      params.ip ?? null, params.userAgent ?? null,
    ]
  ).catch(err => console.error('Audit log error:', err));
}
