import type { CurrencyCode } from '@tour360/shared-contracts';
import type { WebIconName } from '@/components/ui/AppIcon';

export type CollectionMoodKey = 'all' | 'dawn_360' | 'historical' | 'crafts' | 'vr_family';

export interface CollectionTourItem {
  id: string;
  slug: string;
  title: string;
  experienceType: string;
  deliveryMode: string;
  bookingModes?: string[];
  durationMinutes: number;
  basePriceMinor: number;
  baseCurrency: CurrencyCode;
  supportedLanguages: string[];
  media?: Array<{ assetType: string; cdnUrl: string }>;
  destination?: {
    id: string;
    slug: string;
    name: string;
    country?: { name: string };
    state?: { name: string };
    media?: Array<{ assetType: string; cdnUrl: string }>;
  };
}

export interface CollectionProductItem {
  id: string;
  sku: string;
  title: string;
  category: string;
  description: string;
  basePriceMinor: number;
  baseCurrency: CurrencyCode;
  totalAvailableQty?: number;
  destination?: { id: string; slug?: string; name: string };
}

export interface CollectionTileSpec {
  key: Exclude<CollectionMoodKey, 'all'>;
  row: 1 | 2;
  moodLabel: string;
  title: string;
  subtitle: string;
  atmosphereNote: string;
  image: string;
  icon: WebIconName;
  directoryHref: string;
  directoryLabel: string;
  defaultBookingMode?: 'private' | 'family' | 'public';
}

export const COLLECTION_TILES: CollectionTileSpec[] = [
  {
    key: 'vr_family',
    row: 1,
    moodLabel: 'WebXR VR',
    title: 'Private & Family WebXR Sessions',
    subtitle: 'Pair Meta Quest or mobile VR via 5-min handoff codes.',
    atmosphereNote: 'Shared private and family rooms with spatial voice Q&A and instant headset pairing.',
    image: '/images/bento-vr-guide.jpg',
    icon: 'vrHeadset',
    directoryHref: '/destinations?format=vr_webxr',
    directoryLabel: 'All WebXR Places',
    defaultBookingMode: 'family',
  },
  {
    key: 'historical',
    row: 2,
    moodLabel: 'Historical',
    title: 'Historical Era Archives',
    subtitle: 'Layered era timelines & curator commentary.',
    atmosphereNote: 'Interactive monument reconstructions with timeline chapters and architectural curator notes.',
    image: '/images/dest-kyoto.jpg',
    icon: 'compass',
    directoryHref: '/destinations?format=historical_interactive',
    directoryLabel: 'All Historical',
  },
  {
    key: 'crafts',
    row: 2,
    moodLabel: 'Craft Guilds',
    title: 'Local Artisan Craft Guilds',
    subtitle: 'Handmade keepsakes linked to each destination.',
    atmosphereNote: 'Marble inlay, block-printed silk, and Roman mosaic artifacts fulfilled tracked from origin branches.',
    image: '/images/craft-marble.jpg',
    icon: 'store',
    directoryHref: '/marketplace',
    directoryLabel: 'Open Marketplace',
  },
];

export function matchCollectionTours(
  key: Exclude<CollectionMoodKey, 'all'>,
  tours: CollectionTourItem[],
): CollectionTourItem[] {
  if (key === 'dawn_360') {
    return tours.filter((t) => t.experienceType === 'three_sixty' || t.experienceType === '360' || t.deliveryMode === 'live');
  }
  if (key === 'historical') return tours.filter((t) => t.experienceType === 'historical_interactive');
  if (key === 'vr_family') {
    return tours.filter((t) => t.experienceType === 'vr_webxr' || (t.bookingModes ?? []).includes('family'));
  }
  return [];
}
