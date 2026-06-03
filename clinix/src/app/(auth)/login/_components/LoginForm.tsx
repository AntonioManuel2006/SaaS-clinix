"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Cross, Eye, EyeOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/login", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Error al iniciar sesión");
        return;
      }

      if (data.requires2FA) {
        router.push("/login/2fa");
        return;
      }

      router.push("/dashboard");
    } catch {
      setError("No se pudo conectar con el servidor");
    } finally {
      setLoading(false);
    }
  }

  function rellenarDemo() {
    setEmail("demo@clinix.es");
    setPassword("demo1234");
  }

  return (
    <div className="w-full max-w-[360px]">
      {/* Mobile logo */}
      <div className="lg:hidden flex items-center gap-2.5 mb-8">
        <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
          <Cross className="w-4 h-4 text-white" strokeWidth={2.5} />
        </div>
        <span className="font-semibold text-lg tracking-tight text-slate-900">Clinix</span>
      </div>

      <div className="mb-8">
        <h2 className="text-[1.6rem] font-bold text-slate-900 tracking-tight">
          Bienvenido de nuevo
        </h2>
        <p className="text-slate-500 mt-1.5 text-sm">
          Inicia sesión en el panel de tu clínica
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="email" className="text-sm font-medium text-slate-700">
            Correo electrónico
          </Label>
          <Input
            id="email"
            type="email"
            placeholder="doctor@tuclinica.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-10 bg-white border-slate-200 placeholder:text-slate-400 focus-visible:ring-blue-500/25 focus-visible:border-blue-500"
            required
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="password" className="text-sm font-medium text-slate-700">
              Contraseña
            </Label>
            <a
              href="#"
              className="text-xs text-blue-600 hover:text-blue-700 hover:underline font-medium"
            >
              ¿La olvidaste?
            </a>
          </div>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-10 bg-white border-slate-200 pr-10 placeholder:text-slate-400 focus-visible:ring-blue-500/25 focus-visible:border-blue-500"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {error && (
          <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-md px-3 py-2">
            {error}
          </p>
        )}

        <Button
          type="submit"
          className="w-full h-10 bg-blue-600 hover:bg-blue-700 text-white font-medium shadow-sm shadow-blue-600/20 mt-1"
          disabled={loading}
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Iniciando sesión...
            </>
          ) : (
            "Iniciar sesión"
          )}
        </Button>
      </form>

      {/* Demo credentials */}
      <button
        type="button"
        onClick={rellenarDemo}
        className="mt-5 w-full p-3.5 bg-blue-50 border border-blue-100 rounded-lg text-left hover:bg-blue-100 transition-colors"
      >
        <p className="text-xs font-semibold text-blue-700 mb-1">Cuenta de demostración</p>
        <p className="text-xs text-blue-500 font-mono">demo@clinix.es · demo1234</p>
        <p className="text-xs text-blue-400 mt-0.5">Haz clic para rellenar automáticamente</p>
      </button>

      <p className="text-center text-sm text-slate-500 mt-6">
        ¿Sin cuenta todavía?{" "}
        <a href="#" className="text-blue-600 font-medium hover:underline">
          Solicita una demo gratis
        </a>
      </p>
    </div>
  );
}
