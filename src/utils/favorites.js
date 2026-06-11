// On-device favorites. localStorage-backed with a tiny pub-sub so every
// heart button on the page stays in sync. Swap the storage calls for
// AsyncStorage when porting to React Native.

const STORAGE_KEY = 'halal-finder.favorites.v1'
const listeners = new Set()

export function getFavorites() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    return new Set(Array.isArray(parsed) ? parsed : [])
  } catch {
    return new Set()
  }
}

export function toggleFavorite(id) {
  const favorites = getFavorites()
  if (favorites.has(id)) favorites.delete(id)
  else favorites.add(id)
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...favorites]))
  } catch {
    /* storage full/disabled — favorites just won't persist */
  }
  listeners.forEach((listener) => listener(favorites))
  return favorites
}

export function subscribeFavorites(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
