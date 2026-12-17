import type { HeroBanner } from '../types/api';

export interface HeroPanoramaPreset {
  id: string;
  label: string;
  eyebrow: string;
  headline: string;
  subtitle: string;
  imageUrl: string;
  altText: string;
  defaultYaw: number;
  defaultPitch: number;
  primaryCta: { label: string; href: string };
  secondaryCta: { label: string; href: string };
  hotspots: HeroBanner['hotspots'];
}

export const HERO_PANORAMA_PRESETS: HeroPanoramaPreset[] = [
  {
    id: 'hero-taj-mahal',
    label: 'Taj Mahal',
    eyebrow: 'Agra · India',
    headline: 'DAWN OVER TAJ',
    subtitle: 'Step inside the sunrise marble courtyard in live interactive 360°',
    imageUrl: '/images/panoramas/taj-mahal-pano-360.jpg',
    altText: '360-degree sunrise panorama of the Taj Mahal marble mausoleum and reflecting pool',
    defaultYaw: 0,
    defaultPitch: 4,
    primaryCta: { label: 'Explore Taj Mahal', href: '/destinations/taj-mahal-agra' },
    secondaryCta: { label: 'Book Live 360°', href: '/bookings/new' },
    hotspots: [
      {
        id: 'hs-taj-pool',
        yawDeg: 18,
        pitchDeg: -10,
        tag: 'Charbagh Courtyard',
        title: 'Marble Reflecting Pool',
        description: 'Live 360° morning tour along the central symmetry axis.',
        cta: { label: 'Open Destination', href: '/destinations/taj-mahal-agra' },
      },
      {
        id: 'hs-taj-inlay',
        yawDeg: -52,
        pitchDeg: 6,
        tag: 'Local Craft',
        title: 'Pietra Dura Marble Craft',
        description: 'Hand-carved floral stone keepsakes sourced from Agra artisans.',
        cta: { label: 'Shop Keepsakes', href: '/marketplace' },
      },
    ],
  },
  {
    id: 'hero-nalanda-khandar',
    label: 'Nalanda',
    eyebrow: 'Nalanda Khandar · Bihar',
    headline: 'ANCIENT NALANDA',
    subtitle: 'Explore crimson brick courtyards and Sariputta Stupa of Bihar’s UNESCO Mahavihara',
    imageUrl: '/images/panoramas/nalanda-khandar-pano-360.jpg',
    altText: '360-degree panorama inside Nalanda Khandar ancient red-brick monastic ruins in Bihar',
    defaultYaw: 12,
    defaultPitch: 5,
    primaryCta: { label: 'Explore Nalanda', href: '/destinations/nalanda-khandar-bihar' },
    secondaryCta: { label: 'Book Scholar Tour', href: '/bookings/new' },
    hotspots: [
      {
        id: 'hs-nal-stupa',
        yawDeg: 24,
        pitchDeg: 8,
        tag: 'Gupta Era Brick',
        title: 'Sariputta Stupa & Monastery 1',
        description: 'Guided scholar walkthrough of Nalanda’s terraced stupa and lecture cells.',
        cta: { label: 'View Nalanda', href: '/destinations/nalanda-khandar-bihar' },
      },
      {
        id: 'hs-nal-craft',
        yawDeg: -48,
        pitchDeg: -6,
        tag: 'Bihar Artisan Guild',
        title: 'Terracotta Votive Stupas',
        description: 'Kiln-fired terracotta and Bhagalpur Tussar keepsakes linked to Nalanda.',
        cta: { label: 'Browse Crafts', href: '/marketplace' },
      },
    ],
  },
  {
    id: 'hero-jaipur-amber',
    label: 'Jaipur',
    eyebrow: 'Amber & Hawa Mahal · Jaipur',
    headline: 'ROYAL JAIPUR',
    subtitle: 'Panorama above sandstone ramparts, jharokha lattices, and Aravalli foothills',
    imageUrl: '/images/panoramas/jaipur-amber-pano-360.jpg',
    altText: '360-degree sunset panorama over Jaipur Amber Fort and royal Rajput sandstone courtyard',
    defaultYaw: -15,
    defaultPitch: 4,
    primaryCta: { label: 'Explore Jaipur', href: '/destinations/hawa-mahal-jaipur' },
    secondaryCta: { label: 'Book Heritage Pass', href: '/bookings/new' },
    hotspots: [
      {
        id: 'hs-jai-rampart',
        yawDeg: 10,
        pitchDeg: 4,
        tag: 'Rajput Architecture',
        title: 'Sheesh Mahal Terrace',
        description: 'Golden sunset vantage overlooking Maota Lake.',
        cta: { label: 'See Jaipur', href: '/destinations/hawa-mahal-jaipur' },
      },
    ],
  },
  {
    id: 'hero-colosseum-rome',
    label: 'Colosseum',
    eyebrow: 'Rome · Italy',
    headline: 'ROME ARENA',
    subtitle: 'Stand on the ancient travertine amphitheatre floor in panoramic golden hour light',
    imageUrl: '/images/panoramas/colosseum-rome-pano-360.jpg',
    altText: '360-degree panorama from inside the Colosseum arena in Rome surrounded by stone arcades',
    defaultYaw: 20,
    defaultPitch: 6,
    primaryCta: { label: 'Explore Rome', href: '/destinations/colosseum-rome' },
    secondaryCta: { label: 'Book Arena Tour', href: '/bookings/new' },
    hotspots: [
      {
        id: 'hs-rom-hypo',
        yawDeg: -12,
        pitchDeg: -12,
        tag: 'Roman Antiquity',
        title: 'Arena Floor & Hypogeum',
        description: 'Interactive historical walkthrough with verified Roman guides.',
        cta: { label: 'Open Rome', href: '/destinations/colosseum-rome' },
      },
    ],
  },
  {
    id: 'hero-kyoto-bamboo',
    label: 'Kyoto',
    eyebrow: 'Arashiyama · Kyoto',
    headline: 'KYOTO GROVE',
    subtitle: 'Drift through mist-draped bamboo groves and mossy stone lanterns in serene 360°',
    imageUrl: '/images/panoramas/kyoto-bamboo-pano-360.jpg',
    altText: '360-degree morning mist panorama along the Arashiyama Bamboo Grove flagstone path in Kyoto',
    defaultYaw: 0,
    defaultPitch: 8,
    primaryCta: { label: 'Explore Kyoto', href: '/destinations' },
    secondaryCta: { label: 'Discover Crafts', href: '/marketplace' },
    hotspots: [
      {
        id: 'hs-kyo-path',
        yawDeg: 5,
        pitchDeg: 2,
        tag: 'Serene Sanctuary',
        title: 'Arashiyama Flagstone Walk',
        description: 'Quiet morning ambiance surrounded by soaring bamboo canopies.',
        cta: { label: 'Browse Destinations', href: '/destinations' },
      },
    ],
  },
];

export const DEFAULT_HERO_BANNERS: HeroBanner[] = HERO_PANORAMA_PRESETS.map((preset, index) => ({
  id: preset.id,
  name: preset.label,
  eyebrow: preset.eyebrow,
  title: preset.headline,
  subtitle: preset.subtitle,
  desktopImageUrl: preset.imageUrl,
  altText: preset.altText,
  primaryCta: preset.primaryCta,
  secondaryCta: preset.secondaryCta,
  featureKey: 'live360',
  enabled: true,
  sortOrder: index,
  defaultYaw: preset.defaultYaw,
  defaultPitch: preset.defaultPitch,
  hotspots: preset.hotspots,
}));
