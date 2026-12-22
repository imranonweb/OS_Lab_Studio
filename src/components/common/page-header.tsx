import React from "react";
import { Badge } from "@/components/ui/badge";

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  description: string;
  actions?: React.ReactNode;
}

export function PageHeader({ eyebrow, title, description, actions }: PageHeaderProps) {
  return (
    <div className="mb-6 flex flex-col gap-4 border-b border-[#27364D]/80 pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1.5 max-w-3xl">
        {eyebrow && (
          <Badge variant="cyan" className="font-mono text-[10px] uppercase tracking-wider">
            {eyebrow}
          </Badge>
        )}
        <h1 className="text-2xl font-semibold tracking-tight text-[#EAF0F8] sm:text-3xl">
          {title}
        </h1>
        <p className="text-sm text-[#9AAAC0] leading-relaxed">{description}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}
