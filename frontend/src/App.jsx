import { useEffect, useState } from 'react'
import fond from './assets/fond-foret.jpg'
import Sidebar from './components/Sidebar'
import Main from './components/Main'

const API = import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:8000/api/forecast/'

export default function App() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  const loadCity = (city) => {
    setError('')
    setLoading(true)
    fetch(`${API}?city=${encodeURIComponent(city)}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.error) {
          setError(d.status === 404 ? 'Ville introuvable à Madagascar' : d.error)
        } else {
          setData(d)
        }
      })
      .catch(() => setError('Impossible de joindre le serveur'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadCity('Antananarivo')
  }, [])

  return (
    <div
      className="flex min-h-screen flex-col bg-cover bg-center text-white md:flex-row"
      style={{
        backgroundImage: `linear-gradient(rgba(18,19,21,.45), rgba(18,19,21,.55)), url(${fond})`,
      }}
    >
      {loading && (
        <div
          role="status"
          className="fixed right-4 top-4 z-10 rounded-full bg-black/60 px-4 py-2 text-xs"
        >
          Chargement…
        </div>
      )}
      <Sidebar data={data} onSearch={loadCity} />
      <Main data={data} error={error} onSearch={loadCity} />
    </div>
  )
}