import { motion, useInView } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Arrow } from '../components/Nav'
import { CountUp, EASE, Magnetic, MaskLines, Reveal, ScrollInk } from '../components/Motion'
import Pipeline from '../components/Pipeline'
import PunjabMap from '../components/PunjabMap'
import SoilScene from '../components/SoilScene'
import { BandBar, SoilGauge } from '../components/SoilGauge'
import { DATASET, MENTORS, NEEDS, PROJECT, TEAM } from '../data/project'
import { modelInfo } from '../lib/engine'
import { DISTRICTS, ZONES } from '../data/regions'
import { DEMO_SECONDARY, SOIL_FIELDS } from '../data/soil'
import { useScrollTo } from '../lib/scroll'

function SectionHead({ index, label, title, children, className = '' }) {
  return (
    <div className={`grid gap-6 md:grid-cols-12 ${className}`}>
      <div className="md:col-span-3">
        <Reveal>
          <span className="eyebrow flex items-center gap-3 text-muted">
            <span className="text-ink">{index}</span>
            <span className="h-px w-8 bg-line" />
            {label}
          </span>
        </Reveal>
      </div>
      <div className="md:col-span-9">
        <h2 className="text-[2.4rem] leading-[1.02] md:text-[3.8rem]">
          <MaskLines lines={title} inView />
        </h2>
        {children && (
          <Reveal delay={0.2}>
            <div className="mt-6 max-w-2xl text-lg leading-relaxed text-ink-2">{children}</div>
          </Reveal>
        )}
      </div>
    </div>
  )
}

function Hero() {
  const scrollTo = useScrollTo()
  return (
    <section className="relative overflow-hidden pt-[104px] md:pt-[120px]">
      <div className="mx-auto grid max-w-[1320px] items-center gap-12 px-5 pb-16 md:px-10 lg:grid-cols-12 lg:gap-6 lg:pb-24">
        <div className="lg:col-span-6 xl:col-span-6">
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.1 }}
            className="eyebrow flex flex-wrap items-center gap-x-3 gap-y-1 text-muted"
          >
            <span className="rounded-full border border-line px-2.5 py-1 text-ink">Capstone · {PROJECT.cpg}</span>
            <span>TIET, Patiala</span>
          </motion.p>

          <h1 className="mt-7 text-[3.3rem] leading-[0.95] sm:text-[4.4rem] lg:text-[5.2rem] xl:text-[6rem]">
            <MaskLines
              delay={0.2}
              lines={[
                'Read the soil',
                <>
                  before you <em className="font-light text-leaf" style={{ fontVariationSettings: '"SOFT" 100, "opsz" 144' }}>sow.</em>
                </>,
              ]}
            />
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.75, ease: EASE }}
            className="mt-7 max-w-[30rem] text-lg leading-relaxed text-ink-2 md:text-xl"
          >
            Agro Soil Advisor turns a soil test, live weather and your district’s agro-climatic zone into a short, ranked
            list of crops that suit your field. Built for Punjab, one district at a time.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.9, ease: EASE }}
            className="mt-9 flex flex-wrap items-center gap-4"
          >
            <Magnetic>
              <Link
                to="/advisor"
                className="group inline-flex items-center gap-3 rounded-full bg-ink py-4 pr-4 pl-7 text-paper transition-colors hover:bg-leaf"
              >
                Get a recommendation
                <span className="grid h-8 w-8 place-items-center rounded-full bg-paper/10 transition-transform duration-500 group-hover:rotate-[-45deg]">
                  <Arrow />
                </span>
              </Link>
            </Magnetic>
            <button
              onClick={() => scrollTo('#method')}
              className="group inline-flex items-center gap-2 px-2 py-4 text-ink-2 hover:text-ink"
            >
              <span className="border-b border-ink/30 pb-0.5 transition-colors group-hover:border-ink">See how it works</span>
            </button>
          </motion.div>
        </div>

        <div className="relative lg:col-span-6 lg:pl-6 xl:pl-14">
          <SoilScene />
        </div>
      </div>

      <div className="mx-auto max-w-[1320px] px-5 pb-4 md:px-10 md:pb-6">
        <Reveal>
          <p className="max-w-[60rem] font-display text-[1.65rem] leading-[1.3] text-ink-2 md:text-[2.3rem]">
            Built for <Figure n={DISTRICTS.length} /> districts across <Figure n={3} /> agro-climatic zones. You give it{' '}
            <Figure n={7} /> readings from your soil card and the sky, and it hands back <Figure n={5} /> crops, best first.
          </p>
        </Reveal>
      </div>
    </section>
  )
}

/** A number set inside running text, counted up when it scrolls in. */
function Figure({ n }) {
  const ref = useRef(null)
  const seen = useInView(ref, { once: true, amount: 0.5 })
  return (
    <span ref={ref} className="relative inline-block text-leaf">
      <CountUp to={n} duration={1.4} />
      <svg viewBox="0 0 60 8" preserveAspectRatio="none" className="absolute -bottom-1.5 left-[-6%] h-2.5 w-[112%] text-wheat" aria-hidden="true">
        <motion.path
          d="M1 5 C 14 2, 30 7, 44 3.5 S 56 4, 59 3"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          initial={{ pathLength: 0 }}
          animate={seen ? { pathLength: 1 } : {}}
          transition={{ duration: 0.9, delay: 0.6, ease: EASE }}
        />
      </svg>
    </span>
  )
}

/** Small line drawings for the three problems; they draw themselves in on scroll. */
function NeedSketch({ kind }) {
  const draw = (delay = 0) => ({
    initial: { pathLength: 0 },
    whileInView: { pathLength: 1 },
    viewport: { once: true, amount: 0.8 },
    transition: { duration: 1.4, delay, ease: EASE },
  })
  const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' }
  return (
    <svg viewBox="0 0 120 80" className="h-20 w-[7.5rem] text-ink" aria-hidden="true">
      {kind === 0 && (
        <>
          {/* tipped scale: N P K pan heavy, the other light */}
          <motion.path {...stroke} {...draw()} d="M60 10 V68 M44 70 H76" />
          <motion.path {...stroke} {...draw(0.2)} d="M22 22 L98 36" />
          <motion.path {...stroke} {...draw(0.4)} d="M22 22 L12 44 H34 Z M98 36 L88 56 H110 Z" />
          <motion.circle cx="60" cy="10" r="3" fill="#D8A23E" initial={{ scale: 0 }} whileInView={{ scale: 1 }} viewport={{ once: true }} transition={{ delay: 0.9 }} />
          <text x="99" y="52" textAnchor="middle" fontSize="9" fontFamily="IBM Plex Mono" fill="#B4623F">NPK</text>
        </>
      )}
      {kind === 1 && (
        <>
          {/* well with the water line dropping */}
          <motion.path {...stroke} {...draw()} d="M34 12 V70 H86 V12" />
          <motion.path {...stroke} {...draw(0.3)} d="M28 12 H92" />
          {[30, 42].map((y, k) => (
            <motion.path key={y} d={`M38 ${y} H82`} fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.2" strokeDasharray="3 4" {...draw(0.5 + k * 0.1)} />
          ))}
          <motion.path
            d="M38 58 C 48 55, 56 61, 66 58 S 78 56, 82 58"
            fill="none"
            stroke="#5C8FB8"
            strokeWidth="2"
            strokeLinecap="round"
            initial={{ y: -28, opacity: 0 }}
            whileInView={{ y: 0, opacity: 1 }}
            viewport={{ once: true, amount: 0.8 }}
            transition={{ duration: 2, delay: 0.6, ease: EASE }}
          />
          <motion.path {...stroke} stroke="#B4623F" {...draw(1.2)} d="M100 26 V54 M95 48 L100 54 L105 48" />
        </>
      )}
      {kind === 2 && (
        <>
          {/* one message, copied to every field */}
          <motion.path {...stroke} {...draw()} d="M8 14 H46 V36 H24 L16 44 V36 H8 Z" />
          <motion.path {...stroke} strokeOpacity="0.45" {...draw(0.2)} d="M15 22 H39 M15 28 H32" />
          {[0, 1, 2].map((k) => (
            <g key={k}>
              <motion.path {...stroke} strokeOpacity="0.5" strokeDasharray="2 4" {...draw(0.5 + k * 0.15)} d={`M50 26 C 66 26, 70 ${22 + k * 20}, 82 ${22 + k * 20}`} />
              <motion.rect
                x="86"
                y={14 + k * 20}
                width="26"
                height="15"
                rx="2"
                {...stroke}
                {...draw(0.8 + k * 0.15)}
              />
              <motion.path {...stroke} strokeOpacity="0.4" {...draw(1 + k * 0.15)} d={`M90 ${20 + k * 20} H107 M90 ${24 + k * 20} H101`} />
            </g>
          ))}
        </>
      )}
    </svg>
  )
}

function Problem() {
  return (
    <section id="problem" className="mx-auto max-w-[1320px] px-5 py-24 md:px-10 md:py-36">
      <div className="grid gap-6 md:grid-cols-12">
        <div className="md:col-span-3">
          <Reveal>
            <span className="eyebrow flex items-center gap-3 text-muted">
              <span className="text-ink">01</span>
              <span className="h-px w-8 bg-line" />
              The problem
            </span>
          </Reveal>
        </div>
        <div className="md:col-span-9">
          <ScrollInk
            className="font-display text-[1.9rem] leading-[1.18] tracking-[-0.015em] md:text-[3rem]"
            text="Most fields in Punjab are planted by habit, wheat after paddy and paddy after wheat, not by what the soil underneath can actually carry. The knowledge to do better exists. It just never reaches the field in a form a farmer can use on a Tuesday morning."
          />
        </div>
      </div>

      <div className="mt-20 grid gap-x-14 gap-y-16 md:mt-28 md:grid-cols-3">
        {NEEDS.map((n, i) => (
          <Reveal key={n.no} delay={i * 0.12} className={i === 1 ? 'md:mt-20' : i === 2 ? 'md:mt-40' : ''}>
            <NeedSketch kind={i} />
            <h3 className="mt-6 text-[1.7rem] leading-tight md:text-[2rem]">{n.title}</h3>
            <p className="mt-4 max-w-[26rem] leading-relaxed text-ink-2">{n.body}</p>
          </Reveal>
        ))}
      </div>
    </section>
  )
}

function Zones() {
  const [zone, setZone] = useState('central')
  const z = ZONES[zone]
  const count = DISTRICTS.filter((d) => d.zone === zone).length
  return (
    <section id="zones" className="bg-paper-2 py-24 md:py-36">
      <div className="mx-auto max-w-[1320px] px-5 md:px-10">
        <SectionHead index="02" label="Agro-climatic zones" title={['One state,', 'three different farms.']}>
          Punjab isn’t one homogeneous field. The advisor places every district in one of three agro-climatic zones, so
          identical soil readings can still lead to different advice.
        </SectionHead>

        <div className="mt-16 grid items-start gap-12 lg:grid-cols-12">
          <Reveal className="lg:col-span-7">
            <div className="rounded-[28px] border border-line bg-paper p-6 md:p-10">
              <PunjabMap focusZone={zone} />
            </div>
          </Reveal>

          <div className="lg:col-span-5">
            <div role="tablist" aria-label="Agro-climatic zones" className="flex gap-2">
              {Object.values(ZONES).map((zz) => (
                <button
                  key={zz.id}
                  role="tab"
                  aria-selected={zone === zz.id}
                  onClick={() => setZone(zz.id)}
                  className={`relative flex-1 rounded-full border px-3 py-2.5 text-sm transition-colors ${
                    zone === zz.id ? 'border-ink text-paper' : 'border-line text-ink-2 hover:border-ink/40'
                  }`}
                >
                  {zone === zz.id && (
                    <motion.span layoutId="zone-pill" className="absolute inset-0 rounded-full bg-ink" transition={{ duration: 0.5, ease: EASE }} />
                  )}
                  <span className="relative">{zz.short}</span>
                </button>
              ))}
            </div>

            <motion.div
              key={zone}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: EASE }}
              className="mt-8"
            >
              <div className="flex items-center gap-3">
                <span className="h-4 w-4 rounded" style={{ background: z.hex }} />
                <span className="eyebrow text-muted">{count} districts</span>
              </div>
              <h3 className="mt-4 text-4xl md:text-5xl">{z.name}</h3>
              <p className="mt-4 text-lg leading-relaxed text-ink-2">{z.blurb}</p>

              <dl className="mt-8 divide-y divide-line border-y border-line">
                {[
                  ['Rainfall', z.rainfall],
                  ['Soils', z.soil],
                  ['Climate', z.climate],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-6 py-3.5">
                    <dt className="font-mono text-xs uppercase tracking-wider text-muted">{k}</dt>
                    <dd className="text-right">{v}</dd>
                  </div>
                ))}
              </dl>

              <p className="mt-6 eyebrow text-muted">Commonly grown</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {z.crops.map((c, i) => (
                  <motion.span
                    key={c}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.2 + i * 0.06 }}
                    className="rounded-full border border-line bg-paper px-3.5 py-1.5 text-sm"
                  >
                    {c}
                  </motion.span>
                ))}
              </div>
              <p className="mt-6 text-xs text-muted">Rainfall and soil figures are indicative ranges for orientation.</p>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  )
}

function Method() {
  return (
    <section id="method" className="mx-auto max-w-[1320px] px-5 py-24 md:px-10 md:py-36">
      <SectionHead index="03" label="How it works" title={['From a soil card', 'to a shortlist.']}>
        Five steps, the same every time. Each one is a separate module, so the model can be retrained without touching
        the interface.
      </SectionHead>
      <div className="mt-10 md:mt-16">
        <Pipeline />
      </div>
    </section>
  )
}

function SoilHealth() {
  const [vals, setVals] = useState(() => Object.fromEntries(SOIL_FIELDS.map((f) => [f.key, f.default])))
  return (
    <section id="soil" className="bg-ink py-24 text-paper md:py-36">
      <div className="mx-auto max-w-[1320px] px-5 md:px-10">
        <div className="grid gap-6 md:grid-cols-12">
          <div className="md:col-span-3">
            <Reveal>
              <span className="eyebrow flex items-center gap-3 text-paper/50">
                <span className="text-paper">04</span>
                <span className="h-px w-8 bg-paper/20" />
                Soil health
              </span>
            </Reveal>
          </div>
          <div className="md:col-span-9">
            <h2 className="text-[2.4rem] leading-[1.02] md:text-[3.8rem]">
              <MaskLines lines={['Numbers, translated', 'into plain words.']} inView />
            </h2>
            <Reveal delay={0.2}>
              <p className="mt-6 max-w-2xl text-lg leading-relaxed text-paper/70">
                A soil card full of figures helps no one at a glance. Every reading is placed on a simple scale, Low,
                Medium, Good or High, so you can see what your field is missing. Drag the sliders.
              </p>
            </Reveal>
          </div>
        </div>

        <div className="mt-16 grid gap-10 lg:grid-cols-12">
          <Reveal className="lg:col-span-5">
            <div className="space-y-7 rounded-[28px] border border-paper/10 bg-paper/[0.04] p-7 md:p-9">
              {SOIL_FIELDS.map((f) => {
                const fill = ((vals[f.key] - f.min) / (f.max - f.min)) * 100
                return (
                  <label key={f.key} className="block">
                    <span className="flex items-baseline justify-between">
                      <span className="text-paper/80">{f.label}</span>
                      <span className="font-mono text-sm">{Number(vals[f.key]).toFixed(f.key === 'ph' ? 1 : 0)}</span>
                    </span>
                    <input
                      type="range"
                      className="soil-range mt-1 [&::-webkit-slider-thumb]:!border-wheat [&::-webkit-slider-thumb]:!bg-ink"
                      min={f.min}
                      max={f.max}
                      step={f.step}
                      value={vals[f.key]}
                      onChange={(e) => setVals((v) => ({ ...v, [f.key]: Number(e.target.value) }))}
                      style={{
                        '--fill': `${fill}%`,
                        '--color-ink': '#D8A23E',
                        '--color-paper-3': 'rgba(243,238,227,.15)',
                      }}
                    />
                  </label>
                )
              })}
              <p className="border-t border-paper/10 pt-5 text-xs leading-relaxed text-paper/45">
                Concept from the Soil Health Dashboard design. Band thresholds are placeholders until the final dataset is
                chosen.
              </p>
            </div>
          </Reveal>

          <div className="text-ink lg:col-span-7">
            <div className="grid grid-cols-2 gap-3 md:gap-4">
              {SOIL_FIELDS.map((f, i) => (
                <Reveal key={f.key} delay={i * 0.08}>
                  <SoilGauge
                    label={f.label}
                    symbol={f.symbol}
                    value={vals[f.key]}
                    min={f.min}
                    max={f.max}
                    bands={f.bands}
                    bandLabels={f.bandLabels}
                    decimals={f.key === 'ph' ? 1 : 0}
                  />
                </Reveal>
              ))}
            </div>
            <Reveal delay={0.3}>
              <div className="mt-4 space-y-5 rounded-2xl border border-line bg-paper p-5">
                {DEMO_SECONDARY.map((s) => (
                  <BandBar key={s.key} label={s.label} value={s.value} max={s.max} bands={s.bands} unit={s.unit} />
                ))}
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  )
}

function useModelMeta() {
  const [meta, setMeta] = useState(null)
  useEffect(() => {
    let live = true
    modelInfo().then((m) => live && setMeta(m))
    return () => {
      live = false
    }
  }, [])
  return meta
}

const pct = (v, d = 1) => (v == null ? '—' : `${(v * 100).toFixed(d)}%`)

function Model() {
  const meta = useModelMeta()
  const rows = meta?.comparison ?? []
  const dep = meta?.deployed
  const stats = [
    { label: 'Accuracy', value: dep?.test_accuracy, hint: 'Held-out test set, 1,800 rows' },
    { label: 'Top-3 accuracy', value: dep?.test_top3, hint: 'Right crop in the shortlist' },
    { label: 'Macro F1', value: dep?.test_f1_macro, hint: 'Averaged over all 12 crops' },
    { label: '5-fold CV', value: dep?.cv_accuracy, hint: 'Accuracy on the training split' },
  ]
  const lo = 0.6

  return (
    <section id="model" className="mx-auto max-w-[1320px] px-5 py-24 md:px-10 md:py-36">
      <SectionHead index="05" label="Model and data" title={['A forest of', 'small decisions.']}>
        We trained seven algorithms on the same 12,000 rows and compared them with 5-fold cross-validation. Random
        Forest came out on top, and a compact 40-tree version of it now runs right here in your browser.
      </SectionHead>

      <div className="mt-16 grid gap-12 lg:grid-cols-12">
        <Reveal className="min-w-0 lg:col-span-7">
          <div className="flex items-baseline justify-between border-b border-ink pb-3 font-mono text-[0.68rem] uppercase tracking-wider text-muted">
            <span>Algorithm</span>
            <span>Accuracy · top-3</span>
          </div>
          <ol>
            {(rows.length ? rows : Array.from({ length: 7 }, (_, i) => ({ model: `row${i}` }))).map((a, r) => (
              <motion.li
                key={a.model}
                initial={{ opacity: 0, x: -12 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: r * 0.07, duration: 0.6, ease: EASE }}
                className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-2 border-b border-line py-4"
              >
                <span className="flex items-baseline gap-3">
                  <span className={a.cv_accuracy ? 'font-medium' : 'shimmer block h-4 w-40 rounded'}>{a.cv_accuracy ? a.model : ''}</span>
                  {r === 0 && a.cv_accuracy && <span className="font-mono text-[0.62rem] text-leaf">deployed</span>}
                </span>
                <span className="font-mono text-sm tabular-nums">
                  {pct(a.cv_accuracy)} <span className="text-muted">· {pct(a.cv_top3)}</span>
                </span>
                <span className="col-span-2 h-1 overflow-hidden rounded-full bg-paper-3">
                  <motion.span
                    className={`block h-full rounded-full ${r === 0 ? 'bg-leaf' : 'bg-ink/50'}`}
                    initial={{ width: 0 }}
                    whileInView={{ width: a.cv_accuracy ? `${((a.cv_accuracy - lo) / (1 - lo)) * 100}%` : 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.2 + r * 0.07, duration: 1, ease: EASE }}
                  />
                </span>
              </motion.li>
            ))}
          </ol>
          <p className="mt-3 text-xs text-muted">
            5-fold cross-validation on 10,200 training rows. Bars start at 60%. Top-3 means the right crop was in the
            model&rsquo;s first three suggestions.
          </p>
        </Reveal>

        <div className="grid min-w-0 content-start gap-12 lg:col-span-5">
          <Reveal delay={0.1}>
            <div className="flex items-baseline justify-between border-b border-ink pb-3">
              <span className="eyebrow text-muted">Deployed model</span>
              <span className="font-mono text-[0.62rem] text-muted">{dep ? `${dep.trees} trees · depth ${dep.max_depth}` : ''}</span>
            </div>
            <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-7">
              {stats.map((s) => (
                <div key={s.label}>
                  <dt className="text-sm text-ink-2">{s.label}</dt>
                  <dd className="mt-1 font-display text-4xl">{pct(s.value)}</dd>
                  <dd className="font-mono text-[0.65rem] text-muted">{s.hint}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
          <Reveal delay={0.2}>
            <div className="flex items-baseline justify-between border-b border-ink pb-3">
              <span className="eyebrow text-muted">Dataset</span>
              <span className="font-mono text-[0.62rem] text-muted">{DATASET.source}</span>
            </div>
            <p className="mt-5 font-display text-2xl">{DATASET.name}</p>
            <p className="mt-2 text-sm text-ink-2">{DATASET.note}</p>
            <div className="mt-3 flex gap-6 font-mono text-xs text-muted">
              <span>rows: {DATASET.rows}</span>
              <span>crop classes: {DATASET.crops}</span>
            </div>
            <p className="mt-4 font-mono text-[0.7rem] leading-relaxed text-muted">{DATASET.features.join(' · ')}</p>
          </Reveal>
        </div>
      </div>
    </section>
  )
}

function Team() {
  return (
    <section id="team" className="border-t border-line bg-paper-2 py-24 md:py-36">
      <div className="mx-auto max-w-[1320px] px-5 md:px-10">
        <SectionHead index="06" label="Team" title={['Five students,', 'one stubborn question.']}>
          Third-year Computer Engineering students at TIET, Patiala, mentored by the Computer Science and Engineering
          Department.
        </SectionHead>

        <div className="mt-16 grid gap-12 md:mt-24 lg:grid-cols-12">
          <Reveal className="lg:col-span-4">
            <span className="eyebrow text-muted">Guided by</span>
            <div className="mt-6 space-y-7">
              {MENTORS.map((m) => (
                <div key={m.name}>
                  <p className="font-display text-[1.9rem] leading-tight">{m.name}</p>
                  <p className="mt-1 text-ink-2">
                    {m.title}, {m.role.toLowerCase()}
                  </p>
                </div>
              ))}
            </div>
            <p className="mt-7 max-w-xs text-sm leading-relaxed text-muted">
              Computer Science and Engineering Department, Thapar Institute of Engineering and Technology, Patiala
            </p>
          </Reveal>

          <ul className="lg:col-span-8">
            {TEAM.map((m, i) => (
              <Reveal
                as="li"
                key={m.roll}
                delay={i * 0.06}
                className="group grid grid-cols-[1fr_auto] items-baseline gap-x-6 gap-y-1 border-t border-ink/15 py-6 last:border-b md:grid-cols-[minmax(0,15rem)_1fr_auto]"
              >
                <span className="font-display text-[1.65rem] leading-tight transition-transform duration-500 ease-[var(--ease-out-soft)] group-hover:translate-x-2">
                  {m.name}
                </span>
                <span className="order-3 col-span-2 text-ink-2 md:order-none md:col-span-1">{m.role}</span>
                <span className="text-right font-mono text-[0.68rem] text-muted">
                  <span className="text-ink transition-colors group-hover:text-leaf">{m.area}</span>
                  <span className="block">{m.roll}</span>
                </span>
              </Reveal>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

function Closing() {
  return (
    <section className="relative overflow-hidden">
      <div className="mx-auto max-w-[1320px] px-5 py-28 text-center md:px-10 md:py-40">
        <Reveal>
          <span className="eyebrow text-muted">Try it on your own field</span>
        </Reveal>
        <h2 className="mx-auto mt-6 max-w-4xl text-[2.8rem] leading-[0.98] md:text-[5.4rem]">
          <MaskLines lines={['Three steps.', 'About a minute.']} inView />
        </h2>
        <Reveal delay={0.25}>
          <div className="mt-12 flex justify-center">
            <Magnetic strength={0.35}>
              <Link
                to="/advisor"
                className="group inline-flex items-center gap-3 rounded-full bg-ink py-5 pr-5 pl-9 text-lg text-paper transition-colors hover:bg-leaf"
              >
                Open the advisor
                <span className="grid h-9 w-9 place-items-center rounded-full bg-paper/10 transition-transform duration-500 group-hover:rotate-[-45deg]">
                  <Arrow />
                </span>
              </Link>
            </Magnetic>
          </div>
        </Reveal>
      </div>
    </section>
  )
}

export default function Home() {
  const { hash } = useLocation()
  const scrollTo = useScrollTo()
  useEffect(() => {
    if (!hash) return
    const t = setTimeout(() => scrollTo(hash, { immediate: false }), 150)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hash])

  return (
    <main>
      <Hero />
      <Problem />
      <Zones />
      <Method />
      <SoilHealth />
      <Model />
      <Team />
      <Closing />
    </main>
  )
}
