import { cn } from "@/lib/utils";

// Linha de formulário: rótulo à esquerda, valor à direita. Agrupe 3 a 5 num Card.
export function FieldRow({
  label,
  children,
  className,
}: {
  label: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex min-h-tap-target items-center gap-3", className)}>
      <span className="type-caption text-muted-foreground">{label}</span>
      <span className="type-headline ml-auto text-right">{children}</span>
    </div>
  );
}
