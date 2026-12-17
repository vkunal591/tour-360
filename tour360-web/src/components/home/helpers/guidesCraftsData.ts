import type { CurrencyCode } from '@tour360/shared-contracts';

export interface GuideCraftProduct {
  id: string;
  sku: string;
  title: string;
  category: string;
  description: string;
  basePriceMinor: number;
  baseCurrency: CurrencyCode;
  weightGrams: number;
  totalAvailableQty?: number;
  variantsJson?: unknown[];
  destination?: { id: string; name: string };
}

export interface HubGuideInfo {
  id: string;
  cityLabel: string;
  guideName: string;
  languages: string;
  fieldNote: string;
  destinationHref: string;
}

export const HUB_GUIDES: HubGuideInfo[] = [
  {
    id: 'agra',
    cityLabel: 'Agra',
    guideName: 'Rohan Sharma',
    languages: 'EN / HI / FR',
    fieldNote: '“Ask me during the live Taj Mahal courtyard walk to pan toward the Taj Ganj inlay workshops—each floral motif uses real malachite and lapis.”',
    destinationHref: '/destinations/taj-mahal-agra',
  },
  {
    id: 'kyoto',
    cityLabel: 'Kyoto',
    guideName: 'Kenji Takahashi',
    languages: 'EN / JA',
    fieldNote: '“Our morning Arashiyama 360° route passes three family-run kilns where every stoneware piece is signed and dated for contemporary export.”',
    destinationHref: '/destinations/kyoto-arashiyama',
  },
  {
    id: 'jaipur',
    cityLabel: 'Jaipur',
    guideName: 'Meera Rathore',
    languages: 'EN / HI / ES',
    fieldNote: '“During golden hour at Hawa Mahal we zoom into the jharokha latticework—the exact geometric motifs our Jaipur weavers stamp onto silk.”',
    destinationHref: '/destinations/hawa-mahal-jaipur',
  },
  {
    id: 'rome',
    cityLabel: 'Rome',
    guideName: 'Marco Bellini',
    languages: 'EN / IT',
    fieldNote: '“Inside the Colosseum arena walk, we trace the travertine quarry marks—matched by our Roman stone artisans in these relief coasters.”',
    destinationHref: '/destinations/colosseum-rome',
  },
];

export const DEMO_GUIDE_CRAFTS: GuideCraftProduct[] = [
  {
    id: 'demo-craft-agra-marble',
    sku: 'T360-AGRA-MRB-01',
    title: 'Pietra Dura Makrana Marble Inlay Box',
    category: 'Marble & Stone',
    description: 'Hand-carved Makrana marble keepsake box inlaid with natural malachite, jasper, and lapis lazuli in the Taj Ganj artisan quarter.',
    basePriceMinor: 8400,
    baseCurrency: 'USD',
    weightGrams: 620,
    totalAvailableQty: 18,
    variantsJson: [{ id: 'agra-mrb-4in', name: '4-Inch Classic' }],
    destination: { id: 'agra', name: 'Taj Mahal · Agra' },
  },
  {
    id: 'demo-craft-kyoto-tea',
    sku: 'T360-KYOTO-CER-02',
    title: 'Arashiyama Bamboo & Raku Tea Set',
    category: 'Ceramics',
    description: 'Small-batch Kyoto stoneware matcha bowl paired with a hand-split bamboo whisk and cedar tray signed by local kiln artisans.',
    basePriceMinor: 6800,
    baseCurrency: 'USD',
    weightGrams: 540,
    totalAvailableQty: 14,
    variantsJson: [{ id: 'kyoto-cer-std', name: 'Moss Glaze Edition' }],
    destination: { id: 'kyoto', name: 'Arashiyama · Kyoto' },
  },
  {
    id: 'demo-craft-jaipur-textile',
    sku: 'T360-JAIPUR-TXT-03',
    title: 'Sanganeri Hand-Block Printed Silk Stole',
    category: 'Textiles',
    description: 'Natural indigo and madder-root botanical motifs hand-stamped onto mulberry silk by third-generation Jaipur block printers.',
    basePriceMinor: 5200,
    baseCurrency: 'USD',
    weightGrams: 210,
    totalAvailableQty: 25,
    variantsJson: [{ id: 'jaipur-txt-ind', name: 'Indigo Jharokha' }],
    destination: { id: 'jaipur', name: 'Hawa Mahal · Jaipur' },
  },
  {
    id: 'demo-craft-rome-travertine',
    sku: 'T360-ROME-STN-04',
    title: 'Roman Travertine Relief Coaster Set',
    category: 'Heritage Keepsakes',
    description: 'Architectural travertine stone coasters etched with Colosseum arch geometry and sealed with natural beeswax.',
    basePriceMinor: 4600,
    baseCurrency: 'USD',
    weightGrams: 780,
    totalAvailableQty: 20,
    variantsJson: [{ id: 'rome-stn-set4', name: 'Set of 4' }],
    destination: { id: 'rome', name: 'Colosseum · Rome' },
  },
];

export function getDefaultVariantId(product: GuideCraftProduct): string {
  const first = product.variantsJson?.[0];
  if (first && typeof first === 'object' && 'id' in first && typeof first.id === 'string') return first.id;
  return product.sku || 'default';
}

export function matchGuideForProduct(prod: GuideCraftProduct): HubGuideInfo | undefined {
  const haystack = `${prod.destination?.id ?? ''} ${prod.destination?.name ?? ''} ${prod.sku} ${prod.title}`.toLowerCase();
  return HUB_GUIDES.find((g) => haystack.includes(g.id) || haystack.includes(g.cityLabel.toLowerCase()));
}
