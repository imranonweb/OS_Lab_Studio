"use client";

import Link from "next/link";
import { Clock, Trash2, ArrowUpRight, History } from "lucide-react";
import { useLocalHistory } from "@/hooks/use-local-history";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const MODULE_TONE: Record<string, "cyan" | "violet" | "green" | "amber"> = {
  cpu: "cyan",
  memory: "violet",
  paging: "green",
  comparison: "amber",
};

export function RecentRunsPanel() {
  const { entries, clearHistory } = useLocalHistory();

  if (entries.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="recent-runs-heading" className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-[#55D6E8]" aria-hidden="true" />
          <h2 id="recent-runs-heading" className="text-sm font-semibold uppercase tracking-wider text-[#9AAAC0]">
            Recent Local Simulations
          </h2>
          <span className="font-mono text-[11px] text-[#9AAAC0]/70">(browser localStorage)</span>
        </div>
        <Button variant="ghost" size="sm" onClick={clearHistory}>
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          Clear
        </Button>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {entries.map((entry) => (
          <Link
            key={entry.id}
            href={entry.href}
            className="group flex flex-col justify-between rounded-lg border border-[#27364D] bg-[#111A2E] p-3.5 transition-colors hover:border-[#55D6E8]/50 hover:bg-[#17243A]/70"
          >
            <div className="flex items-center justify-between gap-2">
              <Badge variant={MODULE_TONE[entry.module] ?? "default"} className="font-mono text-[10px] uppercase">
                {entry.algorithmLabel}
              </Badge>
              <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#9AAAC0]">
                <Clock className="h-3 w-3" aria-hidden="true" />
                {entry.timestamp}
              </span>
            </div>
            <div className="mt-2 flex items-end justify-between gap-2">
              <p className="font-mono text-xs text-[#EAF0F8]/90 truncate">{entry.summaryText}</p>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#9AAAC0] group-hover:text-[#55D6E8] transition-colors" aria-hidden="true" />
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
