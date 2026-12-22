import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-xs font-medium border transition-colors",
  {
    variants: {
      variant: {
        default: "bg-[#18181B] text-[#FAFAFA] border-[#27272A]",
        cyan: "bg-[#38BDF8]/12 text-[#38BDF8] border-[#38BDF8]/30",
        violet: "bg-[#A78BFA]/12 text-[#A78BFA] border-[#A78BFA]/30",
        amber: "bg-[#FBBF24]/12 text-[#FBBF24] border-[#FBBF24]/30",
        green: "bg-[#34D399]/12 text-[#34D399] border-[#34D399]/30",
        coral: "bg-[#FB7185]/12 text-[#FB7185] border-[#FB7185]/30",
        blue: "bg-[#60A5FA]/12 text-[#60A5FA] border-[#60A5FA]/30",
        muted: "bg-[#111114] text-[#A1A1AA] border-[#27272A]",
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
