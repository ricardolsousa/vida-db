import { Card } from "@/components/ui/card";
import { ListRow } from "@/components/vida/list-row";

export default function Page() {
  return (
    <main className="space-y-4">
      <h1 className="type-title">Finanças</h1>
      <Card>
        <ListRow icon="coin" tone="ok" title="Movimentos" subtitle="Despesas, receitas e transferências" href="/financas/movimentos" />
      </Card>
      <p className="type-body text-muted-foreground">O resumo, orçamentos e contas ainda estão em construção.</p>
    </main>
  );
}
