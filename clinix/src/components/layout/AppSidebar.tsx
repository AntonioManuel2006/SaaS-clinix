"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Calendar,
  Users,
  FileText,
  Receipt,
  Settings,
  LogOut,
  Cross,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

const navItems = [
  { href: "/dashboard", label: "Resumen", icon: LayoutDashboard },
  { href: "/agenda", label: "Agenda", icon: Calendar },
  { href: "/pacientes", label: "Pacientes", icon: Users },
  { href: "/historiales", label: "Historiales", icon: FileText },
  { href: "/facturacion", label: "Facturación", icon: Receipt },
];

export default function AppSidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-60 min-h-screen bg-slate-950 flex flex-col border-r border-slate-800/60 shrink-0">
      {/* Logo */}
      <div className="h-16 flex items-center px-5 border-b border-slate-800/60">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center shrink-0 shadow-lg shadow-blue-600/25">
            <Cross className="w-4 h-4 text-white" strokeWidth={2.5} />
          </div>
          <span className="text-white font-semibold text-[17px] tracking-tight">Clinix</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-5 space-y-0.5">
        <p className="px-3 pb-2.5 text-[10.5px] font-semibold text-slate-600 uppercase tracking-widest">
          Principal
        </p>
        {navItems.map(({ href, label, icon: Icon }) => {
          const active =
            pathname === href ||
            (href !== "/dashboard" && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13.5px] font-medium transition-all duration-150",
                active
                  ? "bg-blue-600/15 text-blue-400"
                  : "text-slate-400 hover:bg-slate-800/70 hover:text-slate-200"
              )}
            >
              <Icon
                className={cn(
                  "w-[17px] h-[17px] shrink-0",
                  active ? "text-blue-400" : ""
                )}
                strokeWidth={active ? 2 : 1.75}
              />
              {label}
              {active && (
                <div className="ml-auto w-1.5 h-1.5 rounded-full bg-blue-400/80" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom section */}
      <div className="px-3 pb-4">
        <div className="border-t border-slate-800/60 pt-3 mb-1">
          <Link
            href="/ajustes"
            className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13.5px] font-medium transition-all",
              pathname === "/ajustes"
                ? "bg-blue-600/15 text-blue-400"
                : "text-slate-400 hover:bg-slate-800/70 hover:text-slate-200"
            )}
          >
            <Settings className="w-[17px] h-[17px] shrink-0" strokeWidth={1.75} />
            Ajustes
          </Link>
        </div>

        {/* User profile */}
        <div className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-slate-800/50 transition-colors group cursor-pointer mt-1">
          <Avatar className="w-7 h-7 shrink-0">
            <AvatarFallback className="bg-blue-600 text-white text-xs font-semibold">
              DR
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-slate-200 text-[13px] font-medium truncate leading-tight">
              Dr. Rodríguez
            </p>
            <p className="text-slate-500 text-[11px] truncate leading-tight mt-0.5">
              admin · Clínica Demo
            </p>
          </div>
          <LogOut className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-400 transition-colors shrink-0" />
        </div>
      </div>
    </aside>
  );
}
