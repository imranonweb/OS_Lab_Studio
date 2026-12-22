import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-xs font-medium border transition-colors",
  {
    variants: {
      variant: {
        default: "bg-[#17243A] text-[#EAF0F8] border-[#27364D]",
        cyan: "bg-[#55D6E8]/12 text-[#55D6E8] border-[#55D6E8]/30",
        violet: "bg-[#A78BFA]/12 text-[#A78BFA] border-[#A78BFA]/30",
        amber: "bg-[#FBBF63]/12 text-[#FBBF63] border-[#FBBF63]/30",
        green: "bg-[#4ADEB3]/12 text-[#4ADEB3] border-[#4ADEB3]/30",
        coral: "bg-[#FB7185]/12 text-[#FB7185] border-[#FB7185]/30",
        blue: "bg-[#60A5FA]/12 text-[#60A5FA] border-[#60A5FA]/30",
        muted: "bg-[#111A2E] text-[#9AAAC0] border-[#27364D]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
