import { useState } from 'react'
import Cities from './Cities'
import Details from './Details'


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

      <p className="mt-14 text-sm">Weather Forecast</p>
      <h1 className="mt-2 max-w-xl text-5xl font-light leading-tight md:text-7xl">
        {data.title}
      </h1>

      <p className="mt-10 text-sm capitalize">
        {c.city}, {c.country} · {date}
      </p>

     

       <Details data = {data}/>

      <Cities cities={data.cities} onSelect={onSearch}/>
    </main>
  )
}