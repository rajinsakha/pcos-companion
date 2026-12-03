import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
  {
    variants: {
      variant: {
        lavender: "bg-lavender-soft text-lavender-strong border border-lavender/35",
        rose: "bg-rose-soft text-rose-strong border border-rose/45",
        sage: "bg-sage-soft text-sage-strong border border-sage/55",
        muted: "bg-subtle text-muted border border-border-soft",
        urgent: "bg-urgent-bg text-urgent-text border border-urgent-border",
        review: "bg-review-bg text-review-text border border-review-border",
      },
    },
    defaultVariants: {
      variant: "lavender",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant, className }))} {...props} />;
}
