import * as React from "react";
import { cn } from "@/lib/utils";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = "text", ...props }, ref) => {
    return (
      <input
        ref={ref}
        type={type}
        className={cn(
          "flex h-9 w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 py-1.5 text-sm text-[#FAFAFA] placeholder:text-[#71717A] transition-colors focus-visible:outline-none focus-visible:border-[#38BDF8] focus-visible:ring-1 focus-visible:ring-[#38BDF8] disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";
