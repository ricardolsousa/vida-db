import * as React from "react";
import { Slot } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap font-extrabold transition-[color,background-color,opacity,transform] duration-150 outline-none motion-safe:active:scale-[0.97] active:opacity-80 disabled:pointer-events-none disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        // Primary: one per screen, at the end of the content
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        // Secondary: "New list", "Add account"
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        outline: "border border-input bg-card text-foreground hover:bg-accent",
        ghost: "text-foreground hover:bg-muted",
        destructive: "bg-destructive text-white hover:bg-destructive/90",
        link: "text-primary underline-offset-4 hover:underline",
        // Central + button of the bottom bar (the only element with a shadow)
        fab: "-mt-[22px] rounded-full bg-coral text-on-coral shadow-fab hover:bg-coral/90",
      },
      size: {
        default: "h-control-height rounded-xl px-6 text-base",
        sm: "min-h-tap-target rounded-lg px-4 text-sm font-bold",
        icon: "size-11 rounded-lg",
        fab: "size-14",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "button";
  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size: variant === "fab" ? "fab" : size }), className)}
      {...props}
    />
  );
}

export { Button, buttonVariants };
