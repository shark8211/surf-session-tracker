import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LocateFixed, MapPin, Search } from 'lucide-react'

declare global { interface Window { L?: any } }
type SurfSpot = { name: string; region: string; lat: number; lng: number }

const surfSpots: SurfSpot[] = [
  { name: 'Anza', region: 'Agadir, Morocco', lat: 30.424, lng: -9.66 },
  { name: 'Anchor Point', region: 'Taghazout, Morocco', lat: 30.545, lng: -9.713 },
  { name: 'Hash Point', region: 'Taghazout, Morocco', lat: 30.545, lng: -9.714 },
  { name: 'Killer Point', region: 'Taghazout, Morocco', lat: 30.55, lng: -9.73 },
  { name: 'Boilers', region: 'Cap Ghir, Morocco', lat: 30.63, lng: -9.88 },
  { name: 'Tamri', region: 'Tamri, Morocco', lat: 30.7, lng: -9.83 },
  { name: 'Imsouane', region: 'Imsouane, Morocco', lat: 30.84, lng: -9.82 },
  { name: 'Essaouira', region: 'Essaouira, Morocco', lat: 31.51, lng: -9.77 },
  { name: 'Safi', region: 'Safi, Morocco', lat: 32.3, lng: -9.25 },
  { name: 'Dakhla', region: 'Dakhla, Morocco', lat: 23.7, lng: -15.95 },
  { name: 'Hossegor', region: 'Landes, France', lat: 43.66, lng: -1.44 },
  { name: 'Ericeira', region: 'Portugal', lat: 38.96, lng: -9.42 },
  { name: 'Pipeline', region: 'Oahu, Hawaii, USA', lat: 21.665, lng: -158.05 },
  { name: 'Malibu', region: 'California, USA', lat: 34.03, lng: -118.68 },
  { name: 'Puerto Escondido', region: 'Oaxaca, Mexico', lat: 15.86, lng: -97.07 },
  { name: 'Jeffreys Bay', region: 'Eastern Cape, South Africa', lat: -34.05, lng: 24.93 },
  { name: 'Uluwatu', region: 'Bali, Indonesia', lat: -8.82, lng: 115.08 },
  { name: 'Gold Coast', region: 'Queensland, Australia', lat: -28.0, lng: 153.43 },
]

function loadLeaflet(): Promise<void> {
  if (window.L) return Promise.resolve()
  return new Promise((resolve, reject) => {
    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link')
      link.id = 'leaflet-css'
      link.rel = 'stylesheet'
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'
      document.head.appendChild(link)
    }
    const existing = document.getElementById('leaflet-js') as HTMLScriptElement | null
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true })
      existing.addEventListener('error', () => reject(new Error('Leaflet failed to load')), { once: true })
      if (window.L) resolve()
      return
    }
    const script = document.createElement('script')
    script.id = 'leaflet-js'
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Leaflet failed to load'))
    document.body.appendChild(script)
  })
}

export default function SurfMap() {
  const { t } = useTranslation()
  const mapElement = useRef<HTMLDivElement>(null)
  const mapInstance = useRef<any>(null)
  const markerByName = useRef<Record<string, any>>({})
  const [search, setSearch] = useState('')
  const [mapReady, setMapReady] = useState(false)
  const [mapError, setMapError] = useState(false)
  const [gpsMessage, setGpsMessage] = useState('')
  const filteredSpots = useMemo(() => surfSpots.filter(spot =>
    (spot.name + ' ' + spot.region).toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())
  ), [search])

  useEffect(() => {
    let cancelled = false
    loadLeaflet().then(() => {
      if (cancelled || !mapElement.current || !window.L) return
      const L = window.L
      const map = L.map(mapElement.current, { scrollWheelZoom: false }).setView([30.8, -12], 3)
      mapInstance.current = map
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map)
      surfSpots.forEach(spot => {
        const marker = L.circleMarker([spot.lat, spot.lng], {
          radius: 7, color: '#062b3a', weight: 2, fillColor: '#55d6d4', fillOpacity: 1,
        }).addTo(map)
        marker.bindPopup('<strong>' + spot.name + '</strong><br/>' + spot.region)
        markerByName.current[spot.name] = marker
      })
      setMapReady(true)
      window.setTimeout(() => map.invalidateSize(), 100)
    }).catch(() => setMapError(true))
    return () => {
      cancelled = true
      if (mapInstance.current) {
        mapInstance.current.remove()
        mapInstance.current = null
      }
      markerByName.current = {}
    }
  }, [])

  const focusSpot = (spot: SurfSpot) => {
    const map = mapInstance.current
    const marker = markerByName.current[spot.name]
    if (!map || !marker) return
    map.setView([spot.lat, spot.lng], 11)
    marker.openPopup()
  }

  const locateMe = () => {
    if (!navigator.geolocation) {
      setGpsMessage(t('gpsUnavailable'))
      return
    }
    setGpsMessage(t('gpsLocating'))
    navigator.geolocation.getCurrentPosition(
      position => {
        const { latitude, longitude } = position.coords
        if (mapInstance.current) mapInstance.current.setView([latitude, longitude], 12)
        if (window.L && mapInstance.current) {
          window.L.circleMarker([latitude, longitude], {
            radius: 9, color: '#ffffff', weight: 3, fillColor: '#258bff', fillOpacity: 1,
          }).addTo(mapInstance.current).bindPopup(t('yourLocation')).openPopup()
        }
        setGpsMessage(t('gpsSuccess'))
      },
      () => setGpsMessage(t('gpsDenied')),
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }

  return (
    <section className="panel world-map-panel">
      <div className="section-heading">
        <div><p className="eyebrow">{t('globalSurf')}</p><h2>{t('surfMapTitle')}</h2></div>
        <span className="heading-icon"><MapPin size={22} /></span>
      </div>
      <div className="map-toolbar">
        <label className="map-search">
          <Search size={17} />
          <input value={search} onChange={event => setSearch(event.target.value)} placeholder={t('searchSurfSpots')} />
        </label>
        <button className="button button-gps" type="button" onClick={locateMe}><LocateFixed size={17} />{t('useMyLocation')}</button>
      </div>
      {gpsMessage && <p className="gps-message" role="status">{gpsMessage}</p>}
      <div className="world-map" ref={mapElement} aria-label={t('surfMapTitle')} />
      {mapError && <p className="map-fallback">{t('mapLoadError')}</p>}
      {!mapReady && !mapError && <p className="map-loading">{t('mapLoading')}</p>}
      <div className="map-spots-heading">{t('surfSpotsList')} ({filteredSpots.length})</div>
      <div className="map-spots-list">
        {filteredSpots.map(spot => (
          <button className="map-spot-chip" type="button" key={spot.name} onClick={() => focusSpot(spot)}>
            <MapPin size={14} /><span><strong>{spot.name}</strong><small>{spot.region}</small></span>
          </button>
        ))}
        {filteredSpots.length === 0 && <p className="map-no-results">{t('noSpotsFound')}</p>}
      </div>
      <p className="map-disclaimer">{t('mapDataNote')}</p>
    </section>
  )
}
