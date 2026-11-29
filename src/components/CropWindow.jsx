import { motion } from 'framer-motion'
import { cropTiming, fmt, fmtRange } from '../data/calendar'
import { EASE } from './Motion'

const STATUS_STYLE = {
  open: 'bg-sprout text-ink',
  late: 'bg-clay text-paper',
  soon: 'bg-wheat text-ink',
  later: 'bg-paper/15 text-paper',
}
const STATUS_STYLE_LIGHT = {
  open: 'bg-leaf text-paper',
  late: 'bg-clay/80 text-paper',
  soon: 'bg-wheat-light text-ink',
  later: 'bg-paper-3 text-ink-2',
}

const firstOfMonth = (d) => new Date(d.getFullYear(), d.getMonth(), 1)
const addMonths = (d, n) => new Date(d.getFullYear(), d.getMonth() + n, 1)

/** Month strip from today (or sowing, if earlier) to harvest, with sow / grow / harvest bands and a "today" pin. */
function Timeline({ t, today }) {
  const from = firstOfMonth(t.sow.start < today ? t.sow.start : today)
  const to = addMonths(t.harvest.end, 1)
  const span = to - from
  const x = (d) => `${Math.max(0, Math.min(100, ((d - from) / span) * 100))}%`
  const w = (a, b) => `${Math.max(0.6, ((b - a) / span) * 100)}%`

  const months = []
  for (let m = from; m < to; m = addMonths(m, 1)) months.push(m)
  const every = months.length > 14 ? 2 : 1

  const bands = [
    { a: t.sow.start, b: t.sow.end, cls: 'bg-sprout', label: 'Sow' },
    ...(t.sow.late ? [{ a: t.sow.end, b: t.sow.late, cls: 'bg-clay/70', label: 'Late' }] : []),
    { a: t.sow.late ?? t.sow.end, b: t.harvest.start, cls: 'bg-paper/25', label: 'Growing' },
    { a: t.harvest.start, b: t.harvest.end, cls: 'bg-wheat', label: 'Harvest' },
  ]

  return (
    <div className="mt-5">
      <div className="relative h-3 rounded-full bg-paper/10">
        {bands.map((b, i) => (
          <motion.span
            key={b.label}
            className={`absolute inset-y-0 ${b.cls} ${i === 0 ? 'rounded-l-full' : ''} ${i === bands.length - 1 ? 'rounded-r-full' : ''}`}
            style={{ left: x(b.a), width: w(b.a, b.b), originX: 0 }}
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.6, delay: 0.5 + i * 0.2, ease: EASE }}
          />
        ))}
        <motion.span
          className="absolute -top-1.5 h-6 w-0.5 rounded bg-paper"
          style={{ left: x(today) }}
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.3 }}
        >
          <span className="absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap font-mono text-[0.58rem] uppercase tracking-wider text-paper/70">
            Today
          </span>
        </motion.span>
      </div>
      <div className="relative mt-2 h-4">
        {months.map((m, i) =>
          i % every ? null : (
            <span
              key={m.toISOString()}
              className={`absolute font-mono text-[0.58rem] text-paper/45 ${(i / every) % 2 ? 'hidden sm:block' : ''}`}
              style={{ left: x(m) }}
            >
              {m.toLocaleDateString('en-IN', { month: 'short' })}
              {m.getMonth() === 0 && ` ’${String(m.getFullYear()).slice(2)}`}
            </span>
          ),
        )}
      </div>
    </div>
  )
}

/** Full "when to grow" block for the top recommendation (sits on the dark card). */
export function CropWindow({ crop, today = new Date() }) {
  const t = cropTiming(crop, today)
  if (!t) return null
  return (
    <div className="relative mt-8 border-t border-paper/15 pt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="eyebrow text-paper/50">When to grow it</span>
        <span className={`rounded-full px-3 py-1 font-mono text-[0.65rem] ${STATUS_STYLE[t.status]}`}>{t.headline}</span>
      </div>

      <dl className="mt-5 grid gap-5 sm:grid-cols-3">
        <div>
          <dt className="flex items-center gap-2 font-mono text-[0.62rem] uppercase tracking-wider text-paper/50">
            <span className="h-2 w-2 rounded-sm bg-sprout" /> Sowing
          </dt>
          <dd className="mt-1 font-display text-2xl">{fmtRange(t.sow.start, t.sow.end)}</dd>
          {t.sow.late && <dd className="mt-0.5 text-xs text-paper/50">late sowing until {fmt(t.sow.late)}</dd>}
        </div>
        <div>
          <dt className="flex items-center gap-2 font-mono text-[0.62rem] uppercase tracking-wider text-paper/50">
            <span className="h-2 w-2 rounded-sm bg-wheat" /> Harvest
          </dt>
          <dd className="mt-1 font-display text-2xl">{fmtRange(t.harvest.start, t.harvest.end)}</dd>
        </div>
        <div>
          <dt className="font-mono text-[0.62rem] uppercase tracking-wider text-paper/50">In the field</dt>
          <dd className="mt-1 font-display text-2xl">
            {t.days[0]}–{t.days[1]} <span className="font-mono text-xs text-paper/50">days</span>
          </dd>
        </div>
      </dl>

      <Timeline t={t} today={today} />

      <p className="mt-4 text-sm text-paper/60">
        {t.open
          ? `Sow by ${fmt(t.sow.end)} for a harvest around ${t.harvest.start.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}.`
          : t.lateOpen
            ? `The best window closed on ${fmt(t.sow.end)}. You can still sow until ${fmt(t.sow.late)} with a late variety, but expect a lower yield.`
            : `Next sowing season starts ${fmt(t.sow.start, { year: 'numeric' })}.`}
        {t.note && ` ${t.note}.`} Typical Punjab timings; check your local advisory for your variety.
      </p>
    </div>
  )
}

/** One-line version for the runner-up crops. */
export function CropWindowLine({ crop, today = new Date() }) {
  const t = cropTiming(crop, today)
  if (!t) return null
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
      <span className={`rounded-full px-2.5 py-0.5 font-mono text-[0.62rem] ${STATUS_STYLE_LIGHT[t.status]}`}>
        {t.open ? `Sow now · ${t.daysLeft}d left` : t.lateOpen ? `Late sowing · ${t.daysLeft}d left` : `Opens in ${t.daysUntil}d`}
      </span>
      <span className="text-ink-2">
        Sow {fmtRange(t.sow.start, t.sow.end)} <span className="text-muted">·</span> Harvest {fmtRange(t.harvest.start, t.harvest.end)}
      </span>
    </div>
  )
}
