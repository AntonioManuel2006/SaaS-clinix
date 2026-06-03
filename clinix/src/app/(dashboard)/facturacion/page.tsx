"use client";

import { useState } from "react";
import {
  Search,
  Plus,
  ChevronRight,
  Filter,
  Download,
  TrendingUp,
  Clock,
  CheckCircle2,
  XCircle,
  FileText,
  Euro,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type Factura = {
  id: number;
  numero: string;
  paciente: string;
  initials: string;
  servicio: string;
  fecha: string;
  vencimiento: string;
  total: number;
  estado: "borrador" | "emitida" | "cobrada" | "anulada";
};

const facturas: Factura[] = [
  { id: 1, numero: "F-2025-0041", paciente: "María García López", initials: "MG", servicio: "Fisioterapia — 4 sesiones", fecha: "12 may 2025", vencimiento: "26 may 2025", total: 160, estado: "emitida" },
  { id: 2, numero: "F-2025-0040", paciente: "Pedro Sánchez Mora", initials: "PS", servicio: "Rehabilitación — 6 sesiones", fecha: "10 may 2025", vencimiento: "24 may 2025", total: 240, estado: "cobrada" },
  { id: 3, numero: "F-2025-0039", paciente: "Carlos Martínez Ruiz", initials: "CM", servicio: "Primera consulta + evaluación", fecha: "09 may 2025", vencimiento: "23 may 2025", total: 65, estado: "cobrada" },
  { id: 4, numero: "F-2025-0038", paciente: "Ana López García", initials: "AL", servicio: "Masaje deportivo — 2 sesiones", fecha: "08 may 2025", vencimiento: "22 may 2025", total: 90, estado: "cobrada" },
  { id: 5, numero: "F-2025-0037", paciente: "Laura Fernández Vega", initials: "LF", servicio: "Kinesiotaping + vendaje funcional", fecha: "07 may 2025", vencimiento: "21 may 2025", total: 75, estado: "emitida" },
  { id: 6, numero: "F-2025-0036", paciente: "Roberto Gil Santos", initials: "RG", servicio: "Electroterapia — 3 sesiones", fecha: "06 may 2025", vencimiento: "20 may 2025", total: 105, estado: "cobrada" },
  { id: 7, numero: "F-2025-0035", paciente: "Isabel Torres Vega", initials: "IT", servicio: "Punción seca — 2 sesiones", fecha: "05 may 2025", vencimiento: "19 may 2025", total: 110, estado: "cobrada" },
  { id: 8, numero: "F-2025-0034", paciente: "Juan Moreno López", initials: "JM", servicio: "Revisión mensual + ultrasonidos", fecha: "03 may 2025", vencimiento: "17 may 2025", total: 85, estado: "emitida" },
  { id: 9, numero: "F-2025-0033", paciente: "Carmen Ruiz Díaz", initials: "CR", servicio: "Terapia manual — 3 sesiones", fecha: "30 abr 2025", vencimiento: "14 may 2025", total: 135, estado: "anulada" },
  { id: 10, numero: "F-2025-0032", paciente: "Miguel Jiménez Pérez", initials: "MJ", servicio: "Kinesiotaping preventivo", fecha: "28 abr 2025", vencimiento: "12 may 2025", total: 55, estado: "cobrada" },
  { id: 11, numero: "F-2025-0042", paciente: "Sofía Morales Blanco", initials: "SM", servicio: "Primera consulta", fecha: "12 may 2025", vencimiento: "26 may 2025", total: 65, estado: "borrador" },
];

const estadoConfig: Record<string, { label: string; className: string; icon: React.ElementType }> = {
  borrador: { label: "Borrador", className: "bg-slate-50 text-slate-600 border-slate-200/70", icon: FileText },
  emitida: { label: "Emitida", className: "bg-amber-50 text-amber-700 border-amber-200/70", icon: Clock },
  cobrada: { label: "Cobrada", className: "bg-emerald-50 text-emerald-700 border-emerald-200/70", icon: CheckCircle2 },
  anulada: { label: "Anulada", className: "bg-red-50 text-red-600 border-red-200/70", icon: XCircle },
};

const filterOptions = ["Todas", "Borrador", "Emitida", "Cobrada", "Anulada"];

const kpis = [
  {
    label: "Emitido este mes",
    value: "3.840 €",
    sub: "47 facturas",
    icon: TrendingUp,
    iconColor: "text-blue-600",
    iconBg: "bg-blue-50",
  },
  {
    label: "Pendiente de cobro",
    value: "420 €",
    sub: "3 facturas",
    icon: Clock,
    iconColor: "text-amber-600",
    iconBg: "bg-amber-50",
  },
  {
    label: "Cobrado este mes",
    value: "3.420 €",
    sub: "43 facturas",
    icon: CheckCircle2,
    iconColor: "text-emerald-600",
    iconBg: "bg-emerald-50",
  },
  {
    label: "Ticket medio",
    value: "81,7 €",
    sub: "por factura",
    icon: Euro,
    iconColor: "text-violet-600",
    iconBg: "bg-violet-50",
  },
];

export default function FacturacionPage() {
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("Todas");

  const filtered = facturas.filter((f) => {
    const matchSearch =
      f.paciente.toLowerCase().includes(search.toLowerCase()) ||
      f.numero.toLowerCase().includes(search.toLowerCase()) ||
      f.servicio.toLowerCase().includes(search.toLowerCase());
    const matchFilter =
      activeFilter === "Todas" ||
      estadoConfig[f.estado]?.label === activeFilter;
    return matchSearch && matchFilter;
  });

  const totalFiltered = filtered.reduce((sum, f) => sum + f.total, 0);

  return (
    <div className="p-8 max-w-[1440px] animate-fade-up">
      {/* Header */}
      <div className="flex items-center justify-between mb-7">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Facturación</h1>
          <p className="text-slate-500 text-sm mt-0.5">Mayo 2025 · {facturas.length} facturas</p>
        </div>
        <div className="flex items-center gap-2">
          <button className="flex items-center gap-1.5 h-9 px-3 text-sm text-slate-600 border border-slate-200 rounded-lg bg-white hover:bg-slate-50 transition-colors font-medium">
            <Download className="w-3.5 h-3.5" />
            Exportar
          </button>
          <Button className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5 h-9 text-sm shadow-sm shadow-blue-600/20">
            <Plus className="w-4 h-4" />
            Nueva factura
          </Button>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-4 gap-4 mb-7">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label} className="border-slate-100 shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-2.5">
                  <p className="text-xs font-medium text-slate-500">{kpi.label}</p>
                  <div className={`w-7 h-7 rounded-lg ${kpi.iconBg} flex items-center justify-center shrink-0`}>
                    <Icon className={`w-3.5 h-3.5 ${kpi.iconColor}`} />
                  </div>
                </div>
                <p className="text-[1.6rem] font-bold text-slate-900 leading-none tracking-tight">
                  {kpi.value}
                </p>
                <p className="text-xs text-slate-400 mt-1">{kpi.sub}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Search + filters */}
      <div className="flex items-center gap-3 mb-5">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            placeholder="Buscar por número, paciente o servicio..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 bg-white border-slate-200 text-sm placeholder:text-slate-400 focus-visible:ring-blue-500/25 focus-visible:border-blue-500"
          />
        </div>
        <div className="flex items-center gap-1.5 p-1 bg-white border border-slate-200 rounded-lg">
          {filterOptions.map((f) => (
            <button
              key={f}
              onClick={() => setActiveFilter(f)}
              className={cn(
                "px-3 py-1.5 rounded-md text-xs font-medium transition-all",
                activeFilter === f
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-500 hover:text-slate-700 hover:bg-slate-50"
              )}
            >
              {f}
            </button>
          ))}
        </div>
        <button className="flex items-center gap-1.5 h-9 px-3 text-sm text-slate-500 border border-slate-200 rounded-lg bg-white hover:bg-slate-50 transition-colors">
          <Filter className="w-3.5 h-3.5" />
          Filtros
        </button>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-100 rounded-xl shadow-sm overflow-hidden">
        <div className="grid grid-cols-[1.2fr_2fr_1.5fr_1fr_1fr_0.8fr_0.6fr_40px] gap-4 px-5 py-3 border-b border-slate-100 bg-slate-50/80">
          {["Número", "Paciente", "Servicio", "Fecha", "Vencimiento", "Total", "Estado", ""].map((h) => (
            <p key={h} className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
              {h}
            </p>
          ))}
        </div>

        <div className="divide-y divide-slate-50">
          {filtered.map((f, i) => {
            const estado = estadoConfig[f.estado];
            const EstadoIcon = estado.icon;
            return (
              <div
                key={f.id}
                className="grid grid-cols-[1.2fr_2fr_1.5fr_1fr_1fr_0.8fr_0.6fr_40px] gap-4 px-5 py-3.5 items-center hover:bg-slate-50/70 transition-colors cursor-pointer group animate-fade-up"
                style={{ animationDelay: `${i * 40}ms` }}
              >
                <p className="text-sm font-mono font-medium text-slate-700 text-[12px]">{f.numero}</p>

                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-7 h-7 rounded-full bg-blue-50 flex items-center justify-center shrink-0 text-[11px] font-semibold text-blue-600">
                    {f.initials}
                  </div>
                  <p className="text-sm text-slate-800 font-medium truncate">{f.paciente}</p>
                </div>

                <p className="text-sm text-slate-600 truncate">{f.servicio}</p>

                <p className="text-sm text-slate-600 tabular-nums">{f.fecha.slice(0, 6)}</p>

                <p className={cn(
                  "text-sm tabular-nums font-medium",
                  f.estado === "emitida" ? "text-amber-600" : "text-slate-600"
                )}>
                  {f.vencimiento.slice(0, 6)}
                </p>

                <p className="text-sm font-semibold text-slate-900 tabular-nums">
                  {f.total.toLocaleString("es-ES", { minimumFractionDigits: 2 })} €
                </p>

                <Badge
                  variant="outline"
                  className={cn("text-[11px] font-medium px-2 py-0.5 gap-1 w-fit items-center", estado.className)}
                >
                  <EstadoIcon className="w-2.5 h-2.5" />
                  {estado.label}
                </Badge>

                <ChevronRight className="w-4 h-4 text-slate-200 group-hover:text-slate-400 transition-colors justify-self-end" />
              </div>
            );
          })}
        </div>

        {filtered.length === 0 && (
          <div className="py-16 text-center">
            <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-3">
              <FileText className="w-5 h-5 text-slate-400" />
            </div>
            <p className="text-sm font-medium text-slate-500">Sin resultados</p>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between mt-4 px-1">
        <p className="text-xs text-slate-400">
          {filtered.length} facturas · Total:{" "}
          <span className="font-semibold text-slate-700">
            {totalFiltered.toLocaleString("es-ES", { minimumFractionDigits: 2 })} €
          </span>
        </p>
        <div className="flex items-center gap-1">
          {[1, 2, 3].map((p) => (
            <button
              key={p}
              className={cn(
                "w-7 h-7 rounded-md text-xs font-medium transition-colors",
                p === 1 ? "bg-blue-600 text-white" : "text-slate-500 hover:bg-slate-100"
              )}
            >
              {p}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
