import { Capacitor } from '@capacitor/core'
import { Geolocation } from '@capacitor/geolocation'

// Geolocation, Qibla, nearest mosques (OpenStreetMap Overpass)

export function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371
  const toRad = (d) => (d * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(a))
}

// bearing from (lat,lon) to the Kaaba
export function qiblaBearing(lat, lon) {
  const toRad = (d) => (d * Math.PI) / 180
  const toDeg = (r) => (r * 180) / Math.PI
  const φ1 = toRad(lat), λ1 = toRad(lon)
  const φ2 = toRad(21.4225), λ2 = toRad(39.8262)
  const y = Math.sin(λ2 - λ1)
  const x = Math.cos(φ1) * Math.tan(φ2) - Math.sin(φ1) * Math.cos(λ2 - λ1)
  return (toDeg(Math.atan2(y, x)) + 360) % 360
}

export async function getCoords() {
  // Native Android GPS first: never fall back to the WebView's browser permission prompt.
  if (Capacitor.isNativePlatform()) {
    let permission
    try {
      permission = await Geolocation.checkPermissions()
      if (permission.location !== 'granted') {
        permission = await Geolocation.requestPermissions({ permissions: ['location'] })
      }
    } catch (error) {
      throw new Error('location-permission-denied:' + (error?.message || 'permission'))
    }
    if (permission.location !== 'granted') throw new Error('location-permission-denied')
    try {
      const pos = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true, timeout: 30000, maximumAge: 0,
      })
      return { lat: pos.coords.latitude, lon: pos.coords.longitude }
    } catch (error) {
      const message = String(error?.message || error || '').toLowerCase()
      if (message.includes('disabled') || message.includes('provider')) throw new Error('location-services-disabled')
      if (message.includes('timeout')) throw new Error('location-timeout')
      throw new Error('native-location-error:' + (error?.message || 'unknown'))
    }
  }

  // PWA fallback only.
  if (!navigator.geolocation) throw new Error('no-geo')
  return await new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
      (err) => reject(new Error(err.code === 1 ? 'location-permission-denied' : err.code === 3 ? 'location-timeout' : 'location-error')),
      { enableHighAccuracy: true, timeout: 30000, maximumAge: 0 },
    )
  })
}

export async function reverseGeocode(lat, lon) {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&zoom=10&accept-language=ar`
  const res = await fetch(url, { headers: { Accept: 'application/json' } })
  if (!res.ok) throw new Error('geocode failed')
  const j = await res.json()
  const a = j.address || {}
  const city = a.city || a.town || a.village || a.county || a.state || ''
  const country = a.country || ''
  return { city, country, display: j.display_name }
}

const OVERPASS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
]

export async function geocodeCity(query) {
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(query)}`
  const res = await fetch(url, { headers: { Accept: 'application/json', 'Accept-Language': 'ar' } })
  if (!res.ok) throw new Error('geocode http')
  const j = await res.json()
  if (!j.length) throw new Error('not-found')
  return { lat: Number(j[0].lat), lon: Number(j[0].lon), display: j[0].display_name }
}

async function photonMosques(lat, lon, limit = 40) {
  const url = `https://photon.komoot.io/api/?q=mosque&lat=${lat}&lon=${lon}&limit=${limit}`
  const res = await fetch(url)
  if (!res.ok) throw new Error('photon http')
  const j = await res.json()
  return (j.features || []).map((f) => {
    const [lon2, lat2] = f.geometry.coordinates
    const t = f.properties || {}
    return {
      id: t.osm_id || `${lat2},${lon2}`,
      name: t.name || (t.name_ar ? t.name_ar : 'مسجد'),
      lat: lat2, lon: lon2,
      dist: haversine(lat, lon, lat2, lon2),
      type: 'مسجد',
    }
  }).sort((a, b) => a.dist - b.dist).slice(0, limit)
}

export async function findMosques(lat, lon, radius = 5000, limit = 60) {
  const query = `[out:json][timeout:25];
(
  node["amenity"="mosque"](around:${radius},${lat},${lon});
  way["amenity"="mosque"](around:${radius},${lat},${lon});
  relation["amenity"="mosque"](around:${radius},${lat},${lon});
  node["amenity"="place_of_worship"]["religion"="muslim"](around:${radius},${lat},${lon});
  way["amenity"="place_of_worship"]["religion"="muslim"](around:${radius},${lat},${lon});
  relation["amenity"="place_of_worship"]["religion"="muslim"](around:${radius},${lat},${lon});
);
out center;`
  let lastErr
  for (const base of OVERPASS) {
    try {
      const res = await fetch(base, {
        method: 'POST',
        body: 'data=' + encodeURIComponent(query),
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      })
      if (!res.ok) throw new Error('http ' + res.status)
      const j = await res.json()
      const list = (j.elements || []).map((e) => {
        const mlat = e.lat ?? e.center?.lat
        const mlon = e.lon ?? e.center?.lon
        const tags = e.tags || {}
        if (!Number.isFinite(mlat) || !Number.isFinite(mlon)) return null
        return {
          id: e.id,
          name: tags['name:ar'] || tags.name || 'مسجد',
          lat: mlat,
          lon: mlon,
          dist: haversine(lat, lon, mlat, mlon),
          type: tags.building === 'mosque' || tags.amenity === 'mosque' ? 'مسجد' : 'مكان للصلاة',
        }
      }).filter(Boolean)
      list.sort((a, b) => a.dist - b.dist)
      if (list.length) return list.slice(0, limit)
    } catch (e) {
      lastErr = e
    }
  }
  // بديل: فهرس photon (أسرع وأخف من Overpass)
  try {
    const list = await photonMosques(lat, lon, limit)
    const inRadius = list.filter((m) => m.dist <= radius / 1000)
    if (inRadius.length) return inRadius.slice(0, limit)
  } catch (e) {
    lastErr = e
  }
  throw lastErr || new Error('overpass failed')
}

export function mapsLink(name, lat, lon) {
  const query = name ? `${name} ${lat},${lon}` : `${lat},${lon}`
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
}
export function directionsLink(lat, lon) {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${lat},${lon}`)}&travelmode=walking`
}
