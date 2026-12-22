import React, { Suspense } from "react";
import type { Metadata } from "next";
import { CpuSimulator } from "@/modules/cpu/components/cpu-simulator";
import { LoadingPanel } from "@/components/common/state-banners";

export const metadata: Metadata = {
  title: "CPU Scheduling Visualizer",
  description:
    "Interactive FCFS, SJF, Priority, and Round Robin CPU scheduling simulator executed in C11 WebAssembly.",
};

export default function CpuPage() {
  return (
    <Suspense fallback={<LoadingPanel message="Loading CPU Scheduling Visualizer..." />}>
      <CpuSimulator />
    </Suspense>
  );
}
