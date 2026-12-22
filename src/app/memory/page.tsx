import React, { Suspense } from "react";
import type { Metadata } from "next";
import { MemorySimulator } from "@/modules/memory/components/memory-simulator";
import { LoadingPanel } from "@/components/common/state-banners";

export const metadata: Metadata = {
  title: "Memory Management Simulator",
  description:
    "Interactive fixed-partition First Fit, Best Fit, and Worst Fit memory allocation simulator powered by C11 WebAssembly.",
};

export default function MemoryPage() {
  return (
    <Suspense fallback={<LoadingPanel message="Loading Memory Management Simulator..." />}>
      <MemorySimulator />
    </Suspense>
  );
}
