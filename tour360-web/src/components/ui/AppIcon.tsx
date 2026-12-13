'use client';

import React from 'react';
import {
  AlertTriangle,
  Anchor,
  ArrowRight,
  Award,
  BarChart3,
  Bell,
  Building2,
  Calendar,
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
  Info,
  KeyRound,
  Languages,
  Layers,
  LayoutGrid,
  List,
  LogOut,
  Map as MapIcon,
  MapPin,
  Maximize2,
  Menu,
  Minimize2,
  Moon,
  MoreVertical,
  Mountain,
  Navigation,
  Package,
  Plus,
  RotateCcw,
  Search,
  Send,
  Settings,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  Star,
  Store,
  Sun,
  Trash2,
  TrendingUp,
  Upload,
  Users,
  Video,
  Volume2,
  VolumeX,
  Wallet,
  Waves,
  X,
  XCircle,
} from 'lucide-react';
import type { AppIconName } from '@tour360/shared-contracts';

export type WebIconName =
  | AppIconName
  | 'star'
  | 'moreVertical'
  | 'eye'
  | 'filter'
  | 'rotateCcw'
  | 'plus'
  | 'trash'
  | 'send'
  | 'sparkles'
  | 'headphones'
  | 'map'
  | 'barChart'
  | 'trendingUp'
  | 'award'
  | 'arrowRight'
  | 'chevronDown'
  | 'chevronLeft'
  | 'sliders'
  | 'layers'
  | 'anchor'
  | 'mountain'
  | 'waves'
  | 'navigation'
  | 'volume2'
  | 'volumeX'
  | 'maximize2'
  | 'minimize2'
  | 'layoutGrid'
  | 'list'
  | 'x';

const ICON_COMPONENTS: Record<WebIconName, React.ComponentType<{ size?: number; className?: string }>> = {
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
  star: Star,
  moreVertical: MoreVertical,
  eye: Eye,
  filter: Filter,
  rotateCcw: RotateCcw,
  plus: Plus,
  trash: Trash2,
  send: Send,
  sparkles: Sparkles,
  headphones: Headphones,
  map: MapIcon,
  barChart: BarChart3,
  trendingUp: TrendingUp,
  award: Award,
  arrowRight: ArrowRight,
  chevronDown: ChevronDown,
  chevronLeft: ChevronLeft,
  sliders: SlidersHorizontal,
  layers: Layers,
  anchor: Anchor,
  mountain: Mountain,
  waves: Waves,
  navigation: Navigation,
  volume2: Volume2,
  volumeX: VolumeX,
  maximize2: Maximize2,
  minimize2: Minimize2,
  layoutGrid: LayoutGrid,
  list: List,
  x: X,
};

interface AppIconProps {
  name: WebIconName;
  size?: number;
  className?: string;
}

export function AppIcon({ name, size = 18, className }: AppIconProps) {
  const Icon = ICON_COMPONENTS[name];
  return <Icon size={size} className={className} aria-hidden="true" />;
}
