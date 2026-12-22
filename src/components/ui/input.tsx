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
          "flex h-9 w-full rounded-md border border-[#27364D] bg-[#0B1020] px-3 py-1.5 text-sm text-[#EAF0F8] placeholder:text-[#9AAAC0]/60 transition-colors focus-visible:outline-none focus-visible:border-[#55D6E8] focus-visible:ring-1 focus-visible:ring-[#55D6E8] disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";
