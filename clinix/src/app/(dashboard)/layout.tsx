import AppSidebar from "@/components/layout/AppSidebar";
import { PacientesProvider } from "@/context/PacientesContext";
import { CitasProvider } from "@/context/CitasContext";
import { HistorialesProvider } from "@/context/HistorialesContext";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <PacientesProvider>
      <CitasProvider>
        <HistorialesProvider>
          <div className="flex min-h-screen">
            <AppSidebar />
            <main className="flex-1 overflow-y-auto bg-slate-50">{children}</main>
          </div>
        </HistorialesProvider>
      </CitasProvider>
    </PacientesProvider>
  );
}
