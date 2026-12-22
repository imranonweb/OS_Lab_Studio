import React, { Suspense } from "react";
import type { Metadata } from "next";
import { PagingSimulator } from "@/modules/paging/components/paging-simulator";
import { LoadingPanel } from "@/components/common/state-banners";

export const metadata: Metadata = {
  title: "Page Replacement Simulator",
  description:
    "Interactive FIFO, LRU, and Optimal page replacement simulator with step-by-step playback powered by C11 WebAssembly.",
};

export default function PagingPage() {
  return (
    <Suspense fallback={<LoadingPanel message="Loading Page Replacement Simulator..." />}>
      <PagingSimulator />
    </Suspense>
  );
}
