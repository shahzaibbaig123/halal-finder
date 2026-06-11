// The five countries this app covers. `center`/`zoom` are used for the map,
// `cities` powers the city filter and the featured-city sections.
export const COUNTRIES = [
  {
    code: 'DE',
    name: 'Germany',
    flag: '🇩🇪',
    languages: ['de'],
    center: [51.1657, 10.4515],
    zoom: 6,
    cities: ['Berlin', 'Munich'],
  },
  {
    code: 'NL',
    name: 'Netherlands',
    flag: '🇳🇱',
    languages: ['nl'],
    center: [52.1326, 5.2913],
    zoom: 7,
    cities: ['Amsterdam', 'Rotterdam'],
  },
  {
    code: 'BE',
    name: 'Belgium',
    flag: '🇧🇪',
    languages: ['nl', 'fr'],
    center: [50.5039, 4.4699],
    zoom: 8,
    cities: ['Brussels', 'Antwerp'],
  },
  {
    code: 'AT',
    name: 'Austria',
    flag: '🇦🇹',
    languages: ['de'],
    center: [47.5162, 14.5501],
    zoom: 7,
    cities: ['Vienna'],
  },
  {
    code: 'CH',
    name: 'Switzerland',
    flag: '🇨🇭',
    languages: ['de', 'fr', 'it'],
    center: [46.8182, 8.2275],
    zoom: 7,
    cities: ['Zurich', 'Geneva'],
  },
]

export const COUNTRY_BY_CODE = Object.fromEntries(
  COUNTRIES.map((c) => [c.code, c]),
)

// Bounding box for the whole region, used to frame the overview map.
export const REGION_CENTER = [49.5, 8.2]
export const REGION_ZOOM = 5

export const ALL_CITIES = COUNTRIES.flatMap((c) =>
  c.cities.map((city) => ({ city, country: c.code, countryName: c.name })),
)
