"use client";

import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

export interface ChartSeriesConfig {
  key: string;
  label: string;
  color: string;
}

interface ComparisonBarChartProps {
  data: Array<Record<string, string | number>>;
  series: ChartSeriesConfig[];
  unit?: string;
  height?: number;
  animationKey?: number;
}

export function ComparisonBarChart({
  data,
  series,
  unit = "",
  height = 280,
  animationKey = 0,
}: ComparisonBarChartProps) {
  const reducedMotion = useReducedMotion();

  return (
    <div style={{ width: "100%", height }} aria-label="Algorithm comparison bar chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          key={animationKey}
          data={data}
          margin={{ top: 12, right: 16, left: 0, bottom: 8 }}
          barGap={6}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#27272A" vertical={false} />
          <XAxis
            dataKey="name"
            stroke="#A1A1AA"
            tick={{ fill: "#FAFAFA", fontSize: 12, fontFamily: "var(--font-mono)" }}
            axisLine={{ stroke: "#27272A" }}
            tickLine={false}
          />
          <YAxis
            stroke="#A1A1AA"
            tick={{ fill: "#A1A1AA", fontSize: 11, fontFamily: "var(--font-mono)" }}
            axisLine={{ stroke: "#27272A" }}
            tickLine={false}
            unit={unit}
          />
          <Tooltip
            cursor={{ fill: "rgba(56, 189, 248, 0.06)" }}
            contentStyle={{
              backgroundColor: "#09090B",
              borderColor: "#27272A",
              borderRadius: "8px",
              fontSize: "12px",
              fontFamily: "var(--font-mono)",
              color: "#FAFAFA",
            }}
            itemStyle={{ color: "#FAFAFA" }}
            labelStyle={{ color: "#38BDF8", fontWeight: 600, marginBottom: "4px" }}
          />
          <Legend
            wrapperStyle={{ fontSize: "12px", paddingTop: "8px", color: "#A1A1AA" }}
          />
          {series.map((s, idx) => (
            <Bar
              key={s.key}
              dataKey={s.key}
              name={s.label}
              fill={s.color}
              radius={[4, 4, 0, 0]}
              maxBarSize={44}
              isAnimationActive={!reducedMotion}
              animationBegin={idx * 120}
              animationDuration={680}
              animationEasing="ease-out"
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
