import { useState , useEffect} from "react";
import { fetchDetails } from "../openMeteo";

const TABS = [
    {key:'temp', label :'Température'},
    {key:'rain', label :'Précipitations'},
    {key:'wind', label :'Vent'},
    {key:'humidity', label :'Humidité'},

]
//Couleurs de la courbe selon l´onglet
const COLORS = {
  temp: { line: '#d89a13', fill: '#b3a43a' },
  rain: { line: '#bfe0ff', fill: '#3b82f6' },
  humidity: { line: '#1a4b79', fill: '#0e387c' },
  wind: { line: '#efe6d2', fill: '#8b865a' },
}

// COuleur de cercle selon la température
function tempState(t) {
  if (t >= 32) return { bg: '#ef4444', text: '#ffffff' } // très chaud
  if (t >= 27) return { bg: '#facc15', text: '#111827' } // un peu chaud
  if (t >= 15) return { bg: '#22c55e', text: '#111827' } // normal
  return { bg: '#3b82f6', text: '#ffffff' } // très froid
}

// Petite icône (emoji) selon le code météo
function icon(code) {
  if (code >= 200 && code < 300) return '⛈️'
  if (code >= 300 && code < 600) return '🌧️'
  if (code >= 600 && code < 700) return '❄️'
  if (code >= 700 && code < 800) return '🌫️'
  if (code === 800) return '☀️'
  if (code <= 802) return '⛅'
  return '☁️'
}

// Relie les points pas des courbes 

function smooth(points){
    let d = `M ${points[0].x} ${points[0].y}`
    for (let i = 0 ; i < points.length - 1; i++){
        const a = points[i]
        const b = points[i + 1]
        const cx = (a.x + b.x )/2
        d += ` C ${cx} ${a.y}, ${cx} ${b.y}, ${b.x} ${b.y}`
    }
    return d
}
export default function Details({ data }) {
    const [unit, setUnit] = useState('C')
    const [tab, setTab] = useState('temp')
    const [details, setDetails] = useState(null)
    const [failed, setFailed] = useState(false)

    const c = data.current
    const state = tempState(c.current_temp)

    // Les prévisions sont demandées par le navigateur du visiteur
    useEffect(() => {
      let cancelled = false
      setDetails(null)
      setFailed(false)
      fetchDetails(c.lat, c.lon)
        .then((d) => !cancelled && setDetails(d))
        .catch(() => !cancelled && setFailed(true))
      return () => {
        cancelled = true
      }
    }, [c.lat, c.lon])

    if (failed) {
      return <p className="mt-4 text-sm">Détails indisponibles pour le moment.</p>
    }
    if (!details) {
      return <p className="mt-4 text-sm">Chargement des détails…</p>
    }

    const { daily } = details
    const hourly = [
      {
        label: 'Maintenant',
        temp: c.current_temp,
        rain: details.hourly[0].rain,
        wind: Math.round(c.wind_kmh),
        humidity: c.humidity,
      },
      ...details.hourly,
    ]
     // Conversion °C -> °F (uniquement pour les températures)
    const conv = (t) => (unit === 'C' ? t : Math.round((t * 9) / 5 + 32))

    const values = hourly.map((h) => {
      if (tab === 'temp') return conv(h.temp)
      if (tab === 'rain') return h.rain
      if (tab === 'wind') return h.wind
      return h.humidity
    })
    const suffix = tab === 'temp' ? '°' : tab === 'wind' ? ' km/h' : '%'

    //Points de la courbe
    const W = 600
    const padX = 40
    const min = Math.min(...values)
    const max = Math.max(...values)
    const pts = values.map((v, i) => ({
        x: padX + (i * (W - 2 * padX)) / (values.length - 1),
        y: 150 - ((v - min) / (max - min || 1)) * 80,
    }))

    const line = smooth(pts)
    const area = `${line} L ${pts[pts.length - 1].x} 170 L ${pts[0].x} 170 Z`

    const tabLabel = TABS.find((t) => t.key === tab).label
    const color = COLORS[tab]
    return (
    <div className="mt-4 w-full max-w-4xl space-y-3">
      <div className="grid gap-6 rounded-3xl bg-black/50 p-6 backdrop-blur-sm md:grid-cols-[260px_1fr]">
        {/* Partie gauche : météo actuelle */}
        <div>
          <div className="flex items-center gap-3">
            <span className="text-5xl" aria-hidden="true">
              {icon(c.weather_code)}
            </span>
            <span
              className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full text-5xl font-light text-white-100"
              style={{ backgroundColor: state.bg, color: state.text }}
            >
              {conv(c.current_temp)}
            </span>
            <div className="flex gap-2 text-sm">
              <button
                onClick={() => setUnit('C')}
                className={unit === 'C' ? 'font-semibold' : 'text-white/60'}
              >
                °C
              </button>
              <span className="text-white/30">|</span>
              <button
                onClick={() => setUnit('F')}
                className={unit === 'F' ? 'font-semibold' : 'text-white/60'}
              >
                °F
              </button>
            </div>
          </div>
          <p className="mt-2 text-sm text-white/80">
            Haut {conv(c.temp_max)}° · Bas {conv(c.temp_min)}°
          </p>
          <dl className="mt-5 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-white/70">Humidité</dt>
              <dd>{c.humidity} %</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-white/70">Précipitations</dt>
              <dd>{hourly[0].rain} %</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-white/70">Vent</dt>
              <dd>{c.wind_kmh} km/h</dd>
            </div>
          </dl>
        </div>

        {/* Partie droite : onglets et courbe */}
        <div className="min-w-0">
          <div className="flex flex-wrap gap-2">
            {TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`rounded-full px-4 py-2 text-sm ${
                  tab === t.key ? 'bg-white/20 font-semibold' : 'text-white/70 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <svg viewBox="0 0 600 200" className="mt-2 w-full" role="img" aria-label={`Évolution : ${tabLabel}`}>
            <defs>
            <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color.fill} stopOpacity="0.6" />
              <stop offset="100%" stopColor={color.fill} stopOpacity="0" />
            </linearGradient>
          </defs>
            
            <path d={line} fill="none" stroke={color.line} strokeWidth="2.5" />
            {pts.map((p, i) => (
              <g key={i}>
                <text x={p.x} y={p.y - 12} textAnchor="middle" fontSize="13" fill="#e5e5e5">
                  {values[i]}
                  {suffix}
                </text>
                <text x={p.x} y="192" textAnchor="middle" fontSize="12" fill="#bdbdbd">
                  {hourly[i].label}
                </text>
              </g>
            ))}
          </svg>
        </div>
      </div>

      {/* Prévisions par jour */}
      <div className="flex gap-2 overflow-x-auto rounded-3xl bg-black/50 p-3 backdrop-blur-sm">
        {daily.map((d, i) => (
          <div
            key={d.day + i}
            className={`flex min-w-[84px] flex-1 flex-col items-center gap-1 rounded-2xl px-3 py-3 ${
              i === 0 ? 'bg-white/15' : ''
            }`}
          >
            <span className="text-sm">{d.day}</span>
            <span className="text-3xl" aria-hidden="true">
              {icon(d.code)}
            </span>
            <span className="text-sm">
              <b>{conv(d.high)}°</b>/{conv(d.low)}°
            </span>
          </div>
        ))}
      </div>
    </div>
  )

        
}