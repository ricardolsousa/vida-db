import { cn } from "@/lib/utils";

// Error returned by a Server Action, announced to screen readers. Renders nothing without one.
export function FormError({ message, className }: { message?: string; className?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className={cn("type-body rounded-xl bg-coral-tint px-3 py-2 text-coral-ink", className)}>
      {message}
    </p>
  );
}
