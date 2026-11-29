import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { describeCode, fetchForecast, fieldAdvice } from '../lib/weather'
import { EASE } from './Motion'

const REFRESH_MS = 10 * 60 * 1000

export function WeatherIcon({ kind, isDay = true, className = 'h-6 w-6' }) {
  const sun = (
    <g>
      <circle cx="12" cy="12" r="4.2" fill="#D8A23E" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <line key={a} x1="12" y1="3" x2="12" y2="5.2" stroke="#D8A23E" strokeWidth="1.6" strokeLinecap="round" transform={`rotate(${a} 12 12)`} />
      ))}
    </g>
  )
  const moon = <path d="M15.5 4.5a7.5 7.5 0 1 0 4 12.6A6.2 6.2 0 0 1 15.5 4.5Z" fill="#ECD29A" />
  const cloud = (fill = '#B9B4A6') => <path d="M7 19h10.5a4 4 0 0 0 .4-8 5.5 5.5 0 0 0-10.6 1.4A3.3 3.3 0 0 0 7 19Z" fill={fill} />
  const drops = [8, 12, 16].map((x) => <line key={x} x1={x} y1="20.5" x2={x - 1} y2="23" stroke="#5C8FB8" strokeWidth="1.6" strokeLinecap="round" />)

  let body
  if (kind === 'sun') body = isDay ? sun : moon
  else if (kind === 'partly')
    body = (
      <>
        <g transform="translate(-3 -3) scale(.85)">{isDay ? sun : moon}</g>
        <g transform="translate(2 1) scale(.9)">{cloud('#CFCABD')}</g>
      </>
    )
  else if (kind === 'cloud') body = cloud()
  else if (kind === 'fog')
    body = [9, 13, 17].map((y) => <line key={y} x1="4" y1={y} x2="20" y2={y} stroke="#B9B4A6" strokeWidth="1.8" strokeLinecap="round" />)
  else if (kind === 'rain')
    body = (
      <g transform="translate(0 -3)">
        {cloud()}
        {drops}
      </g>
    )
  else if (kind === 'snow')
    body = (
      <g transform="translate(0 -3)">
        {cloud()}
        {[8, 12, 16].map((x) => <circle key={x} cx={x} cy="22" r="1.1" fill="#9FB7CC" />)}
      </g>
    )
  else
    body = (
      <g transform="translate(0 -3)">
        {cloud('#8D8879')}
        <path d="M12.5 17.5 10 22h3l-1.5 4" fill="none" stroke="#D8A23E" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
      </g>
    )
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" overflow="visible">
      {body}
    </svg>
  )
}

function useClock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])
  return now
}

const IST = { timeZone: 'Asia/Kolkata' }

/** Live conditions, a ticking local clock, the 7-day forecast and a field advisory. Refreshes every 10 minutes. */
export default function LiveWeather({ place, gps = false }) {
  const now = useClock()
  const [data, setData] = useState(null)
  const [state, setState] = useState('loading')

  async function load(fresh = false) {
    setState((s) => (s === 'live' ? 'refreshing' : 'loading'))
    try {
      const d = await fetchForecast(place, { fresh })
      setData(d)
      setState('live')
    } catch {
      setState('error')
    }
  }

  useEffect(() => {
    load()
    const id = setInterval(() => load(true), REFRESH_MS)
    return () => clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place.lat, place.lon])

  const mins = data ? Math.floor((now - data.fetchedAt) / 60000) : 0
  const cur = data?.current
  const desc = cur ? describeCode(cur.code) : null
  const advice = data ? fieldAdvice(data.days) : null

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-paper">
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
        <span className="eyebrow text-muted">Live weather · {gps ? `your field near ${place.name}` : place.name}</span>
        <span
          className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[0.62rem] ${
            state === 'error' ? 'bg-wheat-light text-ink' : 'bg-leaf text-paper'
          }`}
        >
          {state !== 'error' && (
            <motion.span className="h-1.5 w-1.5 rounded-full bg-paper" animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 1.4, repeat: Infinity }} />
          )}
          {state === 'error' ? 'offline' : state === 'loading' ? 'fetching…' : 'live'}
        </span>
      </div>

      <div className="px-5 pt-4">
        <p className="font-mono text-xs text-muted">
          {now.toLocaleDateString('en-IN', { ...IST, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          {' · '}
          <span className="text-ink">{now.toLocaleTimeString('en-IN', { ...IST, hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span> IST
        </p>
      </div>

      {state === 'loading' && !data && (
        <div className="space-y-3 p-5">
          <span className="shimmer block h-14 w-40 rounded-lg" />
          <span className="shimmer block h-20 w-full rounded-lg" />
        </div>
      )}

      {state === 'error' && !data && (
        <div className="p-5 text-sm">
          <p className="text-clay">Couldn’t reach the weather service.</p>
          <button onClick={() => load(true)} className="mt-2 underline decoration-line underline-offset-4 hover:decoration-ink">
            Try again
          </button>
        </div>
      )}

      {data && (
        <>
          <div className="flex items-center justify-between gap-4 px-5 pt-3">
            <div className="flex items-center gap-3">
              <motion.span key={cur.code} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 14 }}>
                <WeatherIcon kind={desc.icon} isDay={cur.isDay} className="h-12 w-12" />
              </motion.span>
              <div>
                <AnimatePresence mode="popLayout">
                  <motion.p
                    key={cur.temperature}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.4, ease: EASE }}
                    className="font-display text-5xl leading-none"
                  >
                    {Math.round(cur.temperature)}°
                  </motion.p>
                </AnimatePresence>
                <p className="mt-1 text-sm text-ink-2">{desc.label}</p>
              </div>
            </div>
            <dl className="grid grid-cols-1 gap-1 text-right font-mono text-[0.68rem] text-muted">
              <div>
                feels <span className="text-ink">{Math.round(cur.feelsLike)}°</span>
              </div>
              <div>
                humidity <span className="text-ink">{cur.humidity}%</span>
              </div>
              <div>
                wind <span className="text-ink">{Math.round(cur.wind)} km/h</span>
              </div>
            </dl>
          </div>

          <ol className="mt-5 grid grid-cols-7 border-y border-line">
            {data.days.map((d, i) => {
              const dd = describeCode(d.code)
              const date = new Date(d.date)
              return (
                <motion.li
                  key={d.date}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 + i * 0.05, duration: 0.5, ease: EASE }}
                  className={`flex flex-col items-center gap-1 py-3 ${i ? 'border-l border-line' : 'bg-paper-2'}`}
                  title={`${dd.label}${d.rain ? `, ${d.rain.toFixed(1)} mm rain` : ''}`}
                >
                  <span className="font-mono text-[0.58rem] uppercase text-muted">{i ? date.toLocaleDateString('en-IN', { weekday: 'short' }) : 'Today'}</span>
                  <WeatherIcon kind={dd.icon} className="h-5 w-5" />
                  <span className="text-xs">{Math.round(d.max)}°</span>
                  <span className="text-[0.65rem] text-muted">{Math.round(d.min)}°</span>
                  <span className={`font-mono text-[0.55rem] ${d.rain >= 1 ? 'text-[#4E7EA6]' : 'text-transparent'}`}>{Math.round(d.rain)}mm</span>
                </motion.li>
              )
            })}
          </ol>

          <div
            className={`mx-5 mt-4 rounded-xl px-3.5 py-2.5 text-sm ${
              advice.tone === 'warn' ? 'bg-clay/12 text-ink' : advice.tone === 'info' ? 'bg-wheat-light/50' : 'bg-sprout/20'
            }`}
          >
            <span className="mr-2 font-mono text-[0.6rem] uppercase tracking-wider text-muted">Field advisory</span>
            {advice.text}
          </div>

          <div className="flex items-center justify-between px-5 py-3 font-mono text-[0.62rem] text-muted">
            <span>Open-Meteo · updated {mins < 1 ? 'just now' : `${mins} min ago`}</span>
            <button onClick={() => load(true)} disabled={state === 'refreshing'} className="no-print underline decoration-line underline-offset-4 hover:text-ink disabled:opacity-50">
              {state === 'refreshing' ? 'refreshing…' : 'refresh'}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
