import { SeededBranches } from './branches.seed';
import { SeededDestinations } from './destinations.seed';
import type { LinkedCatalogItem } from './products.seed';

export function buildIndiaExtraCatalog(
  dests: SeededDestinations,
  branches: SeededBranches,
): LinkedCatalogItem[] {
  const tajDest = dests.tajDest.id;
  const agra = branches.agraBranch.id;
  const jaipurDest = dests.jaipurDest.id;
  const jaipur = branches.jaipurFranchiseBranch.id;

  return [
    {
      sku: 'AGR-LAMP-002', destId: tajDest, branchId: agra, title: 'Makrana Marble Lattice Tea-Light Lantern',
      category: 'handicraft', description: 'Hand-pierced translucent marble jali lantern diffusing warm golden shadows.',
      price: 4600, currency: 'USD', weight: 520, qty: 19, countries: ['IN', 'US', 'GB', 'AE'],
      variants: [{ id: 'v-small', label: '5-inch Brass Trim', priceMinor: 4600 }, { id: 'v-tall', label: '8-inch Lotus Dome', priceMinor: 6400 }],
    },
    {
      sku: 'AGR-PLATE-003', destId: tajDest, branchId: agra, title: 'Pietra Dura Octagonal Lapis Wall Plate',
      category: 'handicraft', description: 'Inlaid with malachite, carnelian, and Afghan lapis lazuli floral motifs.',
      price: 7800, currency: 'USD', weight: 840, qty: 12, countries: ['IN', 'US', 'FR'],
      variants: [{ id: 'v-8in', label: '8-inch Stand Included', priceMinor: 7800 }, { id: 'v-12in', label: '12-inch Collector Plate', priceMinor: 11200 }],
    },
    {
      sku: 'AGR-CHESS-005', destId: tajDest, branchId: agra, title: 'Royal Mughal Marble & Soapstone Chess Set',
      category: 'artifact', description: 'Hand-turned chessmen paired with a beveled Makrana board framed in slate.',
      price: 9400, currency: 'USD', weight: 1650, qty: 9, countries: ['IN', 'US', 'GB', 'DE'],
      variants: [{ id: 'default', label: '12-inch Folding Case' }],
    },
    {
      sku: 'AGR-CALLIG-006', destId: tajDest, branchId: agra, title: 'Agra Gold-Leaf Architectural Print Folio',
      category: 'art', description: 'Archival cotton-rag elevation drawing finished with traditional gold leaf.',
      price: 2900, currency: 'USD', weight: 210, qty: 28, countries: ['IN', 'US', 'GB', 'SG'],
      variants: [{ id: 'default', label: 'Signed A4 Folio' }],
    },
    {
      sku: 'AGR-COASTER-007', destId: tajDest, branchId: agra, title: 'Charbagh Floral Stone Inlay Coaster Quartet',
      category: 'handicraft', description: 'Set of four velvety cork-backed marble coasters carved by Agra masters.',
      price: 2400, currency: 'USD', weight: 410, qty: 34, countries: ['IN', 'US', 'CA'],
      variants: [{ id: 'default', label: 'Set of 4' }],
    },
    {
      sku: 'AGR-ATTAR-008', destId: tajDest, branchId: agra, title: 'Damask Rose & Sandalwood Crystal Attar Vial',
      category: 'wellness', description: 'Traditional steam-distilled floral botanical essence in cut glass.',
      price: 3400, currency: 'USD', weight: 140, qty: 22, countries: ['IN', 'AE', 'GB'],
      variants: [{ id: 'v-6ml', label: '6 ml Flacon', priceMinor: 3400 }, { id: 'v-12ml', label: '12 ml Gift Box', priceMinor: 5200 }],
    },
    {
      sku: 'AGR-SHAWL-009', destId: tajDest, branchId: agra, title: 'Zardozi Embroidered Velvet Ceremonial Runner',
      category: 'textile', description: 'Metallic thread embroidery inspired by Yamuna pavilion drapery.',
      price: 6200, currency: 'USD', weight: 390, qty: 14, countries: ['IN', 'US', 'GB'],
      variants: [{ id: 'default', label: 'Standard Table Runner' }],
    },
    {
      sku: 'AGR-ELEPHANT-010', destId: tajDest, branchId: agra, title: 'Hand-Carved Alabaster Miniature Elephant Pair',
      category: 'artifact', description: 'Twin ceremonial elephants sculpted from smooth Agra stone.',
      price: 4100, currency: 'USD', weight: 480, qty: 16, countries: ['IN', 'US', 'AU'],
      variants: [{ id: 'default', label: 'Matched Pair' }],
    },
    {
      sku: 'AGR-VR-KIT-011', destId: tajDest, branchId: agra, title: 'Agra Guild Linen VR Panorama Viewer',
      category: 'optics', description: 'Lightweight optical headset wrapped in Agra handloom cotton for 360° walks.',
      price: 2700, currency: 'USD', weight: 260, qty: 42, countries: ['IN', 'US', 'GB', 'DE'],
      variants: [{ id: 'default', label: 'Universal Smartphone Fit' }],
    },
    {
      sku: 'JAI-POTTERY-003', destId: jaipurDest, branchId: jaipur, title: 'Jaipur Cobalt Blue Glazed Vase',
      category: 'handicraft', description: 'Quartz-clay ceramic painted with mineral cobalt motifs fired at low kiln heat.',
      price: 320000, currency: 'INR', weight: 780, qty: 15, countries: ['IN', 'AE', 'SG', 'GB'],
      variants: [{ id: 'v-6in', label: '6-inch Floral Vase', priceMinor: 320000 }, { id: 'v-9in', label: '9-inch Royal Urn', priceMinor: 460000 }],
    },
    {
      sku: 'JAI-QUILT-004', destId: jaipurDest, branchId: jaipur, title: 'Hand-Block Printed Jaipur Razai Throw',
      category: 'textile', description: 'Featherlight cotton-voile throw stitched with cardinal geometric motifs.',
      price: 449000, currency: 'INR', weight: 950, qty: 11, countries: ['IN', 'US', 'GB'],
      variants: [{ id: 'default', label: 'Single Throw (60x90 in)' }],
    },
    {
      sku: 'JAI-BANGLE-005', destId: jaipurDest, branchId: jaipur, title: 'Johari Bazaar Lacquered Gemstone Box Set',
      category: 'artifact', description: 'Traditional lac craft trinket set decorated with mirror glass tiles.',
      price: 165000, currency: 'INR', weight: 220, qty: 26, countries: ['IN', 'AE', 'US'],
      variants: [{ id: 'default', label: '3-Piece Nesting Set' }],
    },
    {
      sku: 'JAI-PAINT-006', destId: jaipurDest, branchId: jaipur, title: 'Amber Sheesh Mahal Fresco Print on Handmade Paper',
      category: 'art', description: 'Botanical mineral gouache print replicating the royal mirror courtyard arches.',
      price: 215000, currency: 'INR', weight: 190, qty: 18, countries: ['IN', 'GB', 'DE'],
      variants: [{ id: 'default', label: 'Unframed Archival Print' }],
    },
    {
      sku: 'JAI-TEA-007', destId: jaipurDest, branchId: jaipur, title: 'Rajasthan Saffron & Cardamom Kahwa Tin',
      category: 'wellness', description: 'Small-batch royal spice infusion harvested across western estates.',
      price: 129000, currency: 'INR', weight: 250, qty: 31, countries: ['IN', 'AE', 'SG'],
      variants: [{ id: 'default', label: '100g Brass Canister' }],
    },
  ];
}

export type SeededExtraIndiaProducts = typeof buildIndiaExtraCatalog;
