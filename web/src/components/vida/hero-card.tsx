import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

// Cartão de resumo do ecrã: valor grande, barra opcional e duas legendas.
export function HeroCard({
  label,
  value,
  progress,
  progressLabel,
  start,
  end,
}: {
  label: string;
  value: string;
  progress?: number;
  progressLabel?: string;
  start?: React.ReactNode;
  end?: React.ReactNode;
}) {
  return (
    <Card variant="hero" className="gap-0">
      <p className="type-caption text-brand-soft">{label}</p>
      <p className="type-display mb-3.5 mt-1">{value}</p>
      {progress !== undefined && (
        <Progress onHero value={progress} aria-label={progressLabel ?? label} />
      )}
      {(start || end) && (
        <div className="mt-2 flex justify-between text-xs text-brand-soft">
          <span>{start}</span>
          <span>{end}</span>
        </div>
      )}
    </Card>
  );
}
