import {
  Camera, Car, Check, ChevronLeft, ChevronRight, CircleEuro, FileText, Flame, Heart, House, LayoutGrid,
  ListTodo, LoaderCircle, Lock, NotebookPen, PawPrint, Pencil, Plane, Plus, Repeat, Search, ShoppingCart, SlidersHorizontal, SquareCheckBig, UserRound, Users, X, Zap, type LucideIcon,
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
  list: ListTodo,
  repeat: Repeat,
  edit: Pencil,
  cart: ShoppingCart,
  flame: Flame,
  note: NotebookPen,
  search: Search,
  people: Users,
  spinner: LoaderCircle,
  lock: Lock,
  cam: Camera,
  close: X,
  person: UserRound,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof icons;
