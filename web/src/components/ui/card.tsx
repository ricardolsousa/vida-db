import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const cardVariants = cva("flex flex-col text-card-foreground", {
  variants: {
    variant: {
      default: "gap-3.5 rounded-2xl bg-card p-4",
      // Summary card (balance, available this month)
      hero: "rounded-2xl bg-primary p-5 text-primary-foreground",
      // Featured account or bank card
      feature: "gap-3.5 rounded-3xl bg-card p-4",
      // Card of tappable rows (ListRow with href). The rows bring their own padding (8px sideways,
      // 6px above and below) for the pressed highlight, so content still sits 16px from the edge.
      // Other text inside (a date, an empty message) uses px-2 to line up with the rows.
      list: "gap-2 rounded-2xl bg-card px-2 py-2.5",
    },
  },
  defaultVariants: { variant: "default" },
});

function Card({ className, variant, ...props }: React.ComponentProps<"div"> & VariantProps<typeof cardVariants>) {
  return <div data-slot="card" className={cn(cardVariants({ variant }), className)} {...props} />;
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-header" className={cn("flex items-center justify-between gap-3", className)} {...props} />;
}

function CardTitle({ className, ...props }: React.ComponentProps<"h2">) {
  return <h2 data-slot="card-title" className={cn("type-headline", className)} {...props} />;
}

function CardDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="card-description" className={cn("type-caption text-muted-foreground", className)} {...props} />;
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-content" className={cn("flex flex-col gap-3.5", className)} {...props} />;
}

function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-footer" className={cn("flex items-center gap-3", className)} {...props} />;
}

export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter, cardVariants };
