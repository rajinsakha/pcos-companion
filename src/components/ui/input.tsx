import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type = "text", ...props }, ref) => (
  <input
    ref={ref}
    type={type}
    className={cn(
      "flex min-h-11 w-full rounded-xl border border-border-strong bg-surface px-3.5 py-2.5 text-base sm:text-sm text-ink placeholder:text-muted/75 focus-visible:outline-2 focus-visible:outline-lavender-strong aria-[invalid=true]:border-urgent-border disabled:cursor-not-allowed disabled:opacity-50",
      className
    )}
    {...props}
  />
));
Input.displayName = "Input";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "flex min-h-24 w-full rounded-xl border border-border-strong bg-surface px-3.5 py-2.5 text-base sm:text-sm text-ink placeholder:text-muted/75 focus-visible:outline-2 focus-visible:outline-lavender-strong aria-[invalid=true]:border-urgent-border disabled:cursor-not-allowed disabled:opacity-50",
      className
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      "flex min-h-11 w-full rounded-xl border border-border-strong bg-surface px-3.5 py-2.5 text-base sm:text-sm text-ink focus-visible:outline-2 focus-visible:outline-lavender-strong aria-[invalid=true]:border-urgent-border disabled:cursor-not-allowed disabled:opacity-50",
      className
    )}
    {...props}
  />
));
Select.displayName = "Select";

export function FieldLabel({
  className,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn("block text-sm font-medium text-ink mb-1.5", className)}
      {...props}
    />
  );
}

/** Semantic label for button groups (pairs with role="group" aria-labelledby={id}, avoiding orphan <label>). */
export function FieldGroupLabel({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn("block text-sm font-medium text-ink mb-1.5", className)}
      {...props}
    />
  );
}

export function FieldError({
  id,
  message,
}: {
  id: string;
  message?: string | null;
}) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-1.5 text-xs font-medium text-urgent-text">
      {message}
    </p>
  );
}
