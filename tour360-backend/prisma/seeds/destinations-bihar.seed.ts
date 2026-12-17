import { SeededGeo } from './geo.seed';

export function buildBiharDestinations(geo: SeededGeo) {
  return [
    {
      slug: 'nalanda-khandar-bihar',
      name: 'Nalanda Khandar — Ancient Mahavihara Ruins',
      cityId: geo.nalanda.id,
      latitude: 25.1357,
      longitude: 85.4436,
      categories: ['buddhist_circuit', 'heritage', '360', 'vr_webxr', 'historical_interactive'],
      summary:
        'Explore the red-brick monastic ruins (khandar) of ancient Nalanda Mahavihara, including the Great Stupa of Sariputta, lecture courts, and scholar cells across Bihar.',
      historyTimeline: [
        { year: '427 CE', event: 'Established under Gupta patronage as a residential monastic university.' },
        { year: '630 CE', event: 'Documented in detail by the Chinese pilgrim-scholar Xuanzang during peak flourishing.' },
        { year: '8th–11th c.', event: 'Expanded with grand Pala-era brick stupas, bronze casting ateliers, and library halls.' },
        { year: '2016', event: 'Inscribed as a UNESCO World Heritage Site (Archaeological Site of Nalanda Mahavihara).' },
      ],
      attractions: [
        'Great Stupa of Sariputta (Temple Site 3)',
        'Vihara Monastery Rows 1–11',
        'Ancient Brick Quadrangles & Wells',
        'Nalanda Archaeological Museum',
        'Xuanzang Memorial Hall',
      ],
      isTrending: true,
    },
    {
      slug: 'nalanda-mahavihara-bihar',
      name: 'Nalanda Mahavihara Buddhist University',
      cityId: geo.nalanda.id,
      latitude: 25.1357,
      longitude: 85.4436,
      categories: ['buddhist_circuit', 'heritage', 'historical_interactive', 'vr_webxr'],
      summary: 'Ancient Nalanda Mahavihara ruins and the living Buddhist learning tradition of Bihar.',
      historyTimeline: [
        { year: '5th century', event: 'Nalanda developed into one of the ancient world’s great Buddhist centres of learning.' },
        { year: '2016', event: 'The archaeological site was inscribed as a UNESCO World Heritage Site.' },
      ],
      attractions: ['Nalanda Mahavihara ruins', 'Archaeological Museum', 'Xuanzang Memorial'],
      isTrending: true,
    },
    {
      slug: 'vishwa-shanti-stupa-rajgir',
      name: 'Vishwa Shanti Stupa, Rajgir',
      cityId: geo.rajgir.id,
      latitude: 25.0167,
      longitude: 85.4167,
      categories: ['buddhist_circuit', 'heritage', '360', 'vr_webxr'],
      summary: 'A hilltop peace pagoda overlooking Rajgir and the historic Buddhist landscape of Magadha.',
      historyTimeline: [
        { year: 'Buddha era', event: 'Rajgir was an important setting in the life and teachings of Gautama Buddha.' },
        { year: 'Modern era', event: 'Vishwa Shanti Stupa became a major symbol of peace and Buddhist pilgrimage.' },
      ],
      attractions: ['Vishwa Shanti Stupa', 'Griddhakuta Hill', 'Rajgir Ropeway', 'Venuvana'],
      isTrending: true,
    },
    {
      slug: 'rajgir-buddhist-heritage-circuit',
      name: 'Rajgir Buddhist Heritage Circuit',
      cityId: geo.rajgir.id,
      latitude: 25.0281,
      longitude: 85.4204,
      categories: ['buddhist_circuit', 'heritage', 'historical_interactive'],
      summary: 'A connected journey through Rajgir’s Buddhist sites, ancient paths, caves, and meditation landscapes.',
      historyTimeline: [],
      attractions: ['Saptaparni Cave', 'Venuvana', 'Jivaka Mango Garden', 'Cyclopean Wall'],
      isTrending: false,
    },
  ];
}
