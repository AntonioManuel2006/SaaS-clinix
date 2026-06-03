"use client";

import { useState } from "react";
import { Search, Plus, Filter, ChevronRight, Phone, Calendar } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import NuevoPacienteModal from "@/components/modals/NuevoPacienteModal";
import NuevaCitaModal from "@/components/modals/NuevaCitaModal";
import PacienteSheet, { type PacienteData } from "@/components/sheets/PacienteSheet";
import { usePacientes, type Paciente } from "@/context/PacientesContext";

function toSheetData(p: Paciente): PacienteData {
  const age = p.fecha_nacimiento
    ? Math.floor((Date.now() - new Date(p.fecha_nacimiento).getTime()) / (365.25 * 24 * 3600 * 1000))
    : 0;
  return {
    name:        `${p.nombre} ${p.apellidos}`,
    initials:    `${p.nombre[0] ?? ""}${p.apellidos[0] ?? ""}`.toUpperCase(),
    age,
    phone:       p.telefono ?? "—",
    email:       p.email ?? "",
    lastVisit:   "—",
    nextVisit:   null,
    totalVisits: 0,
    status:      p.activo ? "activo" : "inactivo",
    condition:   "—",
    _raw:        p,
  };
}

const filterOptions = ["Todos", "Activos", "Inactivos"];

export default function PacientesPage() {
  const { pacientes, loading, buscar } = usePacientes();
  const [search, setSearch]            = useState("");
  const [activeFilter, setFilter]      = useState("Todos");
  const [sheetOpen, setSheetOpen]      = useState(false);
  const [selected, setSelected]        = useState<PacienteData | null>(null);

  const filtrados = buscar(search).filter(p => {
    if (activeFilter === "Activos")   return p.activo;
    if (activeFilter === "Inactivos") return !p.activo;
    return true;
  });

  const activos = pacientes.filter(p => p.activo).length;

  function openPatient(p: Paciente) {
    setSelected(toSheetData(p));
    setSheetOpen(true);
  }

  return (
    <div className="p-8 max-w-[1440px] animate-fade-up">
      {/* Header */}
      <div className="flex items-center justify-between mb-7">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Pacientes</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            {pacientes.length} registrados · {activos} activos
          </p>
        </div>
        <div className="flex items-center gap-2">
          <NuevaCitaModal
            trigger={
              <Button variant="outline" className="h-9 text-sm border-slate-200 text-slate-600 hover:bg-slate-50 gap-1.5">
                <Plus className="w-3.5 h-3.5" />
                Nueva cita
              </Button>
            }
          />
          <NuevoPacienteModal
            trigger={
              <Button className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5 h-9 text-sm shadow-sm shadow-blue-600/20">
                <Plus className="w-4 h-4" />
                Nuevo paciente
              </Button>
            }
          />
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 mb-6">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            placeholder="Buscar por nombre o teléfono..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 bg-white border-slate-200 text-sm placeholder:text-slate-400"
          />
        </div>
        <div className="flex items-center gap-1.5 p-1 bg-white border border-slate-200 rounded-lg">
          {filterOptions.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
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
        <div className="grid grid-cols-[2.5fr_1fr_1.2fr_1fr_1fr_0.6fr_40px] gap-4 px-5 py-3 border-b border-slate-100 bg-slate-50/80">
          {["Paciente", "Edad", "Teléfono", "Última visita", "Próxima cita", "Estado", ""].map((h) => (
            <p key={h} className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">{h}</p>
          ))}
        </div>

        {loading ? (
          <div className="py-16 text-center">
            <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            <p className="text-sm text-slate-400">Cargando pacientes...</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-50">
            {filtrados.map((p, i) => {
              const sheet = toSheetData(p);
              return (
                <div
                  key={p.id}
                  onClick={() => openPatient(p)}
                  className="grid grid-cols-[2.5fr_1fr_1.2fr_1fr_1fr_0.6fr_40px] gap-4 px-5 py-3.5 items-center hover:bg-slate-50/70 transition-colors cursor-pointer group animate-fade-up"
                  style={{ animationDelay: `${i * 35}ms` }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar className="w-8 h-8 shrink-0">
                      <AvatarFallback className="bg-blue-50 text-blue-600 text-xs font-semibold">
                        {sheet.initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">{sheet.name}</p>
                      <p className="text-xs text-slate-400 truncate">
                        {p.notas ? p.notas.slice(0, 40) : "Sin notas"}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm text-slate-600">
                    {sheet.age > 0 ? `${sheet.age} años` : "—"}
                  </p>
                  <div className="flex items-center gap-1.5">
                    <Phone className="w-3 h-3 text-slate-300 shrink-0" />
                    <p className="text-sm text-slate-600 tabular-nums">{sheet.phone}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3 h-3 text-slate-300 shrink-0" />
                    <p className="text-sm text-slate-600">—</p>
                  </div>
                  <p className="text-sm text-slate-300">—</p>
                  <Badge
                    variant="outline"
                    className={cn("text-[11px] font-medium px-2 py-0.5 w-fit",
                      p.activo
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200/70"
                        : "bg-slate-50 text-slate-500 border-slate-200/70"
                    )}
                  >
                    {p.activo ? "Activo" : "Inactivo"}
                  </Badge>
                  <ChevronRight className="w-4 h-4 text-slate-200 group-hover:text-slate-400 transition-colors justify-self-end" />
                </div>
              );
            })}
          </div>
        )}

        {!loading && filtrados.length === 0 && (
          <div className="py-16 text-center animate-fade-up">
            <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-3">
              <Search className="w-5 h-5 text-slate-400" />
            </div>
            <p className="text-sm font-medium text-slate-500">Sin resultados</p>
            <p className="text-xs text-slate-400 mt-1">Prueba con otro nombre o filtro</p>
          </div>
        )}
      </div>

      <div className="mt-4 px-1">
        <p className="text-xs text-slate-400">
          Mostrando {filtrados.length} de {pacientes.length} pacientes
        </p>
      </div>

      <PacienteSheet paciente={selected} open={sheetOpen} onOpenChange={setSheetOpen} />
    </div>
  );
}
