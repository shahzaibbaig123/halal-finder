import { useCallback, useState } from 'react'

/**
 * Wraps the browser Geolocation API for the "near me" feature.
 * Returns coordinates, loading/error state and a `locate()` trigger.
 * Kept framework-agnostic in spirit so the logic ports cleanly to React Native
 * (where it would call expo-location instead).
 */
export function useGeolocation() {
  const [position, setPosition] = useState(null) // { lat, lng }
  const [status, setStatus] = useState('idle') // idle | loading | success | error
  const [error, setError] = useState(null)

  const locate = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setStatus('error')
      setError('unsupported')
      return
    }
    setStatus('loading')
    setError(null)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude })
        setStatus('success')
      },
      (err) => {
        setStatus('error')
        setError(err.code === err.PERMISSION_DENIED ? 'denied' : 'unavailable')
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    )
  }, [])

  const clear = useCallback(() => {
    setPosition(null)
    setStatus('idle')
    setError(null)
  }, [])

  return { position, status, error, locate, clear, setPosition }
}
