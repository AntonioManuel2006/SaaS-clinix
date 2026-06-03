"use client";

import { useMemo, useState } from "react";
import {
  Calendar, Users, TrendingUp, CheckCircle2,
  ArrowUpRight, Clock, Plus, ChevronRight,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import NuevaCitaModal from "@/components/modals/NuevaCitaModal";
import CitaSheet, { type CitaData } from "@/components/sheets/CitaSheet";
import WeeklyChart from "@/components/dashboard/WeeklyChart";
import { useCitas, type Cita } from "@/context/CitasContext";
import { usePacientes } from "@/context/PacientesContext";
import { toLocalYMD } from "@/lib/dates";

const statusConfig: Record<string, { label: string; className: string }> = {
  pendiente:   { label: "Pendiente",  className: "bg-amber-50 text-amber-700 border-amber-200/70" },
  confirmada:  { label: "Confirmada", className: "bg-blue-50 text-blue-700 border-blue-200/70" },
  sala_espera: { label: "En sala",    className: "bg-violet-50 text-violet-700 border-violet-200/70" },
  completada:  { label: "Completada", className: "bg-emerald-50 text-emerald-700 border-emerald-200/70" },
  cancelada:   { label: "Cancelada",  className: "bg-red-50 text-red-600 border-red-200/70" },
};

function citaToSheet(c: Cita): CitaData {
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

export default function DashboardPage() {
  const { citas }     = useCitas();
  const { pacientes } = usePacientes();

  const [sheetOpen, setSheetOpen]       = useState(false);
  const [selectedCita, setSelectedCita] = useState<CitaData | null>(null);

  const hoy     = toLocalYMD();
  const hoySolo = new Date().toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  const citasHoy = useMemo(
    () => citas.filter(c => c.fecha === hoy).sort((a, b) => a.hora.localeCompare(b.hora)),
    [citas, hoy]
  );

  const pacientesActivos = useMemo(() => pacientes.filter(p => p.activo).length, [pacientes]);

  const citasMes = useMemo(() => {
    const mes = hoy.slice(0, 7); // "YYYY-MM"
    return citas.filter(c => c.fecha.startsWith(mes)).length;
  }, [citas, hoy]);

  const kpis = [
    {
      title: "Citas hoy",         value: String(citasHoy.length),
      icon: Calendar,    iconColor: "text-blue-600",    iconBg: "bg-blue-50",
      note: citasHoy.length === 1 ? "1 cita programada" : `${citasHoy.length} citas programadas`,
    },
    {
      title: "Pacientes activos", value: String(pacientesActivos),
      icon: Users,       iconColor: "text-violet-600",  iconBg: "bg-violet-50",
      note: `${pacientes.length} registrados en total`,
    },
    {
      title: "Citas este mes",    value: String(citasMes),
      icon: TrendingUp,  iconColor: "text-emerald-600", iconBg: "bg-emerald-50",
      note: new Date().toLocaleDateString("es-ES", { month: "long", year: "numeric" }),
    },
    {
      title: "Completadas hoy",   value: String(citasHoy.filter(c => c.status === "completada").length),
      icon: CheckCircle2, iconColor: "text-amber-600",  iconBg: "bg-amber-50",
      note: `de ${citasHoy.length} citas de hoy`,
    },
  ];

  return (
    <div className="p-8 max-w-[1440px] animate-fade-up">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Buenos días, Dr. Rodríguez 👋
          </h1>
          <p className="text-slate-500 text-sm mt-0.5 capitalize">
            {hoySolo} · {citasHoy.length} {citasHoy.length === 1 ? "cita programada" : "citas programadas"} hoy
          </p>
        </div>
        <NuevaCitaModal
          trigger={
            <Button className="bg-blue-600 hover:bg-blue-700 text-white shadow-sm shadow-blue-600/20 gap-1.5 h-9 text-sm">
              <Plus className="w-4 h-4" />
              Nueva cita
            </Button>
          }
        />
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-4 gap-4 mb-7">
        {kpis.map((kpi, i) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.title} className="border-slate-100 shadow-sm animate-fade-up" style={{ animationDelay: `${i * 70}ms` }}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <p className="text-sm font-medium text-slate-500">{kpi.title}</p>
                  <div className={`w-8 h-8 rounded-lg ${kpi.iconBg} flex items-center justify-center shrink-0`}>
                    <Icon className={`w-[17px] h-[17px] ${kpi.iconColor}`} />
                  </div>
                </div>
                <p className="text-[1.8rem] font-bold text-slate-900 leading-none tracking-tight">
                  {kpi.value}
                </p>
                <p className="text-xs text-slate-400 mt-1 capitalize">{kpi.note}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Chart + side panel */}
      <div className="grid grid-cols-3 gap-5 mb-5">
        <WeeklyChart />

        <Card className="border-slate-100 shadow-sm animate-fade-up" style={{ animationDelay: "200ms" }}>
          <CardHeader className="px-5 pt-5 pb-3">
            <CardTitle className="text-[15px] font-semibold text-slate-900">Resumen</CardTitle>
            <p className="text-xs text-slate-400 capitalize">
              {new Date().toLocaleDateString("es-ES", { month: "long", year: "numeric" })}
            </p>
          </CardHeader>
          <CardContent className="px-5 pb-5 space-y-4">
            {[
              { label: "Citas este mes",      value: citasMes,          total: Math.max(citasMes, 10), color: "bg-blue-500" },
              { label: "Pacientes activos",   value: pacientesActivos,  total: Math.max(pacientes.length, 1), color: "bg-violet-500" },
              { label: "Citas hoy",           value: citasHoy.length,   total: Math.max(citasHoy.length, 5), color: "bg-emerald-500" },
            ].map(({ label, value, total, color }) => (
              <div key={label}>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-600 font-medium">{label}</span>
                  <span className="text-slate-800 font-semibold tabular-nums">{value}</span>
                </div>
                <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${color} rounded-full transition-all duration-700`}
                    style={{ width: total > 0 ? `${Math.min(100, Math.round((value / total) * 100))}%` : "0%" }}
                  />
                </div>
              </div>
            ))}

            {citas.length === 0 && (
              <div className="pt-2">
                <Separator className="opacity-50 mb-4" />
                <p className="text-xs text-slate-400 text-center">
                  Crea tu primera cita para ver actividad aquí
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Today's appointments */}
      <Card className="border-slate-100 shadow-sm animate-fade-up" style={{ animationDelay: "250ms" }}>
        <CardHeader className="px-5 pt-5 pb-4">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-[15px] font-semibold text-slate-900">Citas de hoy</CardTitle>
              <p className="text-xs text-slate-400 mt-0.5 capitalize">
                {new Date().toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" })}
                {" · "}{citasHoy.length} {citasHoy.length === 1 ? "cita" : "citas"}
              </p>
            </div>
            <Button variant="ghost" className="h-8 text-xs text-blue-600 hover:text-blue-700 hover:bg-blue-50 gap-0.5 pr-2">
              Ver agenda completa <ChevronRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </CardHeader>
        <Separator className="opacity-50" />
        <CardContent className="p-0">
          {citasHoy.length === 0 ? (
            <div className="py-12 text-center">
              <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-3">
                <Calendar className="w-5 h-5 text-slate-400" />
              </div>
              <p className="text-sm font-medium text-slate-500">Sin citas hoy</p>
              <p className="text-xs text-slate-400 mt-1">Pulsa "Nueva cita" para añadir una</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-50">
              {citasHoy.map((cita, i) => {
                const status = statusConfig[cita.status];
                return (
                  <div
                    key={cita.id}
                    onClick={() => { setSelectedCita(citaToSheet(cita)); setSheetOpen(true); }}
                    className="flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50/80 transition-colors cursor-pointer group animate-fade-up"
                    style={{ animationDelay: `${300 + i * 45}ms` }}
                  >
                    <div className="w-14 shrink-0">
                      <p className="text-sm font-semibold text-slate-900 tabular-nums">{cita.hora}</p>
                      <p className="text-[11px] text-slate-400 flex items-center gap-0.5 mt-0.5">
                        <Clock className="w-2.5 h-2.5" />{cita.duracionMin} min
                      </p>
                    </div>
                    <Avatar className="w-8 h-8 shrink-0">
                      <AvatarFallback className="bg-slate-100 text-slate-600 text-xs font-semibold">
                        {cita.pacienteIniciales}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">{cita.pacienteNombre}</p>
                      <p className="text-xs text-slate-400 truncate">{cita.servicio}</p>
                    </div>
                    <Badge variant="outline" className={`text-[11px] font-medium px-2 py-0.5 shrink-0 ${status.className}`}>
                      {status.label}
                    </Badge>
                    <ChevronRight className="w-4 h-4 text-slate-200 group-hover:text-slate-400 shrink-0 transition-colors" />
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <CitaSheet cita={selectedCita} open={sheetOpen} onOpenChange={setSheetOpen} />
    </div>
  );
}
