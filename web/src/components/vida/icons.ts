import {
  Camera, Car, Check, ChevronLeft, ChevronRight, CircleEuro, FileText, Heart, House, LayoutGrid,
  LoaderCircle, Lock, PawPrint, Plane, Plus, SlidersHorizontal, SquareCheckBig, UserRound, X, Zap, type LucideIcon,
} from "lucide-react";

// Design system names -> lucide-react (2px stroke, round caps, 24x24).
// Each module always uses the same icon.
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
  forward: ChevronRight,
  filter: SlidersHorizontal,
  spinner: LoaderCircle,
  lock: Lock,
  cam: Camera,
  close: X,
  person: UserRound,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof icons;
