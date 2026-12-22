import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090B] disabled:pointer-events-none disabled:opacity-40 active:scale-[0.985] cursor-pointer select-none",
  {
    variants: {
      variant: {
        primary:
          "bg-[#FAFAFA] text-[#09090B] hover:bg-[#E4E4E7] active:bg-[#D4D4D8] font-semibold shadow-sm",
        secondary:
          "bg-[#18181B] text-[#FAFAFA] border border-[#27272A] hover:bg-[#222226] hover:border-[#3F3F46]",
        ghost:
          "text-[#A1A1AA] hover:text-[#FAFAFA] hover:bg-[#18181B]",
        danger:
          "bg-[#FB7185]/10 text-[#FB7185] border border-[#FB7185]/25 hover:bg-[#FB7185]/20",
        outline:
          "border border-[#27272A] bg-transparent text-[#FAFAFA] hover:bg-[#18181B]",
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
