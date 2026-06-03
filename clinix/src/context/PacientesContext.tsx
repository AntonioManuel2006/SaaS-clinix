"use client";

import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react";

export interface Paciente {
  id: string;
  nombre: string;
  apellidos: string;
  telefono?: string | null;
  email?: string | null;
  fecha_nacimiento?: string | null;
  activo: boolean;
  created_at: string;
  tiene_alergias?: boolean;
  notas?: string | null;
}

interface PacientesCtx {
  pacientes: Paciente[];
  loading: boolean;
  reload: () => Promise<void>;
  addPaciente: (p: Paciente) => void;
  buscar: (q: string) => Paciente[];
}

const Ctx    = createContext<PacientesCtx | null>(null);
const LS_KEY = "clinix_pacientes";

function readCache(): Paciente[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? (JSON.parse(raw) as Paciente[]) : [];
  } catch { return []; }
}

function writeCache(data: Paciente[]) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(data)); } catch { /* sin espacio */ }
}

export function PacientesProvider({ children }: { children: ReactNode }) {
  // Arranca con la caché de localStorage para evitar parpadeo
  const [pacientes, setPacientes] = useState<Paciente[]>(readCache);
  const [loading, setLoading]     = useState(true);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/pacientes");
      if (res.ok) {
        const data: Paciente[] = await res.json();
        // Merge: los que vienen de la API + los creados solo en cliente (no en API)
        const apiIds = new Set(data.map(p => p.id));
        const soloLocales = readCache().filter(p => !apiIds.has(p.id));
        const merged = [...soloLocales, ...data];
        setPacientes(merged);
        writeCache(merged);
      }
    } catch {
      // sin conexión: mantener caché
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { reload(); }, [reload]);

  function addPaciente(p: Paciente) {
    setPacientes(prev => {
      const next = [p, ...prev];
      writeCache(next);
      return next;
    });
  }

  function buscar(q: string): Paciente[] {
    if (!q.trim()) return pacientes;
    const lower = q.toLowerCase();
    return pacientes.filter(p =>
      `${p.nombre} ${p.apellidos}`.toLowerCase().includes(lower) ||
      (p.telefono ?? "").includes(lower)
    );
  }

  return (
    <Ctx.Provider value={{ pacientes, loading, reload, addPaciente, buscar }}>
      {children}
    </Ctx.Provider>
  );
}

export function usePacientes() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("usePacientes debe usarse dentro de PacientesProvider");
  return ctx;
}
