"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Line, LineChart } from "recharts";
import { GlassCard } from "@/components/glass-card";
import type { ChartPoint } from "@/types/nutrition";

type ChartType = "line" | "area" | "bar";

type ChartCardProps = {
  title: string;
  subtitle: string;
  data: ChartPoint[];
  type: ChartType;
  dataKey: keyof ChartPoint;
  stroke?: string;
  fill?: string;
};

export function ChartCard({ title, subtitle, data, type, dataKey, stroke = "#7c5cff", fill = "rgba(124,92,255,0.22)" }: ChartCardProps) {
  return (
    <GlassCard className="space-y-5">
      <div>
        <div className="text-xs uppercase tracking-[0.3em] text-white/55">{subtitle}</div>
        <h3 className="mt-2 text-2xl font-semibold text-white">{title}</h3>
      </div>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          {type === "line" ? (
            <LineChart data={data}>
              <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
              <XAxis dataKey="label" stroke="rgba(255,255,255,0.45)" tickLine={false} axisLine={false} />
              <YAxis stroke="rgba(255,255,255,0.45)" tickLine={false} axisLine={false} />
              <Tooltip contentStyle={{ background: "rgba(8,8,16,0.94)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 16 }} />
              <Line type="monotone" dataKey={dataKey as string} stroke={stroke} strokeWidth={3} dot={false} />
            </LineChart>
          ) : type === "area" ? (
            <AreaChart data={data}>
              <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
              <XAxis dataKey="label" stroke="rgba(255,255,255,0.45)" tickLine={false} axisLine={false} />
              <YAxis stroke="rgba(255,255,255,0.45)" tickLine={false} axisLine={false} />
              <Tooltip contentStyle={{ background: "rgba(8,8,16,0.94)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 16 }} />
              <Area type="monotone" dataKey={dataKey as string} stroke={stroke} fill={fill} strokeWidth={3} />
            </AreaChart>
          ) : (
            <BarChart data={data}>
              <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
              <XAxis dataKey="label" stroke="rgba(255,255,255,0.45)" tickLine={false} axisLine={false} />
              <YAxis stroke="rgba(255,255,255,0.45)" tickLine={false} axisLine={false} />
              <Tooltip contentStyle={{ background: "rgba(8,8,16,0.94)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 16 }} />
              <Bar dataKey={dataKey as string} radius={[12, 12, 0, 0]} fill={stroke} />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </GlassCard>
  );
}
