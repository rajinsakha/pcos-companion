import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-[background-color,border-color,color,transform] duration-150 ease-out enabled:active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lavender-strong disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        primary:
          "bg-lavender-strong text-on-accent hover:bg-lavender-hover",
        secondary:
          "bg-lavender-soft text-ink hover:bg-border-soft border border-border-soft",
        outline:
          "border border-border-strong bg-surface text-ink hover:bg-subtle",
        ghost: "text-ink hover:bg-subtle",
        rose: "bg-rose-soft text-rose-strong border border-rose/50 hover:bg-rose/30",
        sage: "bg-sage-soft text-sage-strong border border-sage/60 hover:bg-sage/30",
        destructive:
          "bg-urgent-text text-on-accent hover:opacity-90",
      },
      size: {
        default: "min-h-11 px-4 py-2.5",
        sm: "min-h-11 sm:min-h-9 px-3 py-1.5 text-xs rounded-lg",
        lg: "min-h-12 px-6 py-3 text-base",
        icon: "h-11 w-11",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, type = "button", ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        ref={ref}
        type={asChild ? undefined : type}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { buttonVariants };
