import { SeededBranches } from './branches.seed';
import { SeededDestinations } from './destinations.seed';
import type { LinkedCatalogItem } from './products.seed';

export function buildRomeExtraCatalog(
  dests: SeededDestinations,
  branches: SeededBranches,
): LinkedCatalogItem[] {
  const romeDest = dests.romeDest.id;
  const rome = branches.romeBranch.id;

  return [
    {
      sku: 'ROM-TRAV-004', destId: romeDest, branchId: rome, title: 'Carved Roman Travertine Miniature Column',
      category: 'artifact', description: 'Quarried Tiburtine limestone shaped after Corinthian Flavian capitals.',
      price: 4800, currency: 'EUR', weight: 690, qty: 14, countries: ['IT', 'FR', 'DE', 'US'],
      variants: [{ id: 'default', label: 'Desktop Plinth 16 cm' }],
    },
    {
      sku: 'ROM-SKETCH-005', destId: romeDest, branchId: rome, title: 'Colosseum Arena Arch Etching Reprint',
      category: 'art', description: 'Copperplate architectural study pressed on heavy cotton Amalfi paper.',
      price: 3600, currency: 'EUR', weight: 180, qty: 20, countries: ['IT', 'FR', 'GB', 'US'],
      variants: [{ id: 'default', label: 'Folio Edition' }],
    },
    {
      sku: 'ROM-LEATH-006', destId: romeDest, branchId: rome, title: 'Tuscan Vegetable-Tanned Travel Journal',
      category: 'handicraft', description: 'Hand-stitched full-grain leather diary embossed with SPQR guild seal.',
      price: 4200, currency: 'EUR', weight: 340, qty: 25, countries: ['IT', 'DE', 'US', 'GB'],
      variants: [{ id: 'v-a5', label: 'A5 Unlined Ivory', priceMinor: 4200 }, { id: 'v-a4', label: 'A4 Sketchbook', priceMinor: 5600 }],
    },
    {
      sku: 'ROM-COIN-007', destId: romeDest, branchId: rome, title: 'Bronze Sestertius Replica Exhibition Set',
      category: 'artifact', description: 'Museum-authorized cast medallions in velvet display case.',
      price: 6800, currency: 'EUR', weight: 310, qty: 9, countries: ['IT', 'FR', 'US'],
      variants: [{ id: 'default', label: '3-Coin Presentation Case' }],
    },
    {
      sku: 'ROM-SCARF-008', destId: romeDest, branchId: rome, title: 'Roman Forum Terra Cotta Silk Twill Square',
      category: 'textile', description: 'Printed Como silk scarf showcasing imperial forum colonnade geometry.',
      price: 7400, currency: 'EUR', weight: 110, qty: 0, countries: ['IT', 'FR', 'GB'],
      variants: [{ id: 'default', label: 'Seasonal Archive (Out of Stock)' }],
    },
  ];
}

export type SeededExtraRomeProducts = typeof buildRomeExtraCatalog;
