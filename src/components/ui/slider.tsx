"use client";

import * as React from "react";
import * as SliderPrimitive from "@radix-ui/react-slider";
import { cn } from "@/lib/utils";

export interface SliderProps
  extends Omit<
    React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root>,
    "value" | "onValueChange"
  > {
  value: number;
  onValueChange: (next: number) => void;
  ariaLabel?: string;
  ariaLabelledBy?: string;
}

export function Slider({
  className,
  value,
  onValueChange,
  min = 0,
  max = 10,
  step = 1,
  id,
  ariaLabel,
  ariaLabelledBy,
  "aria-label": htmlAriaLabel,
  "aria-labelledby": htmlAriaLabelledBy,
  ...props
}: SliderProps) {
  const thumbLabel = ariaLabel ?? htmlAriaLabel;
  const thumbLabelledBy = ariaLabelledBy ?? htmlAriaLabelledBy;

  return (
    <SliderPrimitive.Root
      value={[value]}
      onValueChange={([v]) => {
        if (typeof v === "number") onValueChange(v);
      }}
      min={min}
      max={max}
      step={step}
      className={cn(
        "relative flex min-h-11 w-full touch-none select-none items-center cursor-pointer",
        className
      )}
      {...props}
    >
      <SliderPrimitive.Track className="relative h-2 w-full grow overflow-hidden rounded-full bg-subtle border border-border-soft">
        <SliderPrimitive.Range className="absolute h-full bg-lavender-strong" />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb
        id={id}
        aria-label={thumbLabel}
        aria-labelledby={thumbLabelledBy}
        className="block h-6 w-6 rounded-full border-2 border-lavender-strong bg-surface shadow-xs transition-transform duration-150 hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lavender-strong disabled:pointer-events-none disabled:opacity-50"
      />
    </SliderPrimitive.Root>
  );
}
