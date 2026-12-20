import * as React from "react";
import { Slot } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

// "Chip" no design system. O tom segue o módulo ou o estado:
// ok = Finanças/pago · warn = vence em breve/dívida · info = Animais/informação · amber = Carro/hoje · blue = Casa/documentos
const badgeVariants = cva(
  "type-label inline-flex w-fit shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-pill px-2.5 py-1 [&>svg]:size-3 [&>svg]:pointer-events-none",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground",
        secondary: "bg-muted text-muted-foreground",
        outline: "border border-input text-foreground",
        destructive: "bg-destructive text-white",
        ok: "bg-brand-tint text-brand",
        warn: "bg-coral-tint text-coral-ink",
        info: "bg-violet-tint text-violet-ink",
        amber: "bg-amber-tint text-amber-ink",
        blue: "bg-blue-tint text-blue-ink",
      },
    },
    defaultVariants: { variant: "secondary" },
  },
);

function Badge({
  className,
  variant,
  asChild = false,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span";
  return <Comp data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
