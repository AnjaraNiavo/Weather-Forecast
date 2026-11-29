import {useState} from 'react';

// Transforme les températures  prévues en points pour la mini courbre

function buildPoints (temps){
    if (temps.length < 2) return '';
    const min = Math.min(...temps);
    const max = Math.max(...temps);

    return temps .map((t,i) =>{
        const x = 5 + (i * 190) / (temps.length - 1);
        const y = 60 - ((t - min) / (max - min || 1)) * 50;
        return `${x},${y}`;
    }).join(' ');
}

export default function Sidebar ({data,onSearch}){
    const [query , setQuery] = useState('');

    const submit = (e) =>{
        e.preventDefault()
        if (query.trim()) onSearch(query.trim())
    }

    const c = data?.current

    return (

        <aside className = "flex w-full shrink-0 flex-col gap-8 border-b border-white/20 bg-black/40 p-8 backdrop-blur-sm md:w-72 md:border-b-0 md:border-r">
            {/* Recherche */}
            <form onSubmit={submit} className="flex items-center gap-2 border-b border-white/20 pb-2">
                <input
                   value={query}
                   onChange={(e) => setQuery(e.target.value)}
                   placeholder="Rechercher une ville"
                   aria-label="Ville"
                   className = 'min-w-0 flex-1 bg-transparent text-white text-sm placeholder:text-white/50 outline-none'
                />
                <button type="submit"  aria-label="Rechercher" className="h-8 w-8 text-lg">
                     ⌕
                </button>
            </form>
            {c&&( 
                <>
                    {/*Température, humidité, vent */}
                    <div>
                        <p className = "text-5xl font-light">
                            {c.current_temp}° <span className="text-2xl">+/- {c.temp_range}</span>
                        </p>
                        <p className = "mt-3 text-3xl font-light"> {c.humidity}%</p>
                        <p className = "mt-1 text-xs">
                            Humidité Vent: {c.wind_kmh} km/h {c.wind_direction}
                        </p>
                    </div>

                    {/* Probabilité de pluie */}
                    <div className = "flex items-center justify-between">
                        <div className = "flex">
                            <span className = "h-5 w-5 rounded-full bg-red-500"/>
                            <span className = "-ml-1.5 h-5 w-5 rounded-full bg-orange-400"/>
                            <span className = "-ml-1.5 h-5 w-5 rounded-full bg-yellow-300"/>
                        </div>
                        <p className = "text-2xl font-light">{data.rain_probability}%</p>
                    </div>

                    {/* Niveaux */}

                    <div className='flex justify-between text-xs leading-relaxed'>
                        <div>
                            <p className="mb-1">Sûr</p>
                            <p>0.00% - 0.9%</p>
                            <p>0.9% - 11%</p>
                        </div>  
                        <div>
                            <p className="mb-1">Dangereux</p>
                            <p>12% - 38%</p>
                            <p>39% - 90%</p>
                        </div>
                    </div>

                    {/* Mini courbe */}
                    <div className = "rounded-2xl border-white/30 p-4">
                        <p className = "text-xl text-amber-300">{c.current_temp}°C</p>
                        <svg viewBox = "0 0 200 70" className = "w-full" role = "img" aria-label="Température prévues">

                            <polyline points= {buildPoints(data.forecast.temperature)} fill='none' stroke = "#e8c27a" strokeWidth="2"/>
                        </svg>
                    </div>

                    {/*Texte en bas */}
                    <div className = "mt-auto">
                        <p className = "mb-2 text-base">
                            {c.city}
                        </p>
                        <p className = "text-xs leading-relaxed">
                             La qualité de l'air est globalement acceptable. Les personnes sensibles peuvent
                            ressentir de légers symptômes.
                        </p>
                    </div>
                
                </>
            )}
        </aside>
    )
}