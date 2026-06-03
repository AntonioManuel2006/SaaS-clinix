"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Phone, Mail, Plus, FileText, Edit2, MessageCircle } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import HistorialModal from "@/components/modals/HistorialModal";

export type PacienteData = {
  name: string;
  initials: string;
  age: number;
  phone: string;
  email: string;
  lastVisit: string;
  nextVisit: string | null;
  totalVisits: number;
  status: "activo" | "inactivo";
  condition: string;
  _raw?: any;
};

const dotColor: Record<string, string> = {
  completada: "bg-emerald-500",
  confirmada: "bg-blue-500",
  cancelada:  "bg-red-400",
  pendiente:  "bg-amber-400",
};

interface Props {
  paciente: PacienteData | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function PacienteSheet({ paciente, open, onOpenChange }: Props) {
  const [historialOpen, setHistorialOpen] = useState(false);

  if (!paciente) return null;

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent className="w-[420px] sm:w-[460px] p-0 flex flex-col gap-0">
          {/* Header */}
          <SheetHeader className="px-6 pt-6 pb-5 border-b border-slate-100">
            <div className="flex items-center gap-4">
              <Avatar className="w-12 h-12 shrink-0">
                <AvatarFallback className="bg-blue-600 text-white text-sm font-bold">
                  {paciente.initials}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <SheetTitle className="text-[16px] font-semibold text-slate-900 text-left leading-tight">
                  {paciente.name}
                </SheetTitle>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <span className="text-xs text-slate-400">{paciente.age > 0 ? `${paciente.age} años` : "—"}</span>
                  <span className="text-slate-200 text-xs">·</span>
                  <span className="text-xs text-slate-400">{paciente.condition}</span>
                  <Badge
                    variant="outline"
                    className={cn(
                      "text-[10px] font-medium px-1.5 h-4",
                      paciente.status === "activo"
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200/70"
                        : "bg-slate-50 text-slate-500 border-slate-200/70"
                    )}
                  >
                    {paciente.status === "activo" ? "Activo" : "Inactivo"}
                  </Badge>
                </div>
              </div>
            </div>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
            {/* Stats */}
            <div className="grid grid-cols-3 gap-3">
              {[
                { value: String(paciente.totalVisits), label: "Visitas" },
                { value: paciente.lastVisit,           label: "Última" },
                { value: paciente.nextVisit ?? "—",    label: "Próxima" },
              ].map(({ value, label }) => (
                <div key={label} className="text-center p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <p className="text-lg font-bold text-slate-900 leading-tight">{value}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">{label}</p>
                </div>
              ))}
            </div>

            <Separator className="opacity-50" />

            {/* Contacto */}
            <div className="space-y-3">
              <p className="text-[10.5px] font-semibold text-slate-400 uppercase tracking-widest">Contacto</p>
              <div className="space-y-2.5">
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
                    <Phone className="w-3.5 h-3.5 text-blue-600" />
                  </div>
                  <span className="text-sm text-slate-700">{paciente.phone}</span>
                  <button
                    onClick={() => toast.success(`WhatsApp enviado a ${paciente.name.split(" ")[0]}`)}
                    className="ml-auto text-emerald-600 hover:text-emerald-700 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                  </button>
                </div>
                {paciente.email && (
                  <div className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-lg bg-violet-50 flex items-center justify-center shrink-0">
                      <Mail className="w-3.5 h-3.5 text-violet-600" />
                    </div>
                    <span className="text-sm text-slate-700 truncate">{paciente.email}</span>
                  </div>
                )}
              </div>
            </div>

            <Separator className="opacity-50" />

            {/* Últimas citas */}
            <div className="space-y-3">
              <p className="text-[10.5px] font-semibold text-slate-400 uppercase tracking-widest">Últimas citas</p>
              <div className="space-y-1.5">
                {[
                  { date: "—", service: "Sin citas registradas", status: "pendiente" },
                ].map((v, i) => (
                  <div key={i} className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-slate-50 transition-colors">
                    <div className={`w-2 h-2 rounded-full shrink-0 ${dotColor[v.status]}`} />
                    <p className="text-xs font-medium text-slate-700 flex-1 truncate">{v.service}</p>
                    <span className="text-[11px] text-slate-400 shrink-0">{v.date}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Acciones */}
          <div className="px-6 pb-6 pt-4 border-t border-slate-100 space-y-2 shrink-0">
            <Button
              onClick={() => toast.info("Abriendo nueva cita...")}
              className="w-full h-9 bg-blue-600 hover:bg-blue-700 text-white text-sm gap-2 shadow-sm shadow-blue-600/20"
            >
              <Plus className="w-4 h-4" />
              Nueva cita para {paciente.name.split(" ")[0]}
            </Button>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="outline"
                className="h-9 text-sm border-slate-200 text-slate-600 gap-1.5 hover:bg-slate-50"
                onClick={() => setHistorialOpen(true)}
              >
                <FileText className="w-3.5 h-3.5" />
                Ver historial
              </Button>
              <Button
                variant="outline"
                className="h-9 text-sm border-slate-200 text-slate-600 gap-1.5 hover:bg-slate-50"
                onClick={() => toast.info("Abriendo editor...")}
              >
                <Edit2 className="w-3.5 h-3.5" />
                Editar datos
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* Modal historial: abre en modo "nuevo" con el paciente pre-rellenado */}
      <HistorialModal
        open={historialOpen}
        onOpenChange={setHistorialOpen}
        pacienteNombre={paciente.name}
        pacienteIniciales={paciente.initials}
      />
    </>
  );
}
