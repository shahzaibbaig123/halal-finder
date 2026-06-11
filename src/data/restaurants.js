/**
 * Seed restaurant data.
 *
 * This is a hand-curated, realistic sample so the MVP is useful offline and on
 * a static host. The shape mirrors what we can later derive from OpenStreetMap
 * via the Overpass API (see `src/utils/overpass.js`), so swapping the source
 * requires no changes to the UI.
 *
 * Certification model — the most important field for this audience:
 *   type:      'certified'      → certified by a recognised halal authority
 *              'self-certified' → owner declares the kitchen halal
 *              'halal-options'  → some halal dishes; kitchen is not fully halal
 *   authority: name of the certifying body (only meaningful for 'certified')
 *   source:    where this status came from (so users can judge trust)
 *   verified:  ISO date the status was last checked
 */

/** @typedef {'certified'|'self-certified'|'halal-options'} CertificationType */

export const CERTIFICATION_TYPES = [
  'certified',
  'self-certified',
  'halal-options',
]

export const PRICE_RANGES = [1, 2, 3] // 1 = €, 2 = €€, 3 = €€€

// Opening hours use a simple per-weekday array of {open, close} in 24h local
// time. `null` means closed that day. Index 0 = Monday … 6 = Sunday.
const everyday = (open, close) =>
  Array.from({ length: 7 }, () => ({ open, close }))

export const RESTAURANTS = [
  // ─── Berlin, Germany ──────────────────────────────────────────────────
  {
    id: 'de-berlin-mustafas',
    name: "Mustafa's Gemüse Kebap",
    address: 'Mehringdamm 32, 10961 Berlin',
    city: 'Berlin',
    country: 'DE',
    lat: 52.4936,
    lng: 13.3877,
    cuisine: ['Turkish', 'Kebab', 'Street Food'],
    certification: {
      type: 'self-certified',
      authority: null,
      source: 'Owner statement',
      verified: '2026-02-10',
    },
    price: 1,
    rating: 4.6,
    hours: everyday('10:00', '02:00'),
    phone: '+49 30 12345678',
    website: 'https://example.com/mustafas',
    description:
      'Legendary vegetable kebab stand near Mehringdamm. Famously long queues and grilled-veg-topped döner.',
  },
  {
    id: 'de-berlin-cay',
    name: 'Çay Time Anatolia',
    address: 'Sonnenallee 44, 12045 Berlin',
    city: 'Berlin',
    country: 'DE',
    lat: 52.481,
    lng: 13.4365,
    cuisine: ['Turkish', 'Grill'],
    certification: {
      type: 'certified',
      authority: 'Halal Control e.V. (Germany)',
      source: 'Certificate displayed in venue',
      verified: '2026-01-22',
    },
    price: 2,
    rating: 4.4,
    hours: everyday('11:00', '23:00'),
    phone: '+49 30 23456789',
    website: 'https://example.com/caytime',
    description:
      'Family Anatolian grill house on Sonnenallee with a fully certified halal kitchen and a large mezze selection.',
  },
  {
    id: 'de-berlin-lahore',
    name: 'Lahore Spice',
    address: 'Karl-Marx-Straße 88, 12043 Berlin',
    city: 'Berlin',
    country: 'DE',
    lat: 52.4781,
    lng: 13.4399,
    cuisine: ['Pakistani', 'Indian', 'Curry'],
    certification: {
      type: 'certified',
      authority: 'European Halal Certification (EHC)',
      source: 'Authority directory',
      verified: '2025-12-05',
    },
    price: 2,
    rating: 4.3,
    hours: everyday('12:00', '23:30'),
    phone: '+49 30 34567890',
    website: 'https://example.com/lahorespice',
    description:
      'Neukölln favourite for biryani, karahi and fresh naan from the clay oven.',
  },

  // ─── Munich, Germany ─────────────────────────────────────────────────
  {
    id: 'de-munich-beirut',
    name: 'Beirut Garten',
    address: 'Schwanthalerstraße 25, 80336 München',
    city: 'Munich',
    country: 'DE',
    lat: 48.1366,
    lng: 11.5556,
    cuisine: ['Lebanese', 'Mediterranean'],
    certification: {
      type: 'certified',
      authority: 'Halal Control e.V. (Germany)',
      source: 'Certificate displayed in venue',
      verified: '2026-03-01',
    },
    price: 2,
    rating: 4.5,
    hours: everyday('11:30', '23:00'),
    phone: '+49 89 11223344',
    website: 'https://example.com/beirutgarten',
    description:
      'Lebanese mezze, shawarma and charcoal grills a short walk from the Hauptbahnhof.',
  },
  {
    id: 'de-munich-saray',
    name: 'Saray Döner & Pide',
    address: 'Landwehrstraße 12, 80336 München',
    city: 'Munich',
    country: 'DE',
    lat: 48.1351,
    lng: 11.5601,
    cuisine: ['Turkish', 'Kebab'],
    certification: {
      type: 'self-certified',
      authority: null,
      source: 'Owner statement',
      verified: '2026-02-18',
    },
    price: 1,
    rating: 4.2,
    hours: everyday('09:00', '00:00'),
    phone: '+49 89 22334455',
    website: null,
    description: 'Quick, reliable döner and freshly baked pide near the station.',
  },

  // ─── Amsterdam, Netherlands ──────────────────────────────────────────
  {
    id: 'nl-amsterdam-bazar',
    name: 'Bazar Amsterdam',
    address: 'Albert Cuypstraat 182, 1073 BL Amsterdam',
    city: 'Amsterdam',
    country: 'NL',
    lat: 52.355,
    lng: 4.8936,
    cuisine: ['Middle Eastern', 'North African', 'Mediterranean'],
    certification: {
      type: 'halal-options',
      authority: null,
      source: 'Menu / staff confirmation',
      verified: '2026-01-30',
    },
    price: 2,
    rating: 4.3,
    hours: everyday('11:00', '00:00'),
    phone: '+31 20 6750201',
    website: 'https://example.com/bazar',
    description:
      'Bustling restaurant in a former church on the Albert Cuyp market with several halal dishes on the menu.',
  },
  {
    id: 'nl-amsterdam-sultan',
    name: 'Sultan Grill House',
    address: 'Javastraat 14, 1094 HA Amsterdam',
    city: 'Amsterdam',
    country: 'NL',
    lat: 52.3635,
    lng: 4.9357,
    cuisine: ['Turkish', 'Grill'],
    certification: {
      type: 'certified',
      authority: 'Halal Correct Certification (Netherlands)',
      source: 'Authority directory',
      verified: '2026-02-02',
    },
    price: 2,
    rating: 4.5,
    hours: everyday('12:00', '23:00'),
    phone: '+31 20 4634567',
    website: 'https://example.com/sultangrill',
    description:
      'Certified Turkish grill in the lively Javastraat, known for its mixed grill platters.',
  },

  // ─── Rotterdam, Netherlands ──────────────────────────────────────────
  {
    id: 'nl-rotterdam-marhaba',
    name: 'Marhaba Moroccan Kitchen',
    address: 'Nieuwe Binnenweg 120, 3015 BE Rotterdam',
    city: 'Rotterdam',
    country: 'NL',
    lat: 51.9165,
    lng: 4.4642,
    cuisine: ['Moroccan', 'North African'],
    certification: {
      type: 'certified',
      authority: 'Halal Correct Certification (Netherlands)',
      source: 'Certificate displayed in venue',
      verified: '2025-11-19',
    },
    price: 2,
    rating: 4.6,
    hours: everyday('16:00', '23:00'),
    phone: '+31 10 4361234',
    website: 'https://example.com/marhaba',
    description: 'Tagines, couscous and pastilla cooked the traditional way.',
  },
  {
    id: 'nl-rotterdam-istanbul',
    name: 'Istanbul Lokantası',
    address: 'West-Kruiskade 56, 3014 AS Rotterdam',
    city: 'Rotterdam',
    country: 'NL',
    lat: 51.9229,
    lng: 4.4683,
    cuisine: ['Turkish', 'Home Cooking'],
    certification: {
      type: 'self-certified',
      authority: null,
      source: 'Owner statement',
      verified: '2026-02-25',
    },
    price: 1,
    rating: 4.4,
    hours: everyday('08:00', '22:00'),
    phone: '+31 10 4123456',
    website: null,
    description:
      'Daily-changing Turkish home cooking served canteen-style on the West-Kruiskade.',
  },

  // ─── Brussels, Belgium ───────────────────────────────────────────────
  {
    id: 'be-brussels-caprice',
    name: 'Le Caprice des Délices',
    address: "Chaussée de Gand 158, 1080 Bruxelles",
    city: 'Brussels',
    country: 'BE',
    lat: 50.8567,
    lng: 4.3294,
    cuisine: ['Moroccan', 'Mediterranean'],
    certification: {
      type: 'certified',
      authority: 'AFCAB / HFCE (Belgium)',
      source: 'Authority directory',
      verified: '2026-01-12',
    },
    price: 2,
    rating: 4.5,
    hours: everyday('12:00', '23:00'),
    phone: '+32 2 4112233',
    website: 'https://example.com/caprice',
    description:
      'Refined Moroccan dining in Molenbeek with a certified halal kitchen.',
  },
  {
    id: 'be-brussels-shanti',
    name: 'Shanti Halal Indian',
    address: 'Rue du Marché aux Charbons 68, 1000 Bruxelles',
    city: 'Brussels',
    country: 'BE',
    lat: 50.8466,
    lng: 4.3489,
    cuisine: ['Indian', 'Curry'],
    certification: {
      type: 'self-certified',
      authority: null,
      source: 'Owner statement',
      verified: '2026-02-09',
    },
    price: 2,
    rating: 4.2,
    hours: everyday('12:00', '22:30'),
    phone: '+32 2 5123344',
    website: null,
    description: 'Central Indian spot with a fully halal meat menu.',
  },

  // ─── Antwerp, Belgium ────────────────────────────────────────────────
  {
    id: 'be-antwerp-saffraan',
    name: 'Saffraan Persian Grill',
    address: 'De Coninckplein 12, 2060 Antwerpen',
    city: 'Antwerp',
    country: 'BE',
    lat: 51.2225,
    lng: 4.4286,
    cuisine: ['Persian', 'Grill'],
    certification: {
      type: 'certified',
      authority: 'AFCAB / HFCE (Belgium)',
      source: 'Certificate displayed in venue',
      verified: '2025-12-20',
    },
    price: 2,
    rating: 4.7,
    hours: everyday('12:00', '23:00'),
    phone: '+32 3 2334455',
    website: 'https://example.com/saffraan',
    description:
      'Charcoal-grilled koobideh and saffron rice near Antwerpen-Centraal.',
  },
  {
    id: 'be-antwerp-bombay',
    name: 'Bombay Express',
    address: 'Statiestraat 30, 2018 Antwerpen',
    city: 'Antwerp',
    country: 'BE',
    lat: 51.2174,
    lng: 4.4214,
    cuisine: ['Indian', 'Pakistani', 'Street Food'],
    certification: {
      type: 'halal-options',
      authority: null,
      source: 'Menu / staff confirmation',
      verified: '2026-03-04',
    },
    price: 1,
    rating: 4.1,
    hours: everyday('11:30', '22:00'),
    phone: '+32 3 2445566',
    website: null,
    description: 'Fast, affordable curries and rolls with clearly marked halal options.',
  },

  // ─── Vienna, Austria ─────────────────────────────────────────────────
  {
    id: 'at-vienna-kent',
    name: 'Kent Restaurant',
    address: 'Brunnengasse 67, 1160 Wien',
    city: 'Vienna',
    country: 'AT',
    lat: 48.2107,
    lng: 16.3382,
    cuisine: ['Turkish', 'Grill', 'Mediterranean'],
    certification: {
      type: 'certified',
      authority: 'IGGÖ — Islamic Community in Austria',
      source: 'Authority directory',
      verified: '2026-01-08',
    },
    price: 2,
    rating: 4.5,
    hours: everyday('06:00', '02:00'),
    phone: '+43 1 4051234',
    website: 'https://example.com/kent',
    description:
      'Institution near Brunnenmarkt serving Turkish breakfasts, grills and pide all day.',
  },
  {
    id: 'at-vienna-levante',
    name: 'Levante Bites',
    address: 'Favoritenstraße 110, 1100 Wien',
    city: 'Vienna',
    country: 'AT',
    lat: 48.1762,
    lng: 16.3776,
    cuisine: ['Syrian', 'Middle Eastern'],
    certification: {
      type: 'self-certified',
      authority: null,
      source: 'Owner statement',
      verified: '2026-02-14',
    },
    price: 1,
    rating: 4.4,
    hours: everyday('10:00', '23:00'),
    phone: '+43 1 6027788',
    website: null,
    description: 'Syrian shawarma, falafel and fresh juices in Favoriten.',
  },

  // ─── Zurich, Switzerland ─────────────────────────────────────────────
  {
    id: 'ch-zurich-saltanat',
    name: 'Saltanat Anatolian',
    address: 'Langstrasse 92, 8004 Zürich',
    city: 'Zurich',
    country: 'CH',
    lat: 47.3776,
    lng: 8.5283,
    cuisine: ['Turkish', 'Grill'],
    certification: {
      type: 'certified',
      authority: 'Halal Center Switzerland',
      source: 'Authority directory',
      verified: '2025-12-15',
    },
    price: 3,
    rating: 4.4,
    hours: everyday('11:00', '23:00'),
    phone: '+41 44 2911223',
    website: 'https://example.com/saltanat',
    description:
      'Anatolian grill in the lively Langstrasse quarter with a certified kitchen.',
  },
  {
    id: 'ch-zurich-tibits',
    name: 'Noor Vegetarian & Halal',
    address: 'Seefeldstrasse 2, 8008 Zürich',
    city: 'Zurich',
    country: 'CH',
    lat: 47.3654,
    lng: 8.5494,
    cuisine: ['Vegetarian', 'Middle Eastern'],
    certification: {
      type: 'halal-options',
      authority: null,
      source: 'Menu / staff confirmation',
      verified: '2026-02-28',
    },
    price: 2,
    rating: 4.3,
    hours: everyday('09:00', '22:00'),
    phone: '+41 44 3344556',
    website: null,
    description: 'Veg-forward buffet with clearly labelled halal meat dishes.',
  },

  // ─── Geneva, Switzerland ─────────────────────────────────────────────
  {
    id: 'ch-geneva-cedres',
    name: 'Les Cèdres Libanais',
    address: 'Rue de Berne 28, 1201 Genève',
    city: 'Geneva',
    country: 'CH',
    lat: 46.2103,
    lng: 6.1438,
    cuisine: ['Lebanese', 'Mediterranean'],
    certification: {
      type: 'certified',
      authority: 'Halal Center Switzerland',
      source: 'Certificate displayed in venue',
      verified: '2026-01-18',
    },
    price: 3,
    rating: 4.6,
    hours: everyday('11:30', '23:00'),
    phone: '+41 22 7311122',
    website: 'https://example.com/cedres',
    description:
      'Classic Lebanese mezze and grills in the Pâquis district near the lake.',
  },
  {
    id: 'ch-geneva-kashmir',
    name: 'Kashmir Tandoori',
    address: 'Rue de Lausanne 60, 1202 Genève',
    city: 'Geneva',
    country: 'CH',
    lat: 46.2167,
    lng: 6.1429,
    cuisine: ['Indian', 'Pakistani'],
    certification: {
      type: 'self-certified',
      authority: null,
      source: 'Owner statement',
      verified: '2026-02-21',
    },
    price: 2,
    rating: 4.2,
    hours: everyday('12:00', '22:30'),
    phone: '+41 22 7322233',
    website: null,
    description: 'Tandoori grills and curries with an all-halal meat menu.',
  },
]
