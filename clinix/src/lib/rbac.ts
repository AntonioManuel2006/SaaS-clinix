export const ROLES = {
  SUPERADMIN:    'superadmin',
  ADMIN:         'admin',
  MEDICO:        'medico',
  RECEPCIONISTA: 'recepcionista',
} as const;

type Rol = typeof ROLES[keyof typeof ROLES];

const PERMISOS: Record<string, Rol[]> = {
  'citas:read':              ['superadmin','admin','medico','recepcionista'],
  'citas:create':            ['superadmin','admin','medico','recepcionista'],
  'citas:update':            ['superadmin','admin','medico','recepcionista'],
  'citas:delete':            ['superadmin','admin'],
  'pacientes:read':          ['superadmin','admin','medico','recepcionista'],
  'pacientes:create':        ['superadmin','admin','medico','recepcionista'],
  'pacientes:update':        ['superadmin','admin','medico'],
  'pacientes:delete':        ['superadmin','admin'],
  'historiales:read':        ['superadmin','admin','medico'],
  'historiales:create':      ['superadmin','admin','medico'],
  'historiales:update':      ['superadmin','admin','medico'],
  'historiales:delete':      ['superadmin','admin'],
  'facturas:read':           ['superadmin','admin','medico','recepcionista'],
  'facturas:create':         ['superadmin','admin','recepcionista'],
  'facturas:update':         ['superadmin','admin'],
  'facturas:delete':         ['superadmin','admin'],
  'servicios:manage':        ['superadmin','admin'],
  'profesionales:manage':    ['superadmin','admin'],
  'admin:all':               ['superadmin'],
};

export function canDo(rol: string, permiso: string): boolean {
  return (PERMISOS[permiso] ?? []).includes(rol as Rol);
}

export function checkPermiso(rol: string, permiso: string): void {
  if (!canDo(rol, permiso)) {
    throw new PermisoError(`Rol '${rol}' no tiene permiso '${permiso}'`);
  }
}

export class PermisoError extends Error {
  status = 403;
  constructor(msg: string) {
    super(msg);
    this.name = 'PermisoError';
  }
}
