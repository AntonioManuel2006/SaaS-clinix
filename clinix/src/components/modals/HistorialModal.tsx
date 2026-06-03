"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Loader2, Lock, Calendar, User, FileText, Plus, Trash2 } from "lucide-react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { useHistoriales, type Historial, type TipoHistorial } from "@/context/HistorialesContext";
import { usePacientes } from "@/context/PacientesContext";

const tipoConfig: Record<TipoHistorial, { label: string; className: string }> = {
  consulta: { label: "Consulta",      className: "bg-blue-50 text-blue-700 border-blue-200/70" },
  revision: { label: "Revisión",      className: "bg-violet-50 text-violet-700 border-violet-200/70" },
  urgencia: { label: "Urgencia",      className: "bg-red-50 text-red-600 border-red-200/70" },
  primera:  { label: "Primera visita", className: "bg-emerald-50 text-emerald-700 border-emerald-200/70" },
};

// ── Vista de un historial existente ──────────────────────────────────────────
function VistaHistorial({ h, onNuevo, onClose }: { h: Historial; onNuevo: () => void; onClose: () => void }) {
  const { removeHistorial } = useHistoriales();
  const [confirmando, setConfirmando] = useState(false);

  function handleBorrar() {
    if (!confirmando) { setConfirmando(true); return; }
    removeHistorial(h.id);
    onClose();
    toast.success("Registro eliminado", {
      description: `Historial de ${h.paciente} eliminado correctamente`,
    });
  }
  const tipo = tipoConfig[h.tipo];
  return (
    <div className="px-6 py-5 space-y-5">
      {/* Cabecera paciente */}
      <div className="flex items-center gap-3">
        <Avatar className="w-10 h-10 shrink-0">
          <AvatarFallback className="bg-blue-50 text-blue-600 text-sm font-semibold">
            {h.initials}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-slate-900">{h.paciente}</p>
          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
            <span className="flex items-center gap-1 text-[11px] text-slate-400">
              <User className="w-3 h-3" />{h.profesional}
            </span>
            <span className="text-slate-200">·</span>
            <span className="flex items-center gap-1 text-[11px] text-slate-400">
              <Calendar className="w-3 h-3" />{h.fecha}
            </span>
          </div>
        </div>
        <Badge variant="outline" className={cn("text-[11px] font-medium px-2 py-0.5 shrink-0", tipo.className)}>
          {tipo.label}
        </Badge>
      </div>

      <Separator className="opacity-50" />

      {/* Campos clínicos */}
      <div className="space-y-4">
        {[
          { label: "Motivo de consulta", value: h.motivo },
          { label: "Diagnóstico",         value: h.diagnostico },
          { label: "Tratamiento",         value: h.tratamiento },
          ...(h.observaciones ? [{ label: "Observaciones", value: h.observaciones }] : []),
        ].map(({ label, value }) => (
          <div key={label} className="space-y-1">
            <p className="text-[10.5px] font-semibold text-slate-400 uppercase tracking-widest">{label}</p>
            <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 rounded-lg px-3 py-2.5 border border-slate-100">
              {value}
            </p>
          </div>
        ))}
      </div>

      {h.cifrado && (
        <div className="flex items-center gap-1.5 pt-1">
          <Lock className="w-3 h-3 text-slate-300" />
          <span className="text-[11px] text-slate-400">Campos sensibles cifrados · AES-256-GCM</span>
        </div>
      )}

      <div className="pt-2 space-y-2">
        <Button
          onClick={onNuevo}
          className="w-full h-9 bg-blue-600 hover:bg-blue-700 text-white text-sm gap-2 shadow-sm shadow-blue-600/20"
        >
          <Plus className="w-4 h-4" />
          Nuevo registro para {h.paciente.split(" ")[0]}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={handleBorrar}
          className={cn(
            "w-full h-9 text-sm gap-2 transition-all",
            confirmando
              ? "border-red-300 bg-red-50 text-red-600 hover:bg-red-100"
              : "border-slate-200 text-slate-500 hover:border-red-200 hover:text-red-500 hover:bg-red-50"
          )}
        >
          <Trash2 className="w-3.5 h-3.5" />
          {confirmando ? "Pulsa de nuevo para confirmar" : "Eliminar este registro"}
        </Button>
      </div>
    </div>
  );
}

// ── Formulario nuevo historial ────────────────────────────────────────────────
function FormularioHistorial({
  pacienteInicial,
  inicialesInicial,
  onClose,
}: {
  pacienteInicial?: string;
  inicialesInicial?: string;
  onClose: () => void;
}) {
  const { addHistorial }  = useHistoriales();
  const { pacientes }     = usePacientes();

  const [loading, setLoading]       = useState(false);
  const [pacienteId, setPacienteId] = useState("");
  const [pacienteNombre, setPacienteNombre] = useState(pacienteInicial ?? "");
  const [iniciales, setIniciales]   = useState(inicialesInicial ?? "");
  const [tipo, setTipo]             = useState<TipoHistorial>("consulta");
  const [motivo, setMotivo]         = useState("");
  const [diagnostico, setDiagnostico] = useState("");
  const [tratamiento, setTratamiento] = useState("");
  const [observaciones, setObservaciones] = useState("");

  const canSubmit = (pacienteNombre || pacienteId) && motivo.trim() && diagnostico.trim() && tratamiento.trim();

  function selectPaciente(id: string) {
    const p = pacientes.find(x => x.id === id);
    if (!p) return;
    setPacienteId(id);
    setPacienteNombre(`${p.nombre} ${p.apellidos}`);
    setIniciales(`${p.nombre[0] ?? ""}${p.apellidos[0] ?? ""}`.toUpperCase());
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setLoading(true);

    const ahora = new Date();
    const fecha = ahora.toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" });
    const fechaISO = ahora.toISOString().slice(0, 10);

    addHistorial({
      id:           crypto.randomUUID(),
      paciente:     pacienteNombre,
      initials:     iniciales || pacienteNombre.split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase(),
      profesional:  "Dr. Rodríguez",
      fecha,
      fechaISO,
      motivo:       motivo.trim(),
      diagnostico:  diagnostico.trim(),
      tratamiento:  tratamiento.trim(),
      observaciones: observaciones.trim() || undefined,
      tipo,
      cifrado:      true,
    });

    setLoading(false);
    onClose();
    toast.success("Historial registrado", {
      description: `Nuevo registro clínico para ${pacienteNombre}`,
    });
  }

  const inputClass = "w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 resize-none transition-colors";

  return (
    <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4 max-h-[70vh] overflow-y-auto">

      {/* Paciente */}
      <div className="space-y-1.5">
        <Label className="text-sm font-medium text-slate-700">Paciente</Label>
        {pacienteNombre && !pacienteId ? (
          <div className="flex items-center justify-between h-9 px-3 border border-blue-200 bg-blue-50 rounded-lg">
            <span className="text-sm text-blue-800 font-medium">{pacienteNombre}</span>
          </div>
        ) : (
          <select
            value={pacienteId}
            onChange={e => selectPaciente(e.target.value)}
            className="h-9 w-full border border-slate-200 rounded-lg px-3 text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors"
            required={!pacienteNombre}
          >
            <option value="">Selecciona un paciente...</option>
            {pacientes.map(p => (
              <option key={p.id} value={p.id}>{p.nombre} {p.apellidos}</option>
            ))}
          </select>
        )}
      </div>

      {/* Tipo */}
      <div className="space-y-1.5">
        <Label className="text-sm font-medium text-slate-700">Tipo de visita</Label>
        <div className="grid grid-cols-4 gap-2">
          {(Object.entries(tipoConfig) as [TipoHistorial, typeof tipoConfig[TipoHistorial]][]).map(([key, cfg]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTipo(key)}
              className={cn(
                "py-2 rounded-lg text-xs font-medium border transition-all",
                tipo === key ? cn(cfg.className, "shadow-sm") : "border-slate-100 text-slate-500 hover:border-slate-200 hover:bg-slate-50"
              )}
            >
              {cfg.label}
            </button>
          ))}
        </div>
      </div>

      {/* Motivo */}
      <div className="space-y-1.5">
        <Label className="text-sm font-medium text-slate-700">Motivo de consulta</Label>
        <textarea
          value={motivo}
          onChange={e => setMotivo(e.target.value)}
          placeholder="Describe el motivo de la visita..."
          rows={2}
          className={inputClass}
          required
        />
      </div>

      {/* Diagnóstico */}
      <div className="space-y-1.5">
        <Label className="text-sm font-medium text-slate-700">Diagnóstico</Label>
        <textarea
          value={diagnostico}
          onChange={e => setDiagnostico(e.target.value)}
          placeholder="Diagnóstico clínico..."
          rows={2}
          className={inputClass}
          required
        />
      </div>

      {/* Tratamiento */}
      <div className="space-y-1.5">
        <Label className="text-sm font-medium text-slate-700">Tratamiento</Label>
        <textarea
          value={tratamiento}
          onChange={e => setTratamiento(e.target.value)}
          placeholder="Plan de tratamiento prescrito..."
          rows={2}
          className={inputClass}
          required
        />
      </div>

      {/* Observaciones */}
      <div className="space-y-1.5">
        <Label className="text-sm font-medium text-slate-700">
          Observaciones <span className="text-slate-400 font-normal">(opcional)</span>
        </Label>
        <textarea
          value={observaciones}
          onChange={e => setObservaciones(e.target.value)}
          placeholder="Notas adicionales no clínicas..."
          rows={2}
          className={inputClass}
        />
      </div>

      <div className="flex items-center gap-1.5 pt-1">
        <Lock className="w-3 h-3 text-slate-300" />
        <span className="text-[11px] text-slate-400">Motivo, diagnóstico y tratamiento se cifrarán con AES-256-GCM</span>
      </div>

      <div className="flex gap-2.5 pt-1 sticky bottom-0 bg-white pb-1">
        <Button type="button" variant="outline" className="flex-1 h-9 border-slate-200 text-slate-600" onClick={onClose}>
          Cancelar
        </Button>
        <Button
          type="submit"
          className="flex-1 h-9 bg-blue-600 hover:bg-blue-700 text-white shadow-sm shadow-blue-600/20"
          disabled={loading || !canSubmit}
        >
          {loading ? <><Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" />Guardando...</> : "Guardar registro"}
        </Button>
      </div>
    </form>
  );
}

// ── Modal principal ───────────────────────────────────────────────────────────
interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // Si se pasa un historial existente, muestra la vista; si no, va al formulario
  historial?: Historial | null;
  // Si se abre desde un paciente, pre-rellena el nombre
  pacienteNombre?: string;
  pacienteIniciales?: string;
}

export default function HistorialModal({ open, onOpenChange, historial, pacienteNombre, pacienteIniciales }: Props) {
  const [modo, setModo] = useState<"ver" | "nuevo">(historial ? "ver" : "nuevo");
  // Paciente que se pasa al formulario cuando se viene desde la vista de detalle
  const [pacienteParaForm, setPacienteParaForm] = useState<{ nombre: string; iniciales: string } | null>(null);

  useEffect(() => {
    if (open) {
      setModo(historial ? "ver" : "nuevo");
      setPacienteParaForm(null);
    }
  }, [open, historial]);

  function handleNuevoDesdeVista(h: Historial) {
    setPacienteParaForm({ nombre: h.paciente, iniciales: h.initials });
    setModo("nuevo");
  }

  const nombreFinal   = pacienteParaForm?.nombre   ?? pacienteNombre;
  const inicialesFinal = pacienteParaForm?.iniciales ?? pacienteIniciales;

  const titulo = modo === "nuevo" ? "Nuevo registro clínico" : "Historial clínico";
  const subtitulo = modo === "nuevo"
    ? nombreFinal ? `Para ${nombreFinal}` : "Los datos clínicos se cifran automáticamente"
    : historial?.paciente ?? "";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[540px] p-0 overflow-hidden max-h-[90vh] flex flex-col">
        <DialogHeader className="px-6 pt-6 pb-4 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4 text-blue-600" />
            </div>
            <div>
              <DialogTitle className="text-[16px] font-semibold text-slate-900">{titulo}</DialogTitle>
              <p className="text-xs text-slate-400 mt-0.5">{subtitulo}</p>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto">
          {modo === "ver" && historial ? (
            <VistaHistorial h={historial} onNuevo={() => handleNuevoDesdeVista(historial)} onClose={() => onOpenChange(false)} />
          ) : (
            <FormularioHistorial
              key={`${nombreFinal}-${open}-${modo}`}
              pacienteInicial={nombreFinal}
              inicialesInicial={inicialesFinal}
              onClose={() => onOpenChange(false)}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
