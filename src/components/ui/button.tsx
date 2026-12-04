import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-2xl text-sm font-semibold tracking-tight transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98] min-h-11 px-4",
  {
    variants: {
      variant: {
        default:
          "bg-[var(--accent)] text-white shadow-[0_10px_24px_var(--accent-glow)] hover:bg-[var(--accent-strong)]",
        secondary:
          "bg-white/80 text-[var(--foreground)] border border-[var(--border)] hover:bg-white",
        outline:
          "border border-[var(--border)] bg-transparent hover:bg-white/70",
        ghost: "hover:bg-white/60 text-[var(--muted)] hover:text-[var(--foreground)]",
        destructive:
          "bg-[var(--danger)] text-white hover:bg-red-700 shadow-[0_8px_20px_rgba(220,38,38,0.25)]",
      },
      size: {
        default: "h-11 px-4",
        sm: "h-9 rounded-xl px-3 text-xs",
        lg: "h-12 rounded-2xl px-6 text-base",
        icon: "h-11 w-11",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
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
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
