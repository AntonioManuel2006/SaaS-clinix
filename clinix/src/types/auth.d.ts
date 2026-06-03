export type Rol = 'superadmin' | 'admin' | 'medico' | 'recepcionista';

export interface User {
  id: string;
  tenant_id: string;
  email: string;
  rol: Rol;
  nombre?: string;
  activo: boolean;
  totp_activo: boolean;
  last_login_at?: string;
  created_at: string;
}

export interface AuthContext {
  userId: string;
  tenantId: string;
  tenantSchema: string;
  email: string;
  rol: Rol;
}
