import React from "react";
import { AlertCircle, Inbox, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ErrorBanner({
  title = "Simulation Error",
  messages,
  onRetry,
}: {
  title?: string;
  messages: string[];
  onRetry?: () => void;
}) {
  if (messages.length === 0) return null;

  return (
    <div
      role="alert"
      className="rounded-lg border border-[#FB7185]/40 bg-[#FB7185]/10 px-4 py-3 text-sm text-[#FAFAFA]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <AlertCircle className="h-4 w-4 text-[#FB7185] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <div className="font-medium text-[#FB7185]">{title}</div>
            <ul className="space-y-0.5 text-xs text-[#FAFAFA]/90 list-disc pl-4">
              {messages.map((msg, i) => (
                <li key={i}>{msg}</li>
              ))}
            </ul>
          </div>
        </div>
        {onRetry && (
          <Button variant="secondary" size="sm" onClick={onRetry}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Retry
          </Button>
        )}
      </div>
    </div>
  );
}

export function LoadingPanel({ message = "Starting simulator..." }: { message?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center gap-3 rounded-lg border border-[#27272A] bg-[#111114] px-6 py-12 text-center"
    >
      <Loader2 className="h-6 w-6 animate-spin text-[#38BDF8]" aria-hidden="true" />
      <p className="text-sm text-[#A1A1AA]">{message}</p>
    </div>
  );
}

export function EmptyResultState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-[#27272A] bg-[#111114]/60 px-6 py-12 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-md border border-[#27272A] bg-[#18181B] text-[#A1A1AA]">
        <Inbox className="h-5 w-5" aria-hidden="true" />
      </div>
      <div className="space-y-1 max-w-md">
        <h3 className="text-sm font-medium text-[#FAFAFA]">{title}</h3>
        <p className="text-xs text-[#A1A1AA]">{description}</p>
      </div>
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
}
