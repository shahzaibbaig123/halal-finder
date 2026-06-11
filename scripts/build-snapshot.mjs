// Fetches the live halal-venue dataset from Overpass and writes it as a
// bundled snapshot. The app renders this instantly on first visit, then
// revalidates from Overpass in the background. Run via `npm run snapshot`;
// the deploy workflow runs it on every build (and weekly) so the shipped
// data never goes stale.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  fetchHalalRestaurants,
  normalizeOverpassElement,
} from '../src/utils/overpass.js'

const out = join(
  dirname(fileURLToPath(import.meta.url)),
  '../public/data/restaurants-snapshot.json',
)

// `--from <file>` normalises a previously downloaded raw Overpass JSON
// instead of fetching — handy when the public API has rate-limited your IP.
const fromIdx = process.argv.indexOf('--from')
let restaurants
if (fromIdx !== -1) {
  const raw = JSON.parse(readFileSync(process.argv[fromIdx + 1], 'utf8'))
  restaurants = (raw.elements || []).map(normalizeOverpassElement).filter(Boolean)
  console.log(`Normalised ${restaurants.length} venues from local file`)
} else {
  console.log('Fetching live data from Overpass…')
  restaurants = await fetchHalalRestaurants()
}
if (!Array.isArray(restaurants) || restaurants.length < 100) {
  console.error(`Refusing to write suspicious snapshot (${restaurants?.length} venues)`)
  process.exit(1)
}
mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, JSON.stringify({ generatedAt: new Date().toISOString(), restaurants }))
console.log(`Wrote ${restaurants.length} venues → ${out}`)
