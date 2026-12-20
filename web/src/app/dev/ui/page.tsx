import { notFound } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { KeypadDemo } from "./keypad-demo";
import { FieldRow } from "@/components/vida/field-row";
import { HabitDay } from "@/components/vida/habit-day";
import { HeroCard } from "@/components/vida/hero-card";
import { ListRow } from "@/components/vida/list-row";
import { TabBar } from "@/components/vida/tab-bar";

// Catálogo de componentes (só em desenvolvimento): /dev/ui
export default function UiCatalog() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <main className="mx-auto max-w-md space-y-5 px-5 pb-32 pt-7">
      <h1 className="type-title">Componentes</h1>

      <HeroCard label="Disponível este mês" value="680,50 €" progress={62} start="Gasto 1 119,50 €" end="Orçamento 1 800 €" />

      <Card>
        <ListRow icon="coin" tone="ok" title="Continente" subtitle="Alimentação" end="−42,80 €" />
        <ListRow icon="car" tone="amber" title="Galp" subtitle="Carro · Polo" end="−58,00 €" />
        <ListRow icon="paw" tone="info" title="Clínica Vet" subtitle="Animais · Luna" end="−35,00 €" />
        <ListRow icon="home" tone="blue" title="Inspeção do Polo" subtitle="Vence em 12 dias" end={<Badge variant="warn">12 d</Badge>} />
      </Card>

      <div className="flex flex-wrap gap-2">
        <Badge variant="warn">12 d</Badge><Badge variant="ok">Pago</Badge><Badge variant="info">Partilhada</Badge>
        <Badge variant="amber">Hoje</Badge><Badge variant="blue">Fatura</Badge>
      </div>

      <div className="space-y-3">
        <Button className="w-full">Guardar despesa</Button>
        <Button variant="secondary" className="w-full">Adicionar conta</Button>
        <Button variant="destructive" className="w-full">Apagar conta</Button>
      </div>

      <ToggleGroup type="single" defaultValue="todos">
        <ToggleGroupItem value="todos">Todos</ToggleGroupItem>
        <ToggleGroupItem value="despesas">Despesas</ToggleGroupItem>
        <ToggleGroupItem value="receitas">Receitas</ToggleGroupItem>
      </ToggleGroup>

      <Tabs defaultValue="hoje">
        <TabsList>
          <TabsTrigger value="hoje">Hoje</TabsTrigger>
          <TabsTrigger value="semana">Semana</TabsTrigger>
          <TabsTrigger value="todas">Todas</TabsTrigger>
        </TabsList>
      </Tabs>

      <Card>
        <div className="space-y-2">
          <div className="flex justify-between"><span className="type-headline">Alimentação</span><span className="type-caption text-muted-foreground">246 € / 300 €</span></div>
          <Progress value={82} tone="danger" aria-label="Alimentação" />
          <div className="flex justify-between"><span className="type-headline">Carro</span><span className="type-caption text-muted-foreground">201 € / 280 €</span></div>
          <Progress value={72} tone="warn" aria-label="Carro" />
          <div className="flex justify-between"><span className="type-headline">Saúde</span><span className="type-caption text-muted-foreground">38 € / 100 €</span></div>
          <Progress value={38} aria-label="Saúde" />
        </div>
      </Card>

      <Card>
        <label className="flex items-center gap-3"><Checkbox /><span className="type-headline">Pagar eletricidade</span></label>
        <label className="flex items-center gap-3"><Checkbox defaultChecked /><span className="type-headline text-muted-foreground line-through">Ligar ao canalizador</span></label>
        <label className="flex items-center justify-between"><span className="type-headline">Notificações</span><Switch defaultChecked /></label>
      </Card>

      <Card>
        <div className="flex items-center justify-between">
          <span className="type-headline">Beber 2 L de água</span><Badge variant="ok">5 dias</Badge>
        </div>
        <div className="flex justify-between">
          {["S", "T", "Q", "Q", "S"].map((d, i) => <HabitDay key={i} label={d} done />)}
          <HabitDay label="S" /><HabitDay label="D" />
        </div>
      </Card>

      <Card>
        <FieldRow label="Data">Sex, 30 dez</FieldRow>
        <FieldRow label="Lembrete">1 dia antes</FieldRow>
        <FieldRow label="Lista">Carro</FieldRow>
      </Card>

      <div className="space-y-1.5"><Label htmlFor="n">Nome da conta</Label><Input id="n" placeholder="Conta ordenado" /></div>

      <KeypadDemo />

      <TabBar addHref="/financas" />
    </main>
  );
}
