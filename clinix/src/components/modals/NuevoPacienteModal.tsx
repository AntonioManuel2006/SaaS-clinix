"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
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

interface Props {
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const emptyForm = {
  nombre: "",
  apellidos: "",
  telefono: "",
  email: "",
  fechaNac: "",
  notas: "",
};

export default function NuevoPacienteModal({ trigger, open: controlledOpen, onOpenChange }: Props) {
  const { addPaciente } = usePacientes();
  const [internalOpen, setInternalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");

  const open    = controlledOpen ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;

  const set = (k: keyof typeof emptyForm) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [k]: e.target.value }));

  const canSubmit = form.nombre.trim() && form.apellidos.trim();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/pacientes", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre:           form.nombre.trim(),
          apellidos:        form.apellidos.trim(),
          telefono:         form.telefono.trim() || undefined,
          email:            form.email.trim()    || undefined,
          fecha_nacimiento: form.fechaNac        || undefined,
          notas:            form.notas.trim()    || undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(typeof data.error === "string" ? data.error : "Error al guardar el paciente");
        return;
      }

      addPaciente(data);
      setOpen(false);
      setForm(emptyForm);
      toast.success("Paciente registrado", {
        description: `${data.nombre} ${data.apellidos} añadido correctamente`,
      });
    } catch {
      setError("No se pudo conectar con el servidor");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {trigger && (
        <span onClick={() => setOpen(true)} className="cursor-pointer">
          {trigger}
        </span>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-[480px] p-0 overflow-hidden">
          <DialogHeader className="px-6 pt-6 pb-4 border-b border-slate-100">
            <DialogTitle className="text-[16px] font-semibold text-slate-900">
              Nuevo paciente
            </DialogTitle>
            <p className="text-sm text-slate-400 mt-0.5">
              Registra los datos del paciente
            </p>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-sm font-medium text-slate-700">Nombre</Label>
                <Input
                  value={form.nombre}
                  onChange={set("nombre")}
                  placeholder="Carmen"
                  className="h-9 border-slate-200"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm font-medium text-slate-700">Apellidos</Label>
                <Input
                  value={form.apellidos}
                  onChange={set("apellidos")}
                  placeholder="López García"
                  className="h-9 border-slate-200"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-sm font-medium text-slate-700">
                  Teléfono <span className="text-slate-400 font-normal">(opcional)</span>
                </Label>
                <Input
                  value={form.telefono}
                  onChange={set("telefono")}
                  placeholder="612 345 678"
                  className="h-9 border-slate-200"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm font-medium text-slate-700">
                  F. nacimiento <span className="text-slate-400 font-normal">(opcional)</span>
                </Label>
                <Input
                  type="date"
                  value={form.fechaNac}
                  onChange={set("fechaNac")}
                  className="h-9 border-slate-200"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-sm font-medium text-slate-700">
                Email <span className="text-slate-400 font-normal">(opcional)</span>
              </Label>
              <Input
                type="email"
                value={form.email}
                onChange={set("email")}
                placeholder="carmen@email.com"
                className="h-9 border-slate-200"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-sm font-medium text-slate-700">
                Notas <span className="text-slate-400 font-normal">(opcional)</span>
              </Label>
              <textarea
                value={form.notas}
                onChange={set("notas")}
                placeholder="Alergias, observaciones médicas relevantes..."
                rows={3}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 resize-none transition-colors"
              />
            </div>

            {error && (
              <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-md px-3 py-2">
                {error}
              </p>
            )}

            <div className="flex gap-2.5 pt-1">
              <Button
                type="button"
                variant="outline"
                className="flex-1 h-9 border-slate-200 text-slate-600 hover:bg-slate-50"
                onClick={() => { setOpen(false); setError(""); }}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                className="flex-1 h-9 bg-blue-600 hover:bg-blue-700 text-white shadow-sm shadow-blue-600/20"
                disabled={loading || !canSubmit}
              >
                {loading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" />
                    Guardando...
                  </>
                ) : (
                  "Registrar paciente"
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
