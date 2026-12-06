import { useEffect, useState } from 'react'
import fond from './assets/fond-foret.jpg'
import Sidebar from './components/Sidebar'
import Main from './components/Main'

const API = import.meta.env.VITE_API_URL ?? (
  import.meta.env.PROD ? 'https://weather-forecast-api-bzjl.onrender.com/api/forecast/' 
  : 'http://127.0.0.1:8000/api/forecast/')

export default function App() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [slow,setSlow] = useState(false)

  const loadCity = (city) => {
    setError('')
    setLoading(true)
    fetch(`${API}?city=${encodeURIComponent(city)}`)
        .then(async (r) => {
        const d = await r.json()
        if (r.status === 429) {
          setError('Trop de requêtes, réessaie dans quelques minutes')
        } else if (d.error) {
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

  useEffect(() => {
    if (!loading) {
      setSlow(false)
      return
    }
    const t = setTimeout(() => setSlow(true), 4000)
    return () => clearTimeout(t)
  }, [loading])
  return (
    <div
      className="flex min-h-screen flex-col bg-cover bg-center text-white md:flex-row"
      style={{
        backgroundImage: `linear-gradient(rgba(18,19,21,.45), rgba(18,19,21,.55)), url(${fond})`,
      }}
    >
     
      <Sidebar data={data} onSearch={loadCity} />
      <Main data={data} error={error} onSearch={loadCity} />
    </div>
  )
}