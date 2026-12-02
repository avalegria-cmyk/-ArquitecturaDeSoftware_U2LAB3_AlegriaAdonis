import {
  Box,
  CalendarDays,
  Check,
  CircleAlert,
  Eye,
  LogIn,
  LogOut,
  Pencil,
  Plus,
  ReceiptText,
  ShieldCheck,
  Sparkles,
  Trash2,
  UsersRound,
  X,
} from 'lucide-react';

// Íconos de la interfaz (diseño tomado del repositorio de Pamela Tapia)
const iconos = {
  alerta: CircleAlert,
  box: Box,
  calendar: CalendarDays,
  check: Check,
  close: X,
  edit: Pencil,
  eye: Eye,
  login: LogIn,
  logout: LogOut,
  plus: Plus,
  receipt: ReceiptText,
  shield: ShieldCheck,
  spark: Sparkles,
  trash: Trash2,
  users: UsersRound,
};

export default function Icon({ name, size = 18, strokeWidth = 1.8 }) {
  const Componente = iconos[name];
  return <Componente aria-hidden="true" focusable="false" size={size} strokeWidth={strokeWidth} />;
}
