import { useState } from 'react'
import Cities from './Cities'


export default function Main({ data, error,onSearch }) {
  const [open, setOpen] = useState(false)

  if (!data) {
    return (
      <main className="flex flex-1 flex-col md:p-10">
        {error && <p className="text-amber-300">{error}</p>}
      </main>
    )
  }

  const c = data.current

  // Date en français, à l'heure de Madagascar
  const date = new Date(data.date).toLocaleString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Indian/Antananarivo',
  })

  // Première lettre de la description en majuscule
  const description = c.description.charAt(0).toUpperCase() + c.description.slice(1)

  return (
    <main className="flex flex-1 flex-col p-10">
      {error && <p className="mb-4 text-amber-300">{error}</p>}

      <p className="text-xs leading-tight tracking-widest">
        NATIONAL
        <br />
        WEATHER
      </p>

      <p className="mt-14 text-sm">Weather Forecast</p>
      <h1 className="mt-2 max-w-xl text-5xl font-light leading-tight md:text-7xl">
        {data.title}
      </h1>

      <p className="mt-10 text-sm capitalize">
        {c.city}, {c.country} · {date}
      </p>

      <div className="mt-4 flex max-w-lg items-start gap-4">
        <p className="text-5xl font-light leading-none">{c.current_temp}°</p>
        <p className="text-sm leading-relaxed">
          {description}. Humidité {c.humidity} %, vent {c.wind_kmh} km/h {c.wind_direction}.
        </p>
      </div>

      <button
        onClick={() => setOpen(!open)}
        className="mt-7 w-fit rounded-full border border-white/40 bg-white/10 px-6 py-3 text-xs tracking-widest hover:bg-white/20"
      >
        SEE DETAILS {open ? '↑' : '↗'}
      </button>

      {open && (
        <div className="mt-4 grid max-w-lg grid-cols-2 gap-3 text-sm">
          <div className="rounded-xl bg-black/40 p-4">
            <p className="text-xs text-white/70">Ressenti</p>
            <p className="text-xl">{c.feels_like}°</p>
          </div>
          <div className="rounded-xl bg-black/40 p-4">
            <p className="text-xs text-white/70">Pression</p>
            <p className="text-xl">{c.pressure} hPa</p>
          </div>
          <div className="rounded-xl bg-black/40 p-4">
            <p className="text-xs text-white/70">Pluie demain</p>
            <p className="text-xl">{data.rain_prediction ? 'Oui' : 'Non'}</p>
          </div>
          <div className="rounded-xl bg-black/40 p-4">
            <p className="text-xs text-white/70">Probabilité de pluie</p>
            <p className="text-xl">{data.rain_probability} %</p>
          </div>
        </div>
      )}

      <Cities cities={data.cities} onSelect={onSearch}/>
    </main>
  )
}