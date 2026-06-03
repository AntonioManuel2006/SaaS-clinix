"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Loader2, Clock, Search } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { usePacientes } from "@/context/PacientesContext";
import { useCitas } from "@/context/CitasContext";

const SERVICIOS = [
  { label: "Primera consulta",  duracion: 60, precio: 65 },
  { label: "Fisioterapia",      duracion: 45, precio: 45 },
  { label: "Rehabilitación",    duracion: 60, precio: 55 },
  { label: "Masaje deportivo",  duracion: 60, precio: 50 },
  { label: "Kinesiotaping",     duracion: 30, precio: 35 },
  { label: "Electroterapia",    duracion: 30, precio: 30 },
  { label: "Punción seca",      duracion: 45, precio: 50 },
  { label: "Ultrasonidos",      duracion: 20, precio: 25 },
  { label: "Revisión mensual",  duracion: 30, precio: 40 },
];

import { toLocalYMD } from "@/lib/dates";

const hoy = toLocalYMD();

interface Props {
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

// Formulario como componente separado para garantizar reset limpio al desmontar
function FormularioCita({ onClose }: { onClose: () => void }) {
  const { pacientes }  = usePacientes();
  const { addCita }    = useCitas();

  const [loading, setLoading]       = useState(false);
  const [busqueda, setBusqueda]     = useState("");
  const [pacienteId, setPacienteId] = useState("");
  const [servicio, setServicio]     = useState("");
  const [fecha, setFecha]           = useState(hoy);
  const [hora, setHora]             = useState("09:00");
  const [notas, setNotas]           = useState("");

  const pacientesFiltrados = busqueda.trim()
    ? pacientes.filter(p =>
        `${p.nombre} ${p.apellidos}`.toLowerCase().includes(busqueda.toLowerCase())
      )
    : pacientes;

  const pacienteSeleccionado = pacientes.find(p => p.id === pacienteId);
  const servicioSeleccionado = SERVICIOS.find(s => s.label === servicio);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!pacienteId || !servicio || !pacienteSeleccionado) return;
    setLoading(true);

    const nombre    = `${pacienteSeleccionado.nombre} ${pacienteSeleccionado.apellidos}`;
    const iniciales = `${pacienteSeleccionado.nombre[0] ?? ""}${pacienteSeleccionado.apellidos[0] ?? ""}`.toUpperCase();

    addCita({
      id:                crypto.randomUUID(),
      pacienteId,
      pacienteNombre:    nombre,
      pacienteIniciales: iniciales,
      servicio,
      duracionMin:       servicioSeleccionado?.duracion ?? 30,
      fecha,
      hora,
      status:            "pendiente",
      notas:             notas || undefined,
    });

    setLoading(false);
    onClose();
    toast.success("Cita creada correctamente", {
      description: `${nombre} · ${new Date(fecha + "T00:00:00").toLocaleDateString("es-ES", {
        weekday: "long", day: "numeric", month: "long",
      })} a las ${hora}`,
    });
  }

  const selectClass =
    "h-9 w-full border border-slate-200 rounded-lg px-3 text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors";

  return (
    <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">

      {/* Paciente */}
      <div className="space-y-1.5">
        <Label className="text-sm font-medium text-slate-700">Paciente</Label>

        {pacienteSeleccionado ? (
          <div className="flex items-center justify-between h-9 px-3 border border-blue-200 bg-blue-50 rounded-lg">
            <span className="text-sm text-blue-800 font-medium">
              {pacienteSeleccionado.nombre} {pacienteSeleccionado.apellidos}
            </span>
            <button
              type="button"
              onClick={() => setPacienteId("")}
              className="text-blue-400 hover:text-blue-600 text-xs ml-2"
            >
              ✕
            </button>
          </div>
        ) : (
          <div className="space-y-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
              <Input
                value={busqueda}
                onChange={e => setBusqueda(e.target.value)}
                placeholder="Buscar paciente por nombre..."
                className="h-9 border-slate-200 pl-9 text-sm"
                autoFocus
              />
            </div>

            {pacientes.length === 0 ? (
              <p className="text-xs text-slate-400 px-1 pt-1">
                No hay pacientes registrados. Añade uno primero en la pestaña Pacientes.
              </p>
            ) : (
              <div className="border border-slate-200 rounded-lg overflow-hidden max-h-36 overflow-y-auto">
                {pacientesFiltrados.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-3">Sin resultados</p>
                ) : (
                  pacientesFiltrados.map(p => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => { setPacienteId(p.id); setBusqueda(""); }}
                      className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-blue-50 hover:text-blue-700 transition-colors border-b border-slate-50 last:border-0"
                    >
                      <span className="font-medium">{p.nombre} {p.apellidos}</span>
                      {p.telefono && (
                        <span className="text-slate-400 ml-2 text-xs">{p.telefono}</span>
                      )}
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Servicio */}
      <div className="space-y-1.5">
        <Label className="text-sm font-medium text-slate-700">Servicio</Label>
        <select value={servicio} onChange={e => setServicio(e.target.value)} className={selectClass} required>
          <option value="">Selecciona un servicio...</option>
          {SERVICIOS.map(s => (
            <option key={s.label} value={s.label}>
              {s.label} — {s.duracion} min · {s.precio} €
            </option>
          ))}
        </select>
      </div>

      {/* Info servicio */}
      {servicioSeleccionado && (
        <div className="flex items-center gap-3 p-3 bg-blue-50 border border-blue-100 rounded-lg">
          <div className="flex items-center gap-1.5 text-xs text-blue-700">
            <Clock className="w-3.5 h-3.5" />
            <span className="font-medium">{servicioSeleccionado.duracion} min</span>
          </div>
          <div className="w-px h-3 bg-blue-200" />
          <span className="text-xs text-blue-700 font-medium">{servicioSeleccionado.precio} €</span>
          <span className="ml-auto text-[11px] text-blue-500">
            Finaliza a las{" "}
            {(() => {
              const [h, m] = hora.split(":").map(Number);
              const end = new Date(0, 0, 0, h, m + servicioSeleccionado.duracion);
              return `${String(end.getHours()).padStart(2, "0")}:${String(end.getMinutes()).padStart(2, "0")}`;
            })()}
          </span>
        </div>
      )}

      {/* Fecha y hora */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label className="text-sm font-medium text-slate-700">Fecha</Label>
          <Input type="date" value={fecha} onChange={e => setFecha(e.target.value)} className="h-9 border-slate-200" required />
        </div>
        <div className="space-y-1.5">
          <Label className="text-sm font-medium text-slate-700">Hora</Label>
          <div className="relative">
            <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
            <Input type="time" value={hora} onChange={e => setHora(e.target.value)} className="h-9 border-slate-200 pl-9" required />
          </div>
        </div>
      </div>

      {/* Notas */}
      <div className="space-y-1.5">
        <Label className="text-sm font-medium text-slate-700">
          Notas <span className="text-slate-400 font-normal">(opcional)</span>
        </Label>
        <textarea
          value={notas}
          onChange={e => setNotas(e.target.value)}
          placeholder="Preparación necesaria, observaciones..."
          rows={2}
          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 resize-none transition-colors"
        />
      </div>

      <div className="flex gap-2.5 pt-1">
        <Button type="button" variant="outline" className="flex-1 h-9 border-slate-200 text-slate-600 hover:bg-slate-50" onClick={onClose}>
          Cancelar
        </Button>
        <Button
          type="submit"
          className="flex-1 h-9 bg-blue-600 hover:bg-blue-700 text-white shadow-sm shadow-blue-600/20"
          disabled={loading || !pacienteId || !servicio}
        >
          {loading ? (
            <><Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" />Guardando...</>
          ) : (
            "Crear cita"
          )}
        </Button>
      </div>
    </form>
  );
}

export default function NuevaCitaModal({ trigger, open: controlledOpen, onOpenChange }: Props) {
  const [internalOpen, setInternalOpen] = useState(false);
  // key incremental fuerza desmontaje completo del formulario al reabrir
  const [formKey, setFormKey]           = useState(0);

  const isOpen  = controlledOpen ?? internalOpen;
  const setOpen = onOpenChange   ?? setInternalOpen;

  function open()  { setFormKey(k => k + 1); setOpen(true); }
  function close() { setOpen(false); }

  return (
    <>
      {trigger && (
        <span onClick={open} className="cursor-pointer">
          {trigger}
        </span>
      )}
      <Dialog open={isOpen} onOpenChange={v => { if (!v) close(); }}>
        <DialogContent className="sm:max-w-[480px] p-0 overflow-hidden">
          <DialogHeader className="px-6 pt-6 pb-4 border-b border-slate-100">
            <DialogTitle className="text-[16px] font-semibold text-slate-900">
              Nueva cita
            </DialogTitle>
            <p className="text-sm text-slate-400 mt-0.5">
              Reserva una cita para un paciente
            </p>
          </DialogHeader>
          <FormularioCita key={formKey} onClose={close} />
        </DialogContent>
      </Dialog>
    </>
  );
}
