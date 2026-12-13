'use client';

import React from 'react';
import {
  AlertTriangle,
  Award,
  BarChart3,
  Bell,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  CreditCard,
  Eye,
  Filter,
  Glasses,
  Globe,
  Headphones,
  Heart,
  Home,
  IndianRupee,
  Info,
  KeyRound,
  Languages,
  Layers,
  LayoutDashboard,
  LogOut,
  Map,
  MapPin,
  Menu,
  Moon,
  MoreVertical,
  Package,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Send,
  Settings,
  ShieldAlert,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  Store,
  Sun,
  Tag,
  Trash2,
  TrendingDown,
  TrendingUp,
  Upload,
  Users,
  Video,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import type { AppIconName } from '@tour360/shared-contracts';

export type AdminIconName =
  | AppIconName
  | 'layoutDashboard'
  | 'chevronDown'
  | 'chevronLeft'
  | 'filter'
  | 'moreVertical'
  | 'trendingUp'
  | 'trendingDown'
  | 'tag'
  | 'headphones'
  | 'award'
  | 'barChart'
  | 'sliders'
  | 'indianRupee'
  | 'rotateCcw'
  | 'x'
  | 'eye'
  | 'plus'
  | 'check'
  | 'trash'
  | 'edit'
  | 'send'
  | 'shieldAlert'
  | 'sparkles'
  | 'map'
  | 'layers';

const ICON_COMPONENTS: Record<
  AdminIconName,
  React.ComponentType<{ size?: number; className?: string }>
> = {
  home: Home,
  layoutDashboard: LayoutDashboard,
  compass: Compass,
  globe: Globe,
  mapPin: MapPin,
  map: Map,
  layers: Layers,
  video360: Video,
  vrHeadset: Glasses,
  calendar: Calendar,
  clock: Clock,
  users: Users,
  shieldCheck: ShieldCheck,
  shieldAlert: ShieldAlert,
  keyRound: KeyRound,
  building: Building2,
  store: Store,
  shoppingCart: ShoppingCart,
  package: Package,
  edit: Pencil,
  wallet: Wallet,
  creditCard: CreditCard,
  bell: Bell,
  sun: Sun,
  moon: Moon,
  languages: Languages,
  search: Search,
  heart: Heart,
  checkCircle: CheckCircle2,
  check: Check,
  alertTriangle: AlertTriangle,
  xCircle: XCircle,
  x: X,
  info: Info,
  upload: Upload,
  settings: Settings,
  logOut: LogOut,
  menu: Menu,
  chevronRight: ChevronRight,
  chevronLeft: ChevronLeft,
  chevronDown: ChevronDown,
  filter: Filter,
  rotateCcw: RotateCcw,
  moreVertical: MoreVertical,
  trendingUp: TrendingUp,
  trendingDown: TrendingDown,
  tag: Tag,
  headphones: Headphones,
  award: Award,
  barChart: BarChart3,
  sliders: SlidersHorizontal,
  indianRupee: IndianRupee,
  eye: Eye,
  plus: Plus,
  trash: Trash2,
  send: Send,
  sparkles: Sparkles,
};

export function AppIcon({
  name,
  size = 18,
  className,
}: {
  name: AdminIconName;
  size?: number;
  className?: string;
}) {
  const Icon = ICON_COMPONENTS[name] ?? LayoutDashboard;
  return <Icon size={size} className={className} aria-hidden="true" />;
}
