import { Cross } from "lucide-react";
import LoginForm from "./_components/LoginForm";

const features = [
  "Agenda inteligente con recordatorios automáticos por WhatsApp",
  "Gestión de pacientes e historiales clínicos cifrados",
  "Facturación automática con exportación para gestoría",
  "Estadísticas y análisis de tu clínica en tiempo real",
];

export default function LoginPage() {
  return (
    <div className="min-h-screen flex">
      {/* Left panel — brand */}
      <div className="hidden lg:flex lg:w-[58%] bg-slate-950 flex-col justify-between p-12 relative overflow-hidden">
        {/* Decorative blobs */}
        <div className="absolute top-0 right-0 w-[480px] h-[480px] bg-blue-600/5 rounded-full -translate-y-1/3 translate-x-1/3 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-72 h-72 bg-blue-500/6 rounded-full translate-y-1/3 -translate-x-1/3 pointer-events-none" />

        {/* Logo */}
        <div className="flex items-center gap-2.5 relative z-10">
          <div className="w-9 h-9 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-600/30">
            <Cross className="w-[18px] h-[18px] text-white" strokeWidth={2.5} />
          </div>
          <span className="text-white font-semibold text-xl tracking-tight">Clinix</span>
        </div>

        {/* Main content */}
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 bg-blue-600/10 border border-blue-500/20 rounded-full px-4 py-1.5 mb-7">
            <div className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
            <span className="text-blue-400 text-xs font-medium tracking-wide">
              Software para clínicas privadas en España
            </span>
          </div>

          <h1 className="text-white text-[2.75rem] font-bold leading-[1.12] tracking-tight mb-5">
            Gestiona tu clínica
            <br />
            <span className="text-blue-400">sin complicaciones.</span>
          </h1>

          <p className="text-slate-400 text-[1.05rem] leading-relaxed mb-10 max-w-md">
            Agenda inteligente, recordatorios automáticos y facturación — todo en
            un solo lugar, diseñado para clínicas pequeñas.
          </p>

          <div className="space-y-4">
            {features.map((feature) => (
              <div key={feature} className="flex items-start gap-3.5">
                <div className="w-5 h-5 rounded-full bg-blue-600/20 border border-blue-500/30 flex items-center justify-center shrink-0 mt-0.5">
                  <svg
                    className="w-2.5 h-2.5 text-blue-400"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </div>
                <span className="text-slate-300 text-sm leading-relaxed">{feature}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Social proof */}
        <div className="relative z-10">
          <div className="flex items-center gap-4 p-4 bg-white/5 border border-white/8 rounded-xl max-w-xs">
            <div className="flex -space-x-2">
              {["FG", "MR", "AL", "PC"].map((init) => (
                <div
                  key={init}
                  className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 border-2 border-slate-900 flex items-center justify-center text-white text-[11px] font-semibold"
                >
                  {init}
                </div>
              ))}
            </div>
            <div>
              <p className="text-white text-sm font-semibold">+50 clínicas en España</p>
              <p className="text-slate-500 text-xs mt-0.5">confían en Clinix cada día</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right panel — form */}
      <div className="flex-1 flex items-center justify-center p-8 bg-slate-50">
        <LoginForm />
      </div>
    </div>
  );
}
