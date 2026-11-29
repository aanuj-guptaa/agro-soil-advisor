// Typical sowing and harvest windows in Punjab, per crop.
// Based on the general Punjab Agricultural University package-of-practices timings.
// `late` is the last date late sowing is still worthwhile (with lower yield).
// Dates are [month (1-12), day]. Windows may cross the new year (e.g. sugarcane harvest).
// These are broad guides: local advisories and the variety chosen can shift them by weeks.

export const CROP_CALENDAR = {
  Rice: { sow: [[6, 15], [7, 15]], late: [7, 31], harvest: [[10, 1], [11, 15]], days: [110, 145], note: 'Transplant nursery seedlings after mid-June' },
  Wheat: { sow: [[10, 25], [11, 20]], late: [12, 31], harvest: [[4, 1], [4, 30]], days: [145, 160], note: 'Best sown in the first half of November' },
  Maize: { sow: [[5, 25], [6, 30]], late: [7, 10], harvest: [[9, 1], [10, 15]], days: [95, 110], note: 'Kharif maize, sow with the first pre-monsoon showers' },
  Cotton: { sow: [[4, 15], [5, 15]], late: [5, 31], harvest: [[10, 1], [12, 15]], days: [165, 190], note: 'Picking runs in several rounds' },
  Sugarcane: { sow: [[2, 15], [3, 31]], harvest: [[11, 1], [3, 31]], days: [300, 360], note: 'Spring planting; autumn planting is Sep 20 to Oct 20' },
  Mustard: { sow: [[10, 1], [10, 31]], late: [11, 15], harvest: [[3, 1], [4, 10]], days: [140, 155], note: 'Raya / gobhi sarson' },
  Chickpea: { sow: [[10, 10], [11, 10]], late: [11, 25], harvest: [[3, 25], [4, 25]], days: [150, 165], note: 'Rainfed fields first, irrigated later in the window' },
  Moong: { sow: [[3, 20], [4, 15]], late: [4, 30], harvest: [[6, 1], [6, 30]], days: [60, 70], note: 'Summer moong after wheat harvest' },
  Potato: { sow: [[9, 25], [10, 25]], late: [11, 10], harvest: [[1, 1], [2, 28]], days: [90, 120], note: 'Main autumn crop' },
  Sunflower: { sow: [[1, 15], [2, 15]], harvest: [[5, 15], [6, 15]], days: [95, 120], note: 'Spring crop' },
  Lentil: { sow: [[10, 15], [11, 15]], late: [11, 30], harvest: [[3, 20], [4, 20]], days: [140, 150], note: '' },
  Barley: { sow: [[10, 15], [11, 15]], late: [11, 30], harvest: [[3, 25], [4, 25]], days: [130, 145], note: 'Tolerates lighter, saline soils' },
}

const DAY = 86400000
const at = (y, [m, d]) => new Date(y, m - 1, d)
const midnight = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate())

/** Concrete start/end dates of a [start, end] window that begins in year y. */
function windowIn(y, [s, e]) {
  const start = at(y, s)
  let end = at(y, e)
  if (end < start) end = at(y + 1, e)
  return { start, end }
}

export const fmt = (d, opts = {}) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', ...opts })
export const fmtRange = (a, b) => `${fmt(a)} – ${fmt(b, a.getFullYear() !== b.getFullYear() ? { year: 'numeric' } : {})}`

/**
 * Where today sits relative to a crop's sowing window.
 * status: 'open' (sow now), 'soon' (opens within 45 days), 'later', or null if no calendar.
 */
export function cropTiming(crop, today = new Date()) {
  const cal = CROP_CALENDAR[crop]
  if (!cal) return null
  const now = midnight(today)
  const y = now.getFullYear()

  // the sowing window that is open now (including late sowing), or the next one to open
  const windows = [y - 1, y, y + 1].map((yy) => {
    const w = windowIn(yy, cal.sow)
    let late = null
    if (cal.late) {
      late = at(w.end.getFullYear(), cal.late)
      if (late < w.end) late = at(w.end.getFullYear() + 1, cal.late)
    }
    return { ...w, late }
  })
  const sow = windows.find((w) => (w.late ?? w.end) >= now)
  const open = sow.start <= now && sow.end >= now
  const lateOpen = !open && sow.late && sow.start <= now
  const daysLeft = Math.round(((lateOpen ? sow.late : sow.end) - now) / DAY)
  const daysUntil = Math.round((sow.start - now) / DAY)

  // harvest that follows this sowing
  let harvest = windowIn(sow.start.getFullYear(), cal.harvest)
  if (harvest.start <= sow.start) harvest = windowIn(sow.start.getFullYear() + 1, cal.harvest)

  const plural = (n) => `${n} day${n === 1 ? '' : 's'}`
  const status = open ? 'open' : lateOpen ? 'late' : daysUntil <= 45 ? 'soon' : 'later'
  const headline = open
    ? `Sowing window is open, ${plural(daysLeft)} left`
    : lateOpen
      ? `Late sowing only, ${plural(daysLeft)} left`
      : `Sowing opens in ${plural(daysUntil)}`

  return { ...cal, sow, harvest, status, open, lateOpen, daysLeft, daysUntil, headline }
}

/** Fraction of the calendar year (0..1) for a date, for drawing timelines. */
export const yearFrac = (d) => {
  const start = new Date(d.getFullYear(), 0, 1)
  const len = new Date(d.getFullYear() + 1, 0, 1) - start
  return (d - start) / len
}
