"use client";

import { useMemo } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useCitas } from "@/context/CitasContext";
import { toLocalYMD } from "@/lib/dates";

const DAYS_LABEL = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

function getMondayOf(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function CustomTooltip({ active, payload, label }: {
  active?: boolean;
  payload?: { value: number; name: string; color: string }[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-slate-100 rounded-xl p-3 shadow-lg text-xs min-w-[130px]">
      <p className="font-semibold text-slate-800 mb-2">{label}</p>
      {payload.map(p => (
        <div key={p.name} className="flex items-center justify-between gap-4 mb-1 last:mb-0">
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full" style={{ background: p.color }} />
            <span className="text-slate-500">
              {p.name === "esta" ? "Esta semana" : "Sem. pasada"}
            </span>
          </div>
          <span className="font-semibold text-slate-800">{p.value} citas</span>
        </div>
      ))}
    </div>
  );
}

export default function WeeklyChart() {
  const { citas } = useCitas();

  const { data, rangoLabel, totalEsta, diff } = useMemo(() => {
    const hoy          = new Date();
    const lunesEsta    = getMondayOf(hoy);
    const lunesPasada  = new Date(lunesEsta);
    lunesPasada.setDate(lunesPasada.getDate() - 7);

    const data = DAYS_LABEL.map((day, i) => {
      const dEsta   = new Date(lunesEsta);  dEsta.setDate(dEsta.getDate() + i);
      const dPasada = new Date(lunesPasada); dPasada.setDate(dPasada.getDate() + i);
      const ymdEsta   = toLocalYMD(dEsta);
      const ymdPasada = toLocalYMD(dPasada);
      return {
        day,
        esta:   citas.filter(c => c.fecha === ymdEsta).length,
        pasada: citas.filter(c => c.fecha === ymdPasada).length,
      };
    });

    const totalEsta   = data.reduce((s, d) => s + d.esta, 0);
    const totalPasada = data.reduce((s, d) => s + d.pasada, 0);
    const diff        = totalEsta - totalPasada;

    const sabado = new Date(lunesEsta); sabado.setDate(sabado.getDate() + 5);
    const rangoLabel = `${lunesEsta.getDate()}–${sabado.getDate()} ${hoy.toLocaleDateString("es-ES", { month: "long", year: "numeric" })}`;

    return { data, rangoLabel, totalEsta, diff };
  }, [citas]);

  return (
    <Card className="border-slate-100 shadow-sm col-span-2">
      <CardHeader className="px-5 pt-5 pb-3">
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-[15px] font-semibold text-slate-900">
              Actividad semanal
            </CardTitle>
            <p className="text-xs text-slate-400 mt-0.5 capitalize">{rangoLabel}</p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-slate-900 tabular-nums">{totalEsta}</p>
            <p className={`text-xs font-medium mt-0.5 ${diff >= 0 ? "text-emerald-600" : "text-red-500"}`}>
              {diff >= 0 ? "+" : ""}{diff} vs sem. anterior
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4 mt-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <div className="w-3 h-3 rounded-sm bg-blue-500" />Esta semana
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <div className="w-3 h-3 rounded-sm bg-slate-200" />Semana pasada
          </div>
        </div>
      </CardHeader>
      <CardContent className="px-5 pb-5">
        <ResponsiveContainer width="100%" height={190}>
          <BarChart data={data} margin={{ top: 4, right: 4, left: -24, bottom: 0 }} barGap={3}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
            <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} allowDecimals={false} />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: "#f8fafc", radius: 6 }} />
            <Bar dataKey="pasada" fill="#e2e8f0" radius={[4, 4, 0, 0]} barSize={13} />
            <Bar dataKey="esta"   fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={13} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
