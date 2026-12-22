import React from "react";
import { Badge } from "@/components/ui/badge";

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}

export function PageHeader({ eyebrow, title, description, actions }: PageHeaderProps) {
  return (
    <div className="mb-5 flex flex-col gap-3 border-b border-[#27364D]/70 pb-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1">
        {eyebrow && (
          <Badge variant="cyan" className="font-mono text-[10px] uppercase tracking-wider">
            {eyebrow}
          </Badge>
        )}
        <h1 className="text-2xl font-semibold tracking-tight text-[#EAF0F8]">
          {title}
        </h1>
        {description && (
          <p className="text-xs text-[#9AAAC0]">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}
