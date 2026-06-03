"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { MessageCircle, Check, X, Calendar, Clock, User, Phone } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { useCitas } from "@/context/CitasContext";
import type { Cita } from "@/context/CitasContext";

export type CitaData = {
  id?: string;
  time: string;
  patient: string;
  initials: string;
  service: string;
  status: string;
  duration: string;
};

const statusConfig: Record<string, { label: string; className: string }> = {
  pendiente:  { label: "Pendiente",  className: "bg-amber-50 text-amber-700 border-amber-200/70" },
  confirmada: { label: "Confirmada", className: "bg-blue-50 text-blue-700 border-blue-200/70" },
  sala_espera:{ label: "En sala",    className: "bg-violet-50 text-violet-700 border-violet-200/70" },
  completada: { label: "Completada", className: "bg-emerald-50 text-emerald-700 border-emerald-200/70" },
  cancelada:  { label: "Cancelada",  className: "bg-red-50 text-red-600 border-red-200/70" },
};

interface Props {
  cita: CitaData | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function CitaSheet({ cita, open, onOpenChange }: Props) {
  const { updateStatus } = useCitas();
  const [status, setStatus] = useState(cita?.status ?? "pendiente");

  useEffect(() => {
    if (cita) setStatus(cita.status);
  }, [cita]);

  if (!cita) return null;
  const st = statusConfig[status];

  function changeStatus(s: string) {
    setStatus(s);
    if (cita?.id) updateStatus(cita.id, s as Cita["status"]);
    toast.success("Estado actualizado", {
      description: `Cita marcada como "${statusConfig[s].label.toLowerCase()}"`,
    });
  }

  function sendWhatsApp() {
    toast.success("Recordatorio enviado por WhatsApp", {
      description: `Mensaje enviado a ${cita!.patient}`,
    });
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-[420px] sm:w-[460px] p-0 flex flex-col gap-0">
        {/* Header */}
        <SheetHeader className="px-6 pt-6 pb-5 border-b border-slate-100">
          <div className="flex items-start gap-3">
            <Avatar className="w-10 h-10 shrink-0">
              <AvatarFallback className="bg-blue-50 text-blue-600 text-sm font-semibold">
                {cita.initials}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <SheetTitle className="text-[15px] font-semibold text-slate-900 text-left leading-tight">
                {cita.patient}
              </SheetTitle>
              <p className="text-xs text-slate-400 mt-0.5 truncate">{cita.service}</p>
            </div>
            <Badge variant="outline" className={cn("text-[11px] font-medium shrink-0", st.className)}>
              {st.label}
            </Badge>
          </div>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* Detalles */}
          <div className="space-y-3">
            <p className="text-[10.5px] font-semibold text-slate-400 uppercase tracking-widest">Detalles</p>
            <div className="space-y-3">
              {[
                { icon: Calendar, bg: "bg-blue-50", color: "text-blue-600",   label: "Fecha",          value: "Lunes, 12 de mayo de 2025" },
                { icon: Clock,    bg: "bg-violet-50", color: "text-violet-600", label: "Hora · Duración", value: `${cita.time} · ${cita.duration}` },
                { icon: User,     bg: "bg-emerald-50",color: "text-emerald-600",label: "Profesional",     value: "Dr. Rodríguez" },
                { icon: Phone,    bg: "bg-amber-50",  color: "text-amber-600",  label: "Teléfono",        value: "645 123 456" },
              ].map(({ icon: Icon, bg, color, label, value }) => (
                <div key={label} className="flex items-center gap-3">
                  <div className={`w-7 h-7 rounded-lg ${bg} flex items-center justify-center shrink-0`}>
                    <Icon className={`w-3.5 h-3.5 ${color}`} />
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-400">{label}</p>
                    <p className="text-sm font-medium text-slate-800">{value}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <Separator className="opacity-50" />

          {/* Cambiar estado */}
          <div className="space-y-3">
            <p className="text-[10.5px] font-semibold text-slate-400 uppercase tracking-widest">Cambiar estado</p>
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(statusConfig).map(([key, cfg]) => (
                <button
                  key={key}
                  onClick={() => changeStatus(key)}
                  className={cn(
                    "px-3 py-2.5 rounded-lg text-xs font-medium border transition-all text-left",
                    status === key
                      ? cn(cfg.className, "shadow-sm")
                      : "border-slate-100 text-slate-500 hover:border-slate-200 hover:bg-slate-50"
                  )}
                >
                  {cfg.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Acciones */}
        <div className="px-6 pb-6 pt-4 border-t border-slate-100 space-y-2 shrink-0">
          <Button
            onClick={sendWhatsApp}
            className="w-full h-9 bg-emerald-600 hover:bg-emerald-700 text-white text-sm gap-2 shadow-sm shadow-emerald-600/20"
          >
            <MessageCircle className="w-4 h-4" />
            Enviar recordatorio por WhatsApp
          </Button>
          <div className="grid grid-cols-2 gap-2">
            <Button
              onClick={() => { changeStatus("completada"); onOpenChange(false); }}
              className="h-9 bg-blue-600 hover:bg-blue-700 text-white text-sm gap-1.5 shadow-sm shadow-blue-600/20"
            >
              <Check className="w-3.5 h-3.5" />
              Completar
            </Button>
            <Button
              onClick={() => { changeStatus("cancelada"); onOpenChange(false); }}
              variant="outline"
              className="h-9 text-red-500 border-red-200 hover:bg-red-50 text-sm gap-1.5"
            >
              <X className="w-3.5 h-3.5" />
              Cancelar cita
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
