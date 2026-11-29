// Live weather from Open-Meteo (free, no API key).
// Returns current temperature and humidity plus total rainfall over the last 30 days.
// If the request fails or times out, the caller falls back to manual entry
// (graceful degradation, SRS 2.2.4.4).

const cache = new Map()

export async function fetchWeather({ lat, lon }, { timeoutMs = 7000 } = {}) {
  const key = `${lat},${lon}`
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < 15 * 60 * 1000) return hit.data

  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,relative_humidity_2m&daily=precipitation_sum` +
    `&past_days=30&forecast_days=1&timezone=Asia%2FKolkata`

  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(url, { signal: ctrl.signal })
    if (!res.ok) throw new Error(`Weather service returned ${res.status}`)
    const json = await res.json()
    const rain = (json.daily?.precipitation_sum ?? []).slice(0, 30).reduce((s, v) => s + (v ?? 0), 0)
    const data = {
      temperature: Math.round(json.current.temperature_2m * 10) / 10,
      humidity: Math.round(json.current.relative_humidity_2m),
      rainfall: Math.round(rain),
      observedAt: json.current.time,
      source: 'Open-Meteo',
    }
    cache.set(key, { at: Date.now(), data })
    return data
  } finally {
    clearTimeout(timer)
  }
}

// Live conditions + 7-day forecast for the results page. Cached for 10 minutes.
const fcCache = new Map()

export async function fetchForecast({ lat, lon }, { timeoutMs = 7000, fresh = false } = {}) {
  const key = `${lat},${lon}`
  const hit = fcCache.get(key)
  if (!fresh && hit && Date.now() - hit.at < 10 * 60 * 1000) return hit.data

  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,is_day` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max` +
    `&forecast_days=7&timezone=Asia%2FKolkata`

  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(url, { signal: ctrl.signal })
    if (!res.ok) throw new Error(`Weather service returned ${res.status}`)
    const j = await res.json()
    const c = j.current
    const data = {
      current: {
        temperature: c.temperature_2m,
        feelsLike: c.apparent_temperature,
        humidity: c.relative_humidity_2m,
        precipitation: c.precipitation,
        wind: c.wind_speed_10m,
        code: c.weather_code,
        isDay: !!c.is_day,
        time: c.time,
      },
      days: j.daily.time.map((t, i) => ({
        date: t,
        code: j.daily.weather_code[i],
        max: j.daily.temperature_2m_max[i],
        min: j.daily.temperature_2m_min[i],
        rain: j.daily.precipitation_sum[i] ?? 0,
        rainChance: j.daily.precipitation_probability_max[i] ?? null,
      })),
      fetchedAt: Date.now(),
    }
    fcCache.set(key, { at: Date.now(), data })
    return data
  } finally {
    clearTimeout(timer)
  }
}

/** WMO weather code → short label + icon kind. */
export function describeCode(code) {
  if (code === 0) return { label: 'Clear', icon: 'sun' }
  if (code <= 2) return { label: 'Partly cloudy', icon: 'partly' }
  if (code === 3) return { label: 'Overcast', icon: 'cloud' }
  if (code <= 48) return { label: 'Fog', icon: 'fog' }
  if (code <= 57) return { label: 'Drizzle', icon: 'rain' }
  if (code <= 67) return { label: 'Rain', icon: 'rain' }
  if (code <= 77) return { label: 'Snow', icon: 'snow' }
  if (code <= 82) return { label: 'Showers', icon: 'rain' }
  if (code <= 86) return { label: 'Snow showers', icon: 'snow' }
  return { label: 'Thunderstorm', icon: 'storm' }
}

/** One plain-language field advisory from the 7-day forecast. */
export function fieldAdvice(days) {
  const wd = (d) => new Date(d.date).toLocaleDateString('en-IN', { weekday: 'long' })
  const heavy = days.find((d) => d.rain >= 20)
  if (heavy) return { tone: 'warn', text: `Heavy rain (${Math.round(heavy.rain)} mm) expected on ${wd(heavy)}. Avoid sowing, spraying or fertilising just before it.` }
  const frost = days.find((d) => d.min <= 3)
  if (frost) return { tone: 'warn', text: `Frost risk on ${wd(frost)} (low of ${Math.round(frost.min)}°C). Protect young seedlings and irrigate lightly the evening before.` }
  const heat = days.find((d) => d.max >= 42)
  if (heat) return { tone: 'warn', text: `Heat stress likely on ${wd(heat)} (${Math.round(heat.max)}°C). Irrigate in the early morning or evening.` }
  const wet = days.filter((d) => d.rain >= 2).length
  if (wet >= 3) return { tone: 'info', text: `Showers on ${wet} of the next 7 days. Plan field work for the dry spells.` }
  return { tone: 'ok', text: 'No severe weather in the next 7 days. Conditions suit field work.' }
}
