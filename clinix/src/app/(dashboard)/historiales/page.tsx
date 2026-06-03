"use client";

import { useState } from "react";
import { Search, Plus, ChevronRight, FileText, Calendar, User, Filter, Lock } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import HistorialModal from "@/components/modals/HistorialModal";
import { useHistoriales, type Historial } from "@/context/HistorialesContext";

const tipoConfig: Record<string, { label: string; className: string }> = {
  consulta: { label: "Consulta",       className: "bg-blue-50 text-blue-700 border-blue-200/70" },
  revision: { label: "Revisión",       className: "bg-violet-50 text-violet-700 border-violet-200/70" },
  urgencia: { label: "Urgencia",       className: "bg-red-50 text-red-600 border-red-200/70" },
  primera:  { label: "Primera visita", className: "bg-emerald-50 text-emerald-700 border-emerald-200/70" },
};

const filterOptions = ["Todos", "Consulta", "Revisión", "Urgencia", "Primera visita"];

export default function HistorialesPage() {
  const { historiales } = useHistoriales();

  const [search, setSearch]             = useState("");
  const [activeFilter, setActiveFilter] = useState("Todos");
  const [modalOpen, setModalOpen]       = useState(false);
  const [selected, setSelected]         = useState<Historial | null>(null);
  const [modoNuevo, setModoNuevo]       = useState(false);

  const filtered = historiales.filter(h => {
    const matchSearch =
      h.paciente.toLowerCase().includes(search.toLowerCase()) ||
      h.motivo.toLowerCase().includes(search.toLowerCase()) ||
      h.diagnostico.toLowerCase().includes(search.toLowerCase());
    const matchFilter =
      activeFilter === "Todos" ||
      tipoConfig[h.tipo]?.label === activeFilter;
    return matchSearch && matchFilter;
  });

  function openHistorial(h: Historial) {
    setSelected(h);
    setModoNuevo(false);
    setModalOpen(true);
  }

  function openNuevo() {
    setSelected(null);
    setModoNuevo(true);
    setModalOpen(true);
  }

  return (
    <div className="p-8 max-w-[1440px] animate-fade-up">
      {/* Header */}
      <div className="flex items-center justify-between mb-7">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Historiales clínicos</h1>
          <p className="text-slate-500 text-sm mt-0.5 flex items-center gap-1.5">
            <Lock className="w-3 h-3" />
            {historiales.length} registros · Datos cifrados con AES-256
          </p>
        </div>
        <Button
          onClick={openNuevo}
          className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5 h-9 text-sm shadow-sm shadow-blue-600/20"
        >
          <Plus className="w-4 h-4" />
          Nuevo registro
        </Button>
      </div>

      {/* Search + filters */}
      <div className="flex items-center gap-3 mb-6">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            placeholder="Buscar por paciente, motivo o diagnóstico..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9 h-9 bg-white border-slate-200 text-sm placeholder:text-slate-400"
          />
        </div>
        <div className="flex items-center gap-1.5 p-1 bg-white border border-slate-200 rounded-lg">
          {filterOptions.map(f => (
            <button
              key={f}
              onClick={() => setActiveFilter(f)}
              className={cn(
                "px-3 py-1.5 rounded-md text-xs font-medium transition-all",
                activeFilter === f ? "bg-blue-600 text-white shadow-sm" : "text-slate-500 hover:text-slate-700 hover:bg-slate-50"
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

      {/* Cards grid */}
      <div className="grid grid-cols-2 gap-4">
        {filtered.map((h, i) => {
          const tipo = tipoConfig[h.tipo];
          return (
            <div
              key={h.id}
              onClick={() => openHistorial(h)}
              className="bg-white border border-slate-100 rounded-xl p-5 hover:border-slate-200 hover:shadow-md transition-all cursor-pointer group animate-fade-up"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <Avatar className="w-9 h-9 shrink-0">
                    <AvatarFallback className="bg-blue-50 text-blue-600 text-xs font-semibold">
                      {h.initials}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{h.paciente}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="flex items-center gap-1 text-[11px] text-slate-400">
                        <User className="w-3 h-3" />{h.profesional}
                      </span>
                      <span className="text-slate-200">·</span>
                      <span className="flex items-center gap-1 text-[11px] text-slate-400">
                        <Calendar className="w-3 h-3" />{h.fecha}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className={cn("text-[11px] font-medium px-2 py-0.5", tipo.className)}>
                    {tipo.label}
                  </Badge>
                  <ChevronRight className="w-4 h-4 text-slate-200 group-hover:text-slate-400 transition-colors" />
                </div>
              </div>

              <div className="space-y-2.5">
                {[
                  { label: "Motivo",      value: h.motivo },
                  { label: "Diagnóstico", value: h.diagnostico },
                  { label: "Tratamiento", value: h.tratamiento },
                ].map(({ label, value }) => (
                  <div key={label} className="flex gap-2">
                    <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide w-24 shrink-0 pt-0.5">
                      {label}
                    </span>
                    <p className="text-sm text-slate-700 leading-relaxed">{value}</p>
                  </div>
                ))}
              </div>

              {h.cifrado && (
                <div className="mt-4 pt-3.5 border-t border-slate-50 flex items-center gap-1.5">
                  <Lock className="w-3 h-3 text-slate-300" />
                  <span className="text-[11px] text-slate-400">Cifrado · Solo visible para médicos</span>
                </div>
              )}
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
          <p className="text-xs text-slate-400 mt-1">Intenta con otro término o crea un nuevo registro</p>
        </div>
      )}

      <div className="flex items-center justify-between mt-6 px-1">
        <p className="text-xs text-slate-400">
          Mostrando {filtered.length} de {historiales.length} registros
        </p>
      </div>

      <HistorialModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        historial={modoNuevo ? null : selected}
      />
    </div>
  );
}
