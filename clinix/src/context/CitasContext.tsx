"use client";

import { createContext, useContext, useState, useEffect, type ReactNode } from "react";

export interface Cita {
  id: string;
  pacienteId: string;
  pacienteNombre: string;
  pacienteIniciales: string;
  servicio: string;
  duracionMin: number;
  fecha: string;      // YYYY-MM-DD
  hora: string;       // HH:mm
  status: "pendiente" | "confirmada" | "sala_espera" | "completada" | "cancelada";
  notas?: string;
}

interface CitasCtx {
  citas: Cita[];
  addCita: (c: Cita) => void;
  updateStatus: (id: string, status: Cita["status"]) => void;
}

const Ctx = createContext<CitasCtx | null>(null);
const LS_KEY = "clinix_citas";

export function CitasProvider({ children }: { children: ReactNode }) {
  const [citas, setCitas] = useState<Cita[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const raw = localStorage.getItem(LS_KEY);
      return raw ? (JSON.parse(raw) as Cita[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try { localStorage.setItem(LS_KEY, JSON.stringify(citas)); } catch { /* sin espacio */ }
  }, [citas]);

  function addCita(c: Cita) {
    setCitas(prev => [...prev, c]);
  }

  function updateStatus(id: string, status: Cita["status"]) {
    setCitas(prev => {
      const next = prev.map(c => c.id === id ? { ...c, status } : c);
      try { localStorage.setItem(LS_KEY, JSON.stringify(next)); } catch { /* sin espacio */ }
      return next;
    });
  }

  return <Ctx.Provider value={{ citas, addCita, updateStatus }}>{children}</Ctx.Provider>;
}

export function useCitas() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useCitas debe usarse dentro de CitasProvider");
  return ctx;
}
