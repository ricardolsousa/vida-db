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

// Component catalogue (development only): /dev/ui
export default function UiCatalog() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <main className="mx-auto max-w-md space-y-5 px-5 pb-32 pt-7">
      <h1 className="type-title">Components</h1>

      <HeroCard label="Available this month" value="€680.50" progress={62} start="Spent €1,119.50" end="Budget €1,800" />

      <Card>
        <ListRow icon="coin" tone="ok" title="Continente" subtitle="Groceries" end="−€42.80" />
        <ListRow icon="car" tone="amber" title="Galp" subtitle="Car · Polo" end="−€58.00" />
        <ListRow icon="paw" tone="info" title="Vet clinic" subtitle="Pets · Luna" end="−€35.00" />
        <ListRow icon="home" tone="blue" title="Polo inspection" subtitle="Due in 12 days" end={<Badge variant="warn">12 d</Badge>} />
      </Card>

      <div className="flex flex-wrap gap-2">
        <Badge variant="warn">12 d</Badge><Badge variant="ok">Paid</Badge><Badge variant="info">Shared</Badge>
        <Badge variant="amber">Today</Badge><Badge variant="blue">Invoice</Badge>
      </div>

      <div className="space-y-3">
        <Button className="w-full">Save expense</Button>
        <Button variant="secondary" className="w-full">Add account</Button>
        <Button variant="destructive" className="w-full">Delete account</Button>
      </div>

      <ToggleGroup type="single" defaultValue="all">
        <ToggleGroupItem value="all">All</ToggleGroupItem>
        <ToggleGroupItem value="expenses">Expenses</ToggleGroupItem>
        <ToggleGroupItem value="income">Income</ToggleGroupItem>
      </ToggleGroup>

      <Tabs defaultValue="today">
        <TabsList>
          <TabsTrigger value="today">Today</TabsTrigger>
          <TabsTrigger value="week">Week</TabsTrigger>
          <TabsTrigger value="all">All</TabsTrigger>
        </TabsList>
      </Tabs>

      <Card>
        <div className="space-y-2">
          <div className="flex justify-between"><span className="type-headline">Groceries</span><span className="type-caption text-muted-foreground">€246 / €300</span></div>
          <Progress value={82} tone="danger" aria-label="Groceries" />
          <div className="flex justify-between"><span className="type-headline">Car</span><span className="type-caption text-muted-foreground">€201 / €280</span></div>
          <Progress value={72} tone="warn" aria-label="Car" />
          <div className="flex justify-between"><span className="type-headline">Health</span><span className="type-caption text-muted-foreground">€38 / €100</span></div>
          <Progress value={38} aria-label="Health" />
        </div>
      </Card>

      <Card>
        <label className="flex items-center gap-3"><Checkbox /><span className="type-headline">Pay electricity bill</span></label>
        <label className="flex items-center gap-3"><Checkbox defaultChecked /><span className="type-headline text-muted-foreground line-through">Call the plumber</span></label>
        <label className="flex items-center justify-between"><span className="type-headline">Notifications</span><Switch defaultChecked /></label>
      </Card>

      <Card>
        <div className="flex items-center justify-between">
          <span className="type-headline">Drink 2 L of water</span><Badge variant="ok">5 days</Badge>
        </div>
        <div className="flex justify-between">
          {["M", "T", "W", "T", "F"].map((d, i) => <HabitDay key={i} label={d} done />)}
          <HabitDay label="S" /><HabitDay label="S" />
        </div>
      </Card>

      <Card>
        <FieldRow label="Date">Wed, 30 Dec</FieldRow>
        <FieldRow label="Reminder">1 day before</FieldRow>
        <FieldRow label="List">Car</FieldRow>
      </Card>

      <div className="space-y-1.5"><Label htmlFor="n">Account name</Label><Input id="n" placeholder="Current account" /></div>

      <KeypadDemo />

      <TabBar addHref="/finance/add" />
    </main>
  );
}
