import {
  Utensils, Car, Home, Heart, Film, ShoppingBag, Wifi,
  GraduationCap, Plane, Gift, Wrench, Shirt, Coffee,
  Dumbbell, PiggyBank, CreditCard, Smartphone, BookOpen,
  Music, Briefcase, Building2, Zap, Droplets,
  Pill, Bus, Gamepad2, Palette, Tag, Receipt,
  ArrowUpRight, ArrowDownLeft, type LucideIcon
} from 'lucide-react';

export interface IconEntry {
  name: string;
  label: string;
  component: LucideIcon;
}

export const AVAILABLE_ICONS: IconEntry[] = [
  { name: 'utensils', label: 'Comida', component: Utensils },
  { name: 'coffee', label: 'Bebidas', component: Coffee },
  { name: 'car', label: 'Auto', component: Car },
  { name: 'bus', label: 'Transporte', component: Bus },
  { name: 'home', label: 'Casa', component: Home },
  { name: 'building2', label: 'Edificio', component: Building2 },
  { name: 'heart', label: 'Salud', component: Heart },
  { name: 'pill', label: 'Medicina', component: Pill },
  { name: 'film', label: 'Entretenimiento', component: Film },
  { name: 'gamepad2', label: 'Juegos', component: Gamepad2 },
  { name: 'music', label: 'Música', component: Music },
  { name: 'shopping-bag', label: 'Compras', component: ShoppingBag },
  { name: 'shirt', label: 'Ropa', component: Shirt },
  { name: 'wifi', label: 'Servicios', component: Wifi },
  { name: 'zap', label: 'Electricidad', component: Zap },
  { name: 'droplets', label: 'Agua', component: Droplets },
  { name: 'smartphone', label: 'Tecnología', component: Smartphone },
  { name: 'graduation-cap', label: 'Educación', component: GraduationCap },
  { name: 'book-open', label: 'Libros', component: BookOpen },
  { name: 'plane', label: 'Viajes', component: Plane },
  { name: 'gift', label: 'Regalos', component: Gift },
  { name: 'dumbbell', label: 'Fitness', component: Dumbbell },
  { name: 'palette', label: 'Arte', component: Palette },
  { name: 'briefcase', label: 'Trabajo', component: Briefcase },
  { name: 'wrench', label: 'Mantenimiento', component: Wrench },
  { name: 'piggy-bank', label: 'Ahorro', component: PiggyBank },
  { name: 'credit-card', label: 'Pagos', component: CreditCard },
  { name: 'receipt', label: 'Recibos', component: Receipt },
  { name: 'tag', label: 'General', component: Tag },
];

const ICON_MAP: Record<string, LucideIcon> = {};
AVAILABLE_ICONS.forEach(entry => {
  ICON_MAP[entry.name] = entry.component;
});

/** Renders a Lucide icon by name, or falls back to raw text (for legacy emoji values). */
export function CategoryIcon({
  name,
  className = 'w-5 h-5',
  ...props
}: {
  name: string;
  className?: string;
  [key: string]: any;
}) {
  const Icon = ICON_MAP[name];
  if (Icon) return <Icon className={className} {...props} />;
  // Fallback: render the raw string (likely a legacy emoji)
  return <span className="text-lg leading-none">{name}</span>;
}

export { ArrowUpRight, ArrowDownLeft };

/** Consistent color palette for charts — never random. */
export const CHART_PALETTE = [
  '#6366f1', // indigo
  '#8b5cf6', // violet
  '#06b6d4', // cyan
  '#f59e0b', // amber
  '#ec4899', // pink
  '#14b8a6', // teal
  '#f97316', // orange
  '#64748b', // slate
];
