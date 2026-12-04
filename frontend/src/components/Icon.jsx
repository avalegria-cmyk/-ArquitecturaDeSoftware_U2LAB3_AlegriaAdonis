import {
  Box,
  CalendarDays,
  Check,
  CircleAlert,
  CircleUserRound,
  Eye,
  ImagePlus,
  LogIn,
  LogOut,
  Minus,
  Pencil,
  Plus,
  ReceiptText,
  Search,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Trash2,
  Upload,
  UsersRound,
  X,
} from 'lucide-react';

// Íconos de la interfaz (diseño tomado del repositorio de Pamela Tapia)
const iconos = {
  alerta: CircleAlert,
  box: Box,
  calendar: CalendarDays,
  cart: ShoppingCart,
  check: Check,
  close: X,
  edit: Pencil,
  eye: Eye,
  imagen: ImagePlus,
  login: LogIn,
  logout: LogOut,
  minus: Minus,
  plus: Plus,
  receipt: ReceiptText,
  search: Search,
  shield: ShieldCheck,
  spark: Sparkles,
  trash: Trash2,
  upload: Upload,
  user: CircleUserRound,
  users: UsersRound,
};

export default function Icon({ name, size = 18, strokeWidth = 1.8 }) {
  const Componente = iconos[name];
  return <Componente aria-hidden="true" focusable="false" size={size} strokeWidth={strokeWidth} />;
}
