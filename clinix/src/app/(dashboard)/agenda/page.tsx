"use client";

import { useState, useMemo } from "react";
import { ChevronLeft, ChevronRight, Plus, Clock, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import NuevaCitaModal from "@/components/modals/NuevaCitaModal";
import CitaSheet, { type CitaData } from "@/components/sheets/CitaSheet";
import { useCitas, type Cita } from "@/context/CitasContext";
import { toLocalYMD } from "@/lib/dates";

const DAYS_LABEL = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const HOURS      = Array.from({ length: 13 }, (_, i) => i + 8);
const CELL_H     = 64;
const START_H    = 8;

const statusConfig: Record<string, { bg: string; border: string; text: string; dot: string; label: string }> = {
  pendiente:   { bg: "bg-amber-50",   border: "border-amber-200",   text: "text-amber-700",   dot: "bg-amber-400",   label: "Pendiente" },
  confirmada:  { bg: "bg-blue-50",    border: "border-blue-200",    text: "text-blue-700",    dot: "bg-blue-500",    label: "Confirmada" },
  sala_espera: { bg: "bg-violet-50",  border: "border-violet-200",  text: "text-violet-700",  dot: "bg-violet-500",  label: "En sala" },
  completada:  { bg: "bg-emerald-50", border: "border-emerald-200", text: "text-emerald-700", dot: "bg-emerald-500", label: "Completada" },
  cancelada:   { bg: "bg-red-50",     border: "border-red-200",     text: "text-red-600",     dot: "bg-red-400",     label: "Cancelada" },
};

// Lunes de la semana que contiene `date`
function getMondayOf(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay(); // 0=Dom, 1=Lun...
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function addDays(date: Date, n: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

const toYMD = toLocalYMD;

function topPx(h: number, m: number)  { return ((h - START_H) + m / 60) * CELL_H; }
function heightPx(min: number)        { return Math.max((min / 60) * CELL_H - 4, 32); }

function citaToSheetData(c: Cita): CitaData {
  return {
    id:       c.id,
    patient:  c.pacienteNombre,
    initials: c.pacienteIniciales,
    service:  c.servicio,
    status:   c.status,
    time:     c.hora,
    duration: `${c.duracionMin} min`,
  };
}

export default function AgendaPage() {
  const { citas } = useCitas();

  const [weekStart, setWeekStart]   = useState(() => getMondayOf(new Date()));
  const [selectedDay, setSelectedDay] = useState(0);
  const [sheetOpen, setSheetOpen]   = useState(false);
  const [selectedCita, setSelectedCita] = useState<CitaData | null>(null);

  // Fechas de la semana (Lun → Sáb)
  const weekDates = useMemo(
    () => Array.from({ length: 6 }, (_, i) => addDays(weekStart, i)),
    [weekStart]
  );

  // Citas de la semana indexadas por día (0=Lun … 5=Sáb)
  const citasByDay = useMemo(() => {
    const map: Record<number, Cita[]> = { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [] };
    citas.forEach(c => {
      const idx = weekDates.findIndex(d => toYMD(d) === c.fecha);
      if (idx >= 0) map[idx].push(c);
    });
    return map;
  }, [citas, weekDates]);

  const dayAppts = citasByDay[selectedDay] ?? [];

  // Hora actual para la línea roja
  const now    = new Date();
  const nowTop = topPx(now.getHours(), now.getMinutes());
  const nowInRange = now.getHours() >= START_H && now.getHours() < START_H + HOURS.length;

  const mesAnyo = weekDates[0].toLocaleDateString("es-ES", { month: "long", year: "numeric" });
  const rangoLabel = `${weekDates[0].getDate()} – ${weekDates[5].getDate()} de ${mesAnyo}`;

  return (
    <div className="h-screen flex flex-col animate-fade-in">
      {/* Top bar */}
      <div className="px-8 py-5 border-b border-slate-200/70 bg-white flex items-center justify-between shrink-0">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Agenda</h1>
          <p className="text-slate-400 text-xs mt-0.5 capitalize">{rangoLabel}</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden">
            <button
              className="px-2.5 py-1.5 hover:bg-slate-50 text-slate-500 transition-colors"
              onClick={() => { setWeekStart(w => addDays(w, -7)); setSelectedDay(0); }}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 border-x border-slate-200 transition-colors"
              onClick={() => { setWeekStart(getMondayOf(new Date())); setSelectedDay(0); }}
            >
              Hoy
            </button>
            <button
              className="px-2.5 py-1.5 hover:bg-slate-50 text-slate-500 transition-colors"
              onClick={() => { setWeekStart(w => addDays(w, 7)); setSelectedDay(0); }}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <NuevaCitaModal
            trigger={
              <Button className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5 h-8 text-xs shadow-sm shadow-blue-600/20">
                <Plus className="w-3.5 h-3.5" />
                Nueva cita
              </Button>
            }
          />
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Day selector */}
        <div className="w-[200px] shrink-0 bg-white border-r border-slate-200/70 flex flex-col">
          <div className="p-4 border-b border-slate-100">
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-widest mb-3 capitalize">
              {weekDates[0].toLocaleDateString("es-ES", { month: "long", year: "numeric" })}
            </p>
            <div className="space-y-1">
              {DAYS_LABEL.map((label, i) => {
                const count      = citasByDay[i]?.length ?? 0;
                const isSelected = selectedDay === i;
                const isToday    = toYMD(weekDates[i]) === toYMD(new Date());
                return (
                  <button
                    key={i}
                    onClick={() => setSelectedDay(i)}
                    className={cn(
                      "w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm transition-all",
                      isSelected
                        ? "bg-blue-600 text-white shadow-sm shadow-blue-600/20"
                        : "hover:bg-slate-50 text-slate-700"
                    )}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="font-medium">{label}</span>
                      <span className={cn(
                        "text-xs font-semibold w-5 h-5 rounded-full flex items-center justify-center",
                        isSelected ? "bg-white/20 text-white"
                          : isToday ? "bg-blue-100 text-blue-600"
                          : "text-slate-500"
                      )}>
                        {weekDates[i].getDate()}
                      </span>
                    </div>
                    {count > 0 && (
                      <span className={cn(
                        "text-[11px] font-semibold px-1.5 py-0.5 rounded-full",
                        isSelected ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500"
                      )}>
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-4 mt-auto">
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-widest mb-3">Estados</p>
            <div className="space-y-2">
              {Object.entries(statusConfig).map(([, cfg]) => (
                <div key={cfg.label} className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${cfg.dot}`} />
                  <span className="text-xs text-slate-500">{cfg.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Calendar grid */}
        <div className="flex-1 overflow-y-auto bg-slate-50">
          <div className="relative" style={{ height: `${HOURS.length * CELL_H + 32}px` }}>

            {/* Hour lines */}
            {HOURS.map((hour, i) => (
              <div key={hour} className="absolute left-0 right-0 flex items-start" style={{ top: `${i * CELL_H + 16}px` }}>
                <div className="w-16 shrink-0 text-right pr-4">
                  <span className="text-[11px] font-medium text-slate-400 tabular-nums">{hour}:00</span>
                </div>
                <div className="flex-1 border-t border-slate-200/70" />
              </div>
            ))}

            {/* Half-hour dashes */}
            {HOURS.slice(0, -1).map((hour) => (
              <div
                key={`half-${hour}`}
                className="absolute left-16 right-0 border-t border-dashed border-slate-100"
                style={{ top: `${(hour - START_H) * CELL_H + CELL_H / 2 + 16}px` }}
              />
            ))}

            {/* Current time line */}
            {nowInRange && toYMD(weekDates[selectedDay]) === toYMD(new Date()) && (
              <div className="absolute left-16 right-0 flex items-center z-20" style={{ top: `${nowTop + 16}px` }}>
                <div className="w-2 h-2 rounded-full bg-blue-600 -ml-1 shadow-md shadow-blue-600/40 shrink-0" />
                <div className="flex-1 border-t-2 border-blue-500" />
              </div>
            )}

            {/* Appointments */}
            {dayAppts.map((cita, i) => {
              const [h, m] = cita.hora.split(":").map(Number);
              const cfg    = statusConfig[cita.status];
              return (
                <div
                  key={cita.id}
                  onClick={() => { setSelectedCita(citaToSheetData(cita)); setSheetOpen(true); }}
                  className={cn(
                    "absolute left-20 right-6 rounded-lg border px-3 py-2 cursor-pointer",
                    "transition-all duration-150 hover:shadow-md hover:-translate-y-px hover:brightness-95",
                    "animate-fade-up",
                    cfg.bg, cfg.border
                  )}
                  style={{
                    top:    `${topPx(h, m) + 16}px`,
                    height: `${heightPx(cita.duracionMin)}px`,
                    animationDelay: `${i * 50}ms`,
                  }}
                >
                  <div className="flex items-start gap-2 h-full overflow-hidden">
                    <div className={`w-1 rounded-full shrink-0 ${cfg.dot} mt-0.5`} style={{ height: "calc(100% - 4px)" }} />
                    <div className="flex-1 min-w-0">
                      <p className={cn("text-xs font-semibold truncate leading-tight", cfg.text)}>
                        {cita.pacienteNombre}
                      </p>
                      {heightPx(cita.duracionMin) > 36 && (
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">{cita.servicio}</p>
                      )}
                      {heightPx(cita.duracionMin) > 52 && (
                        <p className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
                          <Clock className="w-2.5 h-2.5" />
                          {cita.hora} · {cita.duracionMin} min
                        </p>
                      )}
                    </div>
                    <div className="shrink-0 w-5 h-5 rounded-full bg-white/70 flex items-center justify-center text-[9px] font-bold text-slate-600">
                      {cita.pacienteIniciales}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Empty state */}
            {dayAppts.length === 0 && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="text-center animate-fade-up">
                  <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-3">
                    <User className="w-5 h-5 text-slate-400" />
                  </div>
                  <p className="text-sm font-medium text-slate-500">Sin citas este día</p>
                  <p className="text-xs text-slate-400 mt-1">Pulsa "Nueva cita" para añadir una</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <CitaSheet cita={selectedCita} open={sheetOpen} onOpenChange={setSheetOpen} />
    </div>
  );
}
