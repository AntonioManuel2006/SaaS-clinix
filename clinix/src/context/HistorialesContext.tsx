"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

export type TipoHistorial = "consulta" | "revision" | "urgencia" | "primera";

export interface Historial {
  id: string;
  paciente: string;
  initials: string;
  profesional: string;
  fecha: string;       // "12 may 2025"
  fechaISO: string;    // YYYY-MM-DD
  motivo: string;
  diagnostico: string;
  tratamiento: string;
  observaciones?: string;
  tipo: TipoHistorial;
  cifrado: boolean;
}

interface HistorialesCtx {
  historiales: Historial[];
  addHistorial: (h: Historial) => void;
  removeHistorial: (id: string) => void;
}

const Ctx    = createContext<HistorialesCtx | null>(null);
const LS_KEY = "clinix_historiales_v2";


function readLS(): Historial[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? (JSON.parse(raw) as Historial[]) : [];
  } catch { return []; }
}

export function HistorialesProvider({ children }: { children: ReactNode }) {
  const [historiales, setHistoriales] = useState<Historial[]>(readLS);

  function addHistorial(h: Historial) {
    setHistoriales(prev => {
      const next = [h, ...prev];
      try { localStorage.setItem(LS_KEY, JSON.stringify(next)); } catch { /* sin espacio */ }
      return next;
    });
  }

  function removeHistorial(id: string) {
    setHistoriales(prev => {
      const next = prev.filter(h => h.id !== id);
      try { localStorage.setItem(LS_KEY, JSON.stringify(next)); } catch { /* sin espacio */ }
      return next;
    });
  }

  return <Ctx.Provider value={{ historiales, addHistorial, removeHistorial }}>{children}</Ctx.Provider>;
}

export function useHistoriales() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useHistoriales debe usarse dentro de HistorialesProvider");
  return ctx;
}
