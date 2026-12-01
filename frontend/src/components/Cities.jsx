

//Relie les points par des courbes douces

function smoothPath(points){
    if (points.length < 2 ) return '';
    let d  = `M ${points[0].x} ${points[0].y}`
    for ( let i = 0; i < points.length - 1; i++){
        const a = points[i]
        const b = points[i + 1]
        const cx = (a.x + b.x) / 2
        d += ` C ${cx} ${a.y}, ${cx} ${b.y}, ${b.x} ${b.y}`
    }
    return d
}

function  tempColor(temp){
    if (temp >= 30) return 'bg-red-500'
    if (temp >= 25) return 'bg-yellow-400'
    if (temp >= 12) return 'bg-green-500'
    return 'bg-blue-500'

}

function tempBorder(t) {
  if (t >= 30) return 'border-red-500'
  if (t >= 25) return 'border-yellow-400'
  if (t >= 12) return 'border-green-500'
  return 'border-blue-500'
}

function tempHex(t){
    if (t >= 30) return '#ef4444'   // rouge : très chaud
    if (t >= 25) return '#facc15'   // jaune : un peu chaud
    if (t >= 12) return '#22c55e'   // vert : normal
    return '#3b82f6'
}

function TempCurve({ temps }) {
  if (!temps.length) return null

  const H = 80
  const PAD = 14
  const n = temps.length
  const W = n * 100
  const min = Math.min(...temps)
  const max = Math.max(...temps)

  const pts = temps.map((t, i) => ({
    x: i * 100 + 50,
    y: max === min ? H / 2 : PAD + (1 - (t - min) / (max - min)) * (H - 2 * PAD),
    t,
  }))

  let d = `M ${pts[0].x} ${pts[0].y}`
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[i - 1] || pts[i]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[i + 2] || p2
    d += ` C ${p1.x + (p2.x - p0.x) / 6} ${p1.y + (p2.y - p0.y) / 6},`
       + ` ${p2.x - (p3.x - p1.x) / 6} ${p2.y - (p3.y - p1.y) / 6},`
       + ` ${p2.x} ${p2.y}`
  }

  return (
    <div className="relative mb-4 h-20 w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full"
      >
        <defs>
          <linearGradient
            id="tempGradient"
            gradientUnits="userSpaceOnUse"
            x1="0" y1="0" x2={W} y2="0"
          >
            {/* Un arrêt de couleur à la position de chaque ville */}
            {pts.map((p, i) => (
              <stop
                key={i}
                offset={`${(p.x / W) * 100}%`}
                stopColor={tempHex(p.t)}
              />
            ))}
          </linearGradient>
        </defs>

        <path
          d={d}
          fill="none"
          stroke="url(#tempGradient)"
          strokeWidth="3"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      {/* Un point par ville, posé sur la courbe */}
      {pts.map((p, i) => (
        <span
          key={i}
          className={`absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-white/80 ${tempColor(p.t)}`}
          style={{ left: `${(p.x / W) * 100}%`, top: `${(p.y / H) * 100}%` }}
        />
      ))}
    </div>
  )
}

export default  function Cities ({cities, onSelect}){
    if (!cities || cities.length === 0) return null

    const temps = cities.map((c) => c.temp)
    const min = Math.min(...temps)
    const max = Math.max(...temps)
    const n = cities.length

    const points = cities.map((c,i) => ({
        x: n > 1 ? (i * 900) / (n - 1) : 450,
        y: 100 - ((c.temp - min) / (max - min || 1)) * 80,
    }))

    return (
        <section className="mt-auto  overflow-x-auto pt-10">
            <div className="min-w-[640px]">
            

            {/* Courbe dorée */}
            <TempCurve temps={cities.map((c) => c.temp)} />

            {/* Température et noms de villes */}

            <div className="flex gap-3">
                {cities.map((c,i) =>(
                    <button
                    
                      key={i + c.name}
                      onClick={ () => onSelect(c.name)}
                      className="min-w-0 flex-1 text-left">
                           <div
                            className={`flex h-20 w-20 items-center justify-center rounded-full border-2 ${tempBorder(c.temp)}`}
                            >
                            <span className="text-3xl font-light">{c.temp}°</span>
                            </div>
                           <span className="mt-2 block truncate text-xs">{c.name}</span>
                        
                      </button>
                ))}
            </div>
            </div>
        </section>
    )
}