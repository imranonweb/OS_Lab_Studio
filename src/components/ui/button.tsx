import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#55D6E8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1020] disabled:pointer-events-none disabled:opacity-45 cursor-pointer select-none",
  {
    variants: {
      variant: {
        primary:
          "bg-[#55D6E8] text-[#0B1020] hover:bg-[#70DFEE] active:bg-[#3FC7DB] font-semibold shadow-sm",
        secondary:
          "bg-[#17243A] text-[#EAF0F8] border border-[#27364D] hover:bg-[#1E2E49] hover:border-[#374C6B]",
        ghost:
          "text-[#9AAAC0] hover:text-[#EAF0F8] hover:bg-[#17243A]/80",
        danger:
          "bg-[#FB7185]/15 text-[#FB7185] border border-[#FB7185]/35 hover:bg-[#FB7185]/25",
        outline:
          "border border-[#27364D] bg-transparent text-[#EAF0F8] hover:bg-[#17243A]/60",
      },
      size: {
        sm: "h-8 px-3 text-xs",
        md: "h-9 px-4 text-sm",
        lg: "h-10 px-5 text-sm",
        icon: "h-8 w-8 p-0",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
