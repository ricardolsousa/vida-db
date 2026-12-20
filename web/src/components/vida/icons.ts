import {
  Camera, Car, Check, ChevronLeft, CircleEuro, FileText, Heart, House, LayoutGrid,
  Lock, PawPrint, Plane, Plus, SquareCheckBig, X, Zap, type LucideIcon,
} from "lucide-react";

// Nomes do design system -> lucide-react (2px de traço, pontas redondas, 24x24).
// Cada módulo usa sempre o mesmo ícone.
export const icons = {
  home: House,
  coin: CircleEuro,
  check: SquareCheckBig,
  tick: Check,
  grid: LayoutGrid,
  plus: Plus,
  car: Car,
  paw: PawPrint,
  heart: Heart,
  doc: FileText,
  plane: Plane,
  bolt: Zap,
  back: ChevronLeft,
  lock: Lock,
  cam: Camera,
  close: X,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof icons;
