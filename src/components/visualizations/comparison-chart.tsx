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
          <CartesianGrid strokeDasharray="3 3" stroke="#27364D" vertical={false} />
          <XAxis
            dataKey="name"
            stroke="#9AAAC0"
            tick={{ fill: "#EAF0F8", fontSize: 12, fontFamily: "var(--font-mono)" }}
            axisLine={{ stroke: "#27364D" }}
            tickLine={false}
          />
          <YAxis
            stroke="#9AAAC0"
            tick={{ fill: "#9AAAC0", fontSize: 11, fontFamily: "var(--font-mono)" }}
            axisLine={{ stroke: "#27364D" }}
            tickLine={false}
            unit={unit}
          />
          <Tooltip
            cursor={{ fill: "rgba(85, 214, 232, 0.06)" }}
            contentStyle={{
              backgroundColor: "#0B1020",
              borderColor: "#27364D",
              borderRadius: "8px",
              fontSize: "12px",
              fontFamily: "var(--font-mono)",
              color: "#EAF0F8",
            }}
            itemStyle={{ color: "#EAF0F8" }}
            labelStyle={{ color: "#55D6E8", fontWeight: 600, marginBottom: "4px" }}
          />
          <Legend
            wrapperStyle={{ fontSize: "12px", paddingTop: "8px", color: "#9AAAC0" }}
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
