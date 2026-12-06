// Récupère les prévisions directement depuis le navigateur du visiteur
const JOURS = ['Dim.', 'Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.']

// Convertit les codes météo Open-Meteo vers ceux utilisés par les icônes
function wmoToOwm(code) {
  if (code === 0) return 800
  if (code === 1 || code === 2) return 801
  if (code === 3) return 804
  if (code === 45 || code === 48) return 741
  if (code >= 51 && code <= 57) return 300
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return 500
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 600
  if (code >= 95) return 200
  return 804
}

export async function fetchDetails(lat, lon) {
  const params = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    hourly: 'temperature_2m,relative_humidity_2m,precipitation_probability,wind_speed_10m',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min',
    timezone: 'Indian/Antananarivo',
    forecast_days: 8,
  })
  const r = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`)
  if (!r.ok) throw new Error(`Open-Meteo ${r.status}`)
  const { hourly: h, daily: d } = await r.json()

  // Heure actuelle à Madagascar (l'index 0 = aujourd'hui à 00 h)
  const i = parseInt(
    new Intl.DateTimeFormat('en-GB', {
      hour: 'numeric',
      hourCycle: 'h23',
      timeZone: 'Indian/Antananarivo',
    }).format(new Date()),
    10,
  )

  const hourly = []
  for (let k = 1; k <= 7; k++) {
    const idx = i + 3 * k
    hourly.push({
      label: `${h.time[idx].slice(11, 13)} h`,
      temp: Math.round(h.temperature_2m[idx]),
      rain: Math.round(h.precipitation_probability[idx] ?? 0),
      wind: Math.round(h.wind_speed_10m[idx]),
      humidity: Math.round(h.relative_humidity_2m[idx]),
    })
  }

  const daily = d.time.map((date, k) => ({
    day: JOURS[new Date(`${date}T12:00:00`).getDay()],
    high: Math.round(d.temperature_2m_max[k]),
    low: Math.round(d.temperature_2m_min[k]),
    code: wmoToOwm(d.weather_code[k]),
  }))

  return { hourly, daily }
}