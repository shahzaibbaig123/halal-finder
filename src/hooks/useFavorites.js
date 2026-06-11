import { useEffect, useState } from 'react'

import {
  getFavorites,
  subscribeFavorites,
  toggleFavorite,
} from '../utils/favorites.js'

/** Reactive favorites set, shared across all components. */
export function useFavorites() {
  const [favorites, setFavorites] = useState(getFavorites)

  useEffect(() => subscribeFavorites((next) => setFavorites(new Set(next))), [])

  return { favorites, toggle: toggleFavorite }
}
