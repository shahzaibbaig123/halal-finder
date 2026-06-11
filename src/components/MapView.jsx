import { useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { CircleMarker, MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet'
import MarkerClusterGroup from 'react-leaflet-cluster'
import L from 'leaflet'

import CertBadge from './CertBadge.jsx'

// Free OSM raster tiles — no API key. Attribution is required by the tile
// usage policy and rendered by Leaflet's attribution control.
const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

// Custom div-icon markers: avoids Leaflet's bundler-unfriendly default icon
// images and lets us colour-code by certification type.
const MARKER_COLORS = {
  certified: '#0f766e',
  'self-certified': '#b45309',
  'halal-options': '#6b7280',
}

// Icons are cached by (type, highlighted) so their identity is stable across
// renders — with ~1,500 live markers, fresh icon objects on every render
// would make react-leaflet re-apply all of them on each hover.
const iconCache = new Map()

function markerIcon(type, highlighted) {
  const key = `${type}|${highlighted}`
  if (!iconCache.has(key)) {
    const color = MARKER_COLORS[type] || MARKER_COLORS['halal-options']
    const size = highlighted ? 34 : 26
    iconCache.set(
      key,
      L.divIcon({
        className: 'marker-wrap',
        iconSize: [size, size],
        iconAnchor: [size / 2, size],
        popupAnchor: [0, -size],
        html: `<span class="map-pin ${highlighted ? 'highlight' : ''}" style="--pin-color:${color}"></span>`,
      }),
    )
  }
  return iconCache.get(key)
}

// Cluster bubbles use our own styling instead of leaflet.markercluster's CSS.
function clusterIcon(cluster) {
  const count = cluster.getChildCount()
  const size = count >= 100 ? 44 : count >= 10 ? 38 : 32
  return L.divIcon({
    className: 'marker-wrap',
    iconSize: [size, size],
    html: `<span class="cluster-pin">${count}</span>`,
  })
}

/** Re-fit the map when the marker set (or container size) changes. */
function FitBounds({ points, active, signal }) {
  const map = useMap()
  useEffect(() => {
    if (!active || points.length === 0) return undefined
    // Small delay so this runs after InvalidateSize when layout just changed.
    const id = setTimeout(() => {
      if (points.length === 1) {
        map.setView(points[0], 14)
      } else {
        map.fitBounds(L.latLngBounds(points), { padding: [32, 32], maxZoom: 14 })
      }
    }, 120)
    return () => clearTimeout(id)
  }, [map, points, active, signal])
  return null
}

/** Leaflet measures its container on mount; nudge it when layout changes. */
function InvalidateSize({ signal }) {
  const map = useMap()
  useEffect(() => {
    const id = setTimeout(() => map.invalidateSize(), 80)
    return () => clearTimeout(id)
  }, [map, signal])
  return null
}

/** Pan to the selected restaurant when a list card is hovered/selected. */
function PanToSelected({ restaurant }) {
  const map = useMap()
  useEffect(() => {
    if (!restaurant) return
    const target = L.latLng(restaurant.lat, restaurant.lng)
    if (!map.getBounds().contains(target)) map.panTo(target)
  }, [map, restaurant])
  return null
}

export default function MapView({
  restaurants = [],
  center = [49.5, 8.2],
  zoom = 5,
  origin = null, // { lat, lng } user location
  selectedId = null,
  onSelect = null,
  fitToMarkers = true,
  resizeSignal = 0,
  className = '',
  interactivePopups = true,
}) {
  const { t } = useTranslation()

  const points = useMemo(
    () => restaurants.map((r) => [r.lat, r.lng]),
    [restaurants],
  )
  const selected = restaurants.find((r) => r.id === selectedId) || null

  return (
    <MapContainer
      center={center}
      zoom={zoom}
      scrollWheelZoom
      className={`map-view ${className}`}
    >
      <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} />
      <FitBounds points={points} active={fitToMarkers} signal={resizeSignal} />
      <InvalidateSize signal={resizeSignal} />
      <PanToSelected restaurant={selected} />

      {origin && (
        <CircleMarker
          center={[origin.lat, origin.lng]}
          radius={8}
          pathOptions={{ color: '#1d4ed8', fillColor: '#3b82f6', fillOpacity: 0.7 }}
        >
          <Popup>{t('map.youAreHere')}</Popup>
        </CircleMarker>
      )}

      <MarkerClusterGroup
        chunkedLoading
        showCoverageOnHover={false}
        maxClusterRadius={48}
        iconCreateFunction={clusterIcon}
      >
        {restaurants.map((r) => (
          <Marker
            key={r.id}
            position={[r.lat, r.lng]}
            icon={markerIcon(r.certification?.type, r.id === selectedId)}
            eventHandlers={onSelect ? { click: () => onSelect(r.id) } : undefined}
            alt={r.name}
          >
            <Popup>
              <div className="map-popup">
                <strong>{r.name}</strong>
                <div className="map-popup-meta">
                  {r.city}
                  {r.cuisine?.length ? ` · ${r.cuisine[0]}` : ''}
                </div>
                <CertBadge type={r.certification?.type} compact />
                {interactivePopups && (
                  <div>
                    <Link to={`/restaurant/${r.id}`}>{t('map.viewDetails')}</Link>
                  </div>
                )}
              </div>
            </Popup>
          </Marker>
        ))}
      </MarkerClusterGroup>
    </MapContainer>
  )
}
