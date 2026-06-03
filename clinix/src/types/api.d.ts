export interface ApiError {
  error: string;
  details?: unknown;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ImportResult {
  importados: number;
  advertencias: number;
  errores: Array<{ fila: number; campo?: string; mensaje: string }>;
}
