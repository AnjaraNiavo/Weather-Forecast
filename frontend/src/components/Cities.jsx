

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
            {/* high and low */}

            <div className="flex gap-3">
                {cities.map((c,i) => (
                    <div key={ i + c.name} className="min-w-0 flex-1 text-xs leading-relaxed">
                        <p>high {c.high} °C</p>
                        <p>low {c.low} °C</p>
                    </div>
                ))}
            </div>

            {/* Courbe dorée */}
            <svg
               viewBox=" 0 0 900 120"
               preserveAspectRatio="none"
               className="h-28 w-full"
               role="img"
               aria-label="Courbe des températeurs des villes"
            >

                <path d= {smoothPath(points)}
                      fill="none"
                      stroke="#e0a458"
                      strokeWidth="2.5"
                      vectorEffect="non-scaling-stroke"
                
                />

            </svg>

            {/* Température et noms de villes */}

            <div className="flex gap-3">
                {cities.map((c,i) =>(
                    <button
                    
                      key={i + c.name}
                      onClick={ () => onSelect(c.name)}
                      className="min-w-0 flex-1 text-left">
                           <span className="block text-4xl font-light leading-none">{c.temp}°</span>
                           <span className="mt-2 block truncate text-xs">{c.name}</span>
                           <span
                                   className={`mt-2 block h-0.5 w-11 rounded ${
                                   c.temp >= 30 ? 'bg-red-400' : 'bg-amber-400'
                                    }`}
                           />

                      </button>
                ))}
            </div>
            </div>
        </section>
    )
}