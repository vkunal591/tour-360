import React from 'react';
import {
  AlertTriangle,
  Bell,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Compass,
  CreditCard,
  Glasses,
  Globe,
  Heart,
  Home,
  Info,
  KeyRound,
  Languages,
  LogOut,
  MapPin,
  Menu,
  Moon,
  Package,
  Search,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Store,
  Sun,
  Upload,
  Users,
  Video,
  Wallet,
  XCircle,
} from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import type { AppIconName } from '@tour360/shared-contracts';

const ICON_MAP: Record<AppIconName, LucideIcon> = {
  home: Home,
  compass: Compass,
  globe: Globe,
  mapPin: MapPin,
  video360: Video,
  vrHeadset: Glasses,
  calendar: Calendar,
  clock: Clock,
  users: Users,
  shieldCheck: ShieldCheck,
  keyRound: KeyRound,
  building: Building2,
  store: Store,
  shoppingCart: ShoppingCart,
  package: Package,
  wallet: Wallet,
  creditCard: CreditCard,
  bell: Bell,
  sun: Sun,
  moon: Moon,
  languages: Languages,
  search: Search,
  heart: Heart,
  checkCircle: CheckCircle2,
  alertTriangle: AlertTriangle,
  xCircle: XCircle,
  info: Info,
  upload: Upload,
  settings: Settings,
  logOut: LogOut,
  menu: Menu,
  chevronRight: ChevronRight,
};

export function AppIcon({
  name,
  size = 20,
  color,
}: {
  name: AppIconName;
  size?: number;
  color: string;
}) {
  const Icon = ICON_MAP[name];
  return <Icon size={size} color={color} />;
}
