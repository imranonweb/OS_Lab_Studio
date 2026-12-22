import React, { Suspense } from "react";
import type { Metadata } from "next";
import { ComparisonLab } from "@/modules/comparison/components/comparison-lab";
import { LoadingPanel } from "@/components/common/state-banners";

export const metadata: Metadata = {
  title: "Algorithm Comparison Lab",
  description:
    "Side-by-side comparison of CPU scheduling, memory allocation, and page replacement algorithms using identical datasets in C11 WebAssembly.",
};

export default function ComparisonPage() {
  return (
    <Suspense fallback={<LoadingPanel message="Loading Algorithm Comparison Lab..." />}>
      <ComparisonLab />
    </Suspense>
  );
}
