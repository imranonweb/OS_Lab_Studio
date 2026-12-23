import type { Metadata } from "next";
import { GraduationCap, ShieldAlert } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { AboutProductsTabs } from "@/modules/about/components/about-products-tabs";

export const metadata: Metadata = {
  title: "About",
  description:
    "Explore what OS Lab Studio does, its four interactive simulator workspaces, and its educational scope.",
};

export default function AboutPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        title="About OS Lab Studio"
        description="An interactive workspace for running, visualizing, and comparing core Operating System algorithms directly in your browser."
      />

      <AboutProductsTabs />

      {/* Audience & Educational Scope */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-12">
        <div className="rounded-xl border border-[#27272A] bg-[#111114] p-5 md:col-span-7 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
            <GraduationCap className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
            Built For
          </div>
          <ul className="space-y-1.5 text-xs leading-relaxed text-[#A1A1AA] list-disc pl-4">
            <li>
              <strong className="text-[#FAFAFA]">Students:</strong> Verify textbook calculations, step through tricky edge cases, and export lab results.
            </li>
            <li>
              <strong className="text-[#FAFAFA]">Instructors:</strong> Demonstrate concepts like the Convoy Effect, fragmentation, and Belady&apos;s Anomaly live in class.
            </li>
            <li>
              <strong className="text-[#FAFAFA]">Engineers:</strong> Quickly revisit classic scheduling and memory trade-offs with zero local setup.
            </li>
          </ul>
        </div>

        <div className="rounded-xl border border-[#FBBF24]/30 bg-[#111114] p-5 md:col-span-5 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#FBBF24]">
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            Scope &amp; Limits
          </div>
          <ul className="space-y-1.5 text-xs leading-relaxed text-[#A1A1AA] list-disc pl-4">
            <li>Discrete-time educational simulator — not a kernel.</li>
            <li>SJF and Priority run in non-preemptive mode.</li>
            <li>Fixed-partition memory model (internal fragmentation only).</li>
            <li>Input limits: 64 processes/partitions, 256 page references, 16 frames.</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
