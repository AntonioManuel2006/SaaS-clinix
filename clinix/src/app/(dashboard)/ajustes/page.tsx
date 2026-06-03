"use client";

import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  User,
  Building2,
  Bell,
  Shield,
  CreditCard,
  Save,
  ChevronRight,
  Loader2,
  CheckCircle2,
  Smartphone,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

const sections = [
  { id: "perfil", label: "Perfil", icon: User },
  { id: "clinica", label: "Clínica", icon: Building2 },
  { id: "notificaciones", label: "Notificaciones", icon: Bell },
  { id: "seguridad", label: "Seguridad", icon: Shield },
  { id: "facturacion", label: "Facturación", icon: CreditCard },
];

// ── 2FA state ──────────────────────────────────────────────────────────────
type TwoFAStep = "idle" | "loading" | "qr" | "verifying" | "done" | "error";

function Seccion2FA() {
  const [step, setStep]         = useState<TwoFAStep>("idle");
  const [qrUrl, setQrUrl]       = useState("");
  const [secret, setSecret]     = useState("");
  const [codigo, setCodigo]     = useState("");
  const [backups, setBackups]   = useState<string[]>([]);
  const [errMsg, setErrMsg]     = useState("");
  const [activo, setActivo]     = useState(false);

  async function iniciarSetup() {
    setStep("loading");
    setErrMsg("");
    try {
      const res  = await fetch("/api/auth/2fa/setup", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSecret(data.secretoBase32);
      setQrUrl(data.urlQR);
      setStep("qr");
    } catch (e: any) {
      setErrMsg(e.message ?? "Error al generar el código 2FA");
      setStep("error");
    }
  }

  async function verificar() {
    if (codigo.length !== 6) return;
    setStep("verifying");
    setErrMsg("");
    try {
      const res  = await fetch("/api/auth/2fa/verify", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ codigo }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      if (data.backupCodes) setBackups(data.backupCodes);
      setActivo(true);
      setStep("done");
    } catch (e: any) {
      setErrMsg(e.message ?? "Código incorrecto");
      setStep("qr");
    }
  }

  if (activo || step === "done") {
    return (
      <div className="space-y-4 max-w-md">
        <div className="flex items-center gap-3 p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-emerald-800">2FA activado correctamente</p>
            <p className="text-xs text-emerald-600 mt-0.5">
              Tu cuenta está protegida con autenticación en dos pasos.
            </p>
          </div>
        </div>
        {backups.length > 0 && (
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl">
            <p className="text-xs font-semibold text-amber-800 mb-2">
              Códigos de respaldo — guárdalos en un lugar seguro
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {backups.map(c => (
                <code key={c} className="text-xs bg-white border border-amber-200 rounded px-2 py-1 font-mono text-amber-900">
                  {c}
                </code>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (step === "qr" || step === "verifying") {
    return (
      <div className="space-y-4 max-w-md">
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-4">
          <div className="flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-slate-600" />
            <p className="text-sm font-semibold text-slate-800">Configura tu app de autenticación</p>
          </div>
          <ol className="text-xs text-slate-600 space-y-1.5 list-decimal list-inside">
            <li>Abre <strong>Google Authenticator</strong> o <strong>Authy</strong></li>
            <li>Toca "Añadir cuenta" → "Escanear código QR"</li>
            <li>O usa la clave secreta si no puedes escanear</li>
          </ol>

          {/* QR code */}
          <div className="flex justify-center">
            <div className="p-3 bg-white border border-slate-200 rounded-xl inline-block shadow-sm">
              <QRCodeSVG
                value={qrUrl}
                size={160}
                bgColor="#ffffff"
                fgColor="#0f172a"
                level="M"
              />
            </div>
          </div>

          {/* Clave manual */}
          <div className="p-3 bg-white border border-slate-200 rounded-lg">
            <p className="text-[10px] text-slate-400 uppercase tracking-wide mb-1">
              O introduce la clave manualmente
            </p>
            <code className="text-xs font-mono text-slate-700 break-all select-all leading-relaxed">
              {secret}
            </code>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-sm font-medium text-slate-700">
            Código de verificación (6 dígitos)
          </Label>
          <div className="flex gap-2">
            <Input
              value={codigo}
              onChange={e => setCodigo(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="123456"
              className="h-9 border-slate-200 font-mono tracking-widest text-center text-lg w-36"
              maxLength={6}
              inputMode="numeric"
              autoFocus
            />
            <Button
              type="button"
              onClick={verificar}
              disabled={codigo.length !== 6 || step === "verifying"}
              className="h-9 bg-blue-600 hover:bg-blue-700 text-white"
            >
              {step === "verifying" ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                "Verificar"
              )}
            </Button>
          </div>
          {errMsg && <p className="text-xs text-red-600">{errMsg}</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 max-w-md">
      <div className="p-4 bg-blue-50 border border-blue-100 rounded-xl">
        <p className="text-xs font-semibold text-blue-800 mb-1">
          Autenticación en dos pasos (2FA)
        </p>
        <p className="text-xs text-blue-600 leading-relaxed">
          Añade una capa extra de seguridad. Al iniciar sesión necesitarás
          introducir un código de tu aplicación de autenticación.
        </p>
      </div>
      <Button
        type="button"
        onClick={iniciarSetup}
        disabled={step === "loading"}
        className="h-9 bg-blue-600 hover:bg-blue-700 text-white gap-2"
      >
        {step === "loading" ? (
          <><Loader2 className="w-4 h-4 animate-spin" /> Generando...</>
        ) : (
          <><Smartphone className="w-4 h-4" /> Activar 2FA</>
        )}
      </Button>
      {step === "error" && <p className="text-xs text-red-600">{errMsg}</p>}
    </div>
  );
}

export default function AjustesPage() {
  const [activeSection, setActiveSection] = useState("perfil");
  const [saved, setSaved] = useState(false);

  function handleSave() {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <div className="p-8 max-w-[1100px]">
      <div className="mb-7">
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Ajustes</h1>
        <p className="text-slate-500 text-sm mt-0.5">Configura tu clínica y tu cuenta</p>
      </div>

      <div className="flex gap-8">
        {/* Sidebar nav */}
        <div className="w-52 shrink-0">
          <nav className="space-y-0.5">
            {sections.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveSection(id)}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all text-left",
                  activeSection === id
                    ? "bg-blue-50 text-blue-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                )}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {label}
                {activeSection === id && (
                  <ChevronRight className="w-3.5 h-3.5 ml-auto text-blue-500" />
                )}
              </button>
            ))}
          </nav>
        </div>

        {/* Content */}
        <div className="flex-1 bg-white border border-slate-100 rounded-xl shadow-sm p-7">
          {activeSection === "perfil" && (
            <div>
              <h2 className="text-base font-semibold text-slate-900 mb-1">Perfil de usuario</h2>
              <p className="text-sm text-slate-400 mb-6">Información personal de tu cuenta</p>
              <Separator className="mb-6 opacity-60" />
              <div className="space-y-5 max-w-md">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium text-slate-700">Nombre</Label>
                    <Input defaultValue="Antonio" className="h-9 bg-slate-50 border-slate-200" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium text-slate-700">Apellidos</Label>
                    <Input defaultValue="Rodríguez García" className="h-9 bg-slate-50 border-slate-200" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium text-slate-700">Correo electrónico</Label>
                  <Input defaultValue="doctor@clinixdemo.es" type="email" className="h-9 bg-slate-50 border-slate-200" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium text-slate-700">Número de colegiado</Label>
                  <Input defaultValue="41/12345" className="h-9 bg-slate-50 border-slate-200" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium text-slate-700">Especialidad</Label>
                  <Input defaultValue="Fisioterapia" className="h-9 bg-slate-50 border-slate-200" />
                </div>
              </div>
            </div>
          )}

          {activeSection === "clinica" && (
            <div>
              <h2 className="text-base font-semibold text-slate-900 mb-1">Datos de la clínica</h2>
              <p className="text-sm text-slate-400 mb-6">Información que aparece en las facturas y comunicaciones</p>
              <Separator className="mb-6 opacity-60" />
              <div className="space-y-5 max-w-md">
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium text-slate-700">Nombre de la clínica</Label>
                  <Input defaultValue="Clínica Fisio Rodríguez" className="h-9 bg-slate-50 border-slate-200" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium text-slate-700">CIF / NIF</Label>
                  <Input defaultValue="B12345678" className="h-9 bg-slate-50 border-slate-200" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium text-slate-700">Dirección</Label>
                  <Input defaultValue="C/ Sierpes 24, 41001 Sevilla" className="h-9 bg-slate-50 border-slate-200" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium text-slate-700">Teléfono</Label>
                    <Input defaultValue="954 123 456" className="h-9 bg-slate-50 border-slate-200" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium text-slate-700">WhatsApp</Label>
                    <Input defaultValue="+34 645 123 456" className="h-9 bg-slate-50 border-slate-200" />
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeSection === "notificaciones" && (
            <div>
              <h2 className="text-base font-semibold text-slate-900 mb-1">Notificaciones</h2>
              <p className="text-sm text-slate-400 mb-6">Configura cuándo y cómo se envían los recordatorios</p>
              <Separator className="mb-6 opacity-60" />
              <div className="space-y-4 max-w-md">
                {[
                  { label: "Recordatorio 24h antes de la cita", sub: "Enviado por WhatsApp automáticamente", active: true },
                  { label: "Recordatorio 2h antes de la cita", sub: "Enviado por WhatsApp automáticamente", active: true },
                  { label: "Confirmación al crear cita", sub: "Enviado por WhatsApp o email", active: false },
                  { label: "Resumen diario de agenda", sub: "Enviado al email del profesional", active: true },
                  { label: "Alerta de cancelación", sub: "Notificación push al profesional", active: false },
                ].map((item) => (
                  <div key={item.label} className="flex items-start justify-between p-4 rounded-lg border border-slate-100 hover:border-slate-200 transition-colors">
                    <div>
                      <p className="text-sm font-medium text-slate-800">{item.label}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{item.sub}</p>
                    </div>
                    <div className={cn(
                      "w-10 h-5 rounded-full relative cursor-pointer transition-colors shrink-0 mt-0.5",
                      item.active ? "bg-blue-600" : "bg-slate-200"
                    )}>
                      <div className={cn(
                        "absolute top-0.5 w-4 h-4 rounded-full bg-white shadow-sm transition-transform",
                        item.active ? "translate-x-5" : "translate-x-0.5"
                      )} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeSection === "seguridad" && (
            <div>
              <h2 className="text-base font-semibold text-slate-900 mb-1">Seguridad</h2>
              <p className="text-sm text-slate-400 mb-6">Contraseña y autenticación de tu cuenta</p>
              <Separator className="mb-6 opacity-60" />
              <div className="space-y-8 max-w-md">
                {/* Contraseña */}
                <div className="space-y-4">
                  <p className="text-sm font-semibold text-slate-700">Cambiar contraseña</p>
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium text-slate-700">Contraseña actual</Label>
                    <Input type="password" placeholder="••••••••" className="h-9 bg-slate-50 border-slate-200" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium text-slate-700">Nueva contraseña</Label>
                    <Input type="password" placeholder="••••••••" className="h-9 bg-slate-50 border-slate-200" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium text-slate-700">Confirmar nueva contraseña</Label>
                    <Input type="password" placeholder="••••••••" className="h-9 bg-slate-50 border-slate-200" />
                  </div>
                </div>

                <Separator className="opacity-60" />

                {/* 2FA */}
                <div className="space-y-3">
                  <p className="text-sm font-semibold text-slate-700">Autenticación en dos pasos</p>
                  <Seccion2FA />
                </div>

                <Separator className="opacity-60" />

                {/* Cifrado */}
                <div className="p-4 bg-blue-50 border border-blue-100 rounded-lg">
                  <p className="text-xs text-blue-700 font-medium mb-1">Cifrado de datos clínicos</p>
                  <p className="text-xs text-blue-600 leading-relaxed">
                    Historiales, DNI y diagnósticos cifrados con AES-256-GCM.
                    Solo accesibles desde tu cuenta autenticada.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeSection === "facturacion" && (
            <div>
              <h2 className="text-base font-semibold text-slate-900 mb-1">Plan y facturación</h2>
              <p className="text-sm text-slate-400 mb-6">Gestiona tu suscripción a Clinix</p>
              <Separator className="mb-6 opacity-60" />
              <div className="max-w-md space-y-4">
                <div className="p-5 border-2 border-blue-200 bg-blue-50/50 rounded-xl">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-semibold text-blue-900">Plan Pro</p>
                    <span className="text-xs font-semibold bg-blue-600 text-white px-2.5 py-1 rounded-full">Activo</span>
                  </div>
                  <p className="text-2xl font-bold text-blue-900">89 €<span className="text-sm font-medium text-blue-600">/mes</span></p>
                  <p className="text-xs text-blue-700 mt-1">Hasta 5 profesionales · Citas ilimitadas · WhatsApp</p>
                </div>
                <div className="p-4 border border-slate-100 rounded-xl space-y-2">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Próxima factura</p>
                  <p className="text-sm text-slate-800 font-medium">89,00 € el 1 de junio de 2025</p>
                  <p className="text-xs text-slate-400">Renovación automática · Cancela cuando quieras</p>
                </div>
              </div>
            </div>
          )}

          <div className="mt-8 pt-6 border-t border-slate-100 flex items-center gap-3">
            <Button
              onClick={handleSave}
              className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5 h-9 text-sm shadow-sm shadow-blue-600/20"
            >
              <Save className="w-3.5 h-3.5" />
              {saved ? "¡Guardado!" : "Guardar cambios"}
            </Button>
            <button className="h-9 px-4 text-sm text-slate-500 hover:text-slate-700 transition-colors">
              Cancelar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
