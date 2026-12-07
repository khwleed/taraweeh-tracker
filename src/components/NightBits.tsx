import { Link } from '@tanstack/react-router'
import { formatDate } from '../lib/dates'
import { formatRange, juzOf, pageOf, surahsInRange } from '../lib/quran'
import { passagesInRange, SURAH_OVERVIEWS } from '../lib/quran/summaries'
import type { NightView } from '../lib/view'
import { Badge, cx } from './ui'

export function rangeLabel(x: NightView): string {
  return x.end === null ? 'No recitation' : formatRange(x.start, x.end)
}

export function juzLabel(start: number, end: number) {
  const a = juzOf(start)
  const b = juzOf(end)
  return a === b ? `Juz ${a}` : `Juz ${a}–${b}`
}

export function pageLabel(start: number, end: number) {
  const a = pageOf(start)
  const b = pageOf(end)
  return a === b ? `Page ${a}` : `Pages ${a}–${b}`
}

const STATE_BADGE: Record<NightView['state'], { label: string; tone: 'stone' | 'emerald' | 'amber' | 'red' | 'sky' }> = {
  done: { label: 'Done', tone: 'emerald' },
  tonight: { label: 'Tonight', tone: 'sky' },
  upcoming: { label: 'Planned', tone: 'stone' },
  cancelled: { label: 'Cancelled', tone: 'red' },
  'missed-update': { label: 'Done (as planned)', tone: 'emerald' },
  none: { label: '—', tone: 'stone' },
}

export function StateBadge({ state }: { state: NightView['state'] }) {
  const b = STATE_BADGE[state]
  return <Badge tone={b.tone}>{b.label}</Badge>
}

/** A 30-night calendar grid. */
export function NightCalendar({ slug, nights, attended }: { slug: string; nights: NightView[]; attended?: number[] }) {
  const att = new Set(attended ?? [])
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
      {nights.map((x) => {
        const diff = x.actualEnd !== null && x.plannedPages > 0 ? x.pages - x.plannedPages : 0
        return (
          <Link
            key={x.n}
            to="/m/$slug/night/$n"
            params={{ slug, n: String(x.n) }}
            className={cx(
              'rounded-lg border p-2.5 text-left text-xs transition hover:border-emerald-500 hover:shadow-sm',
              x.state === 'tonight' && 'border-sky-400 bg-sky-50 ring-2 ring-sky-200',
              (x.state === 'done' || x.state === 'missed-update') && 'border-emerald-200 bg-emerald-50/60',
              x.state === 'cancelled' && 'border-red-200 bg-red-50/50',
              (x.state === 'upcoming' || x.state === 'none') && 'border-stone-200 bg-white',
            )}
          >
            <div className="flex items-center justify-between">
              <span className="font-semibold text-stone-800">Night {x.n}</span>
              {att.has(x.n) && <span title="You attended" className="text-emerald-700">✓</span>}
            </div>
            <div className="text-stone-500">{formatDate(x.date)}</div>
            <div className="mt-1 line-clamp-2 font-medium text-stone-700">{x.cancelled ? 'Cancelled' : rangeLabel(x)}</div>
            {Math.abs(diff) >= 0.5 && (
              <div className={cx('mt-0.5', diff > 0 ? 'text-emerald-700' : 'text-amber-700')}>
                {diff > 0 ? '+' : '−'}
                {Math.abs(diff).toFixed(1)} pages vs plan
              </div>
            )}
          </Link>
        )
      })}
    </div>
  )
}

/** The prepared summary for a range plus the imam's note. */
export function NightSummary({ night }: { night: NightView }) {
  if (night.end === null) return <p className="text-stone-500">Nothing is recited on this night.</p>
  const coverage = surahsInRange(night.start, night.end)
  const passages = passagesInRange(night.start, night.end)
  const statusText = { complete: 'Complete surah', started: 'Begins', continued: 'Continues', finished: 'Concludes' } as const
  return (
    <div className="space-y-6">
      {night.note && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
          <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-amber-800">
            Note from {night.noteAuthor ?? 'the imam'}
          </div>
          <p className="whitespace-pre-wrap text-stone-800">{night.note}</p>
        </div>
      )}
      <div>
        <h3 className="mb-2 font-semibold">Surahs recited</h3>
        <ul className="space-y-3">
          {coverage.map((c) => (
            <li key={c.surah.n} className="rounded-lg border border-stone-200 p-3">
              <div className="flex flex-wrap items-baseline gap-x-2">
                <span className="font-medium">
                  {c.surah.n}. {c.surah.translit}
                </span>
                <span className="text-sm text-stone-500">({c.surah.meaning})</span>
                <span className="arabic text-lg text-stone-700">{c.surah.name}</span>
              </div>
              <div className="mt-0.5 text-sm text-stone-600">
                <Badge tone={c.status === 'complete' || c.status === 'finished' ? 'emerald' : 'sky'}>{statusText[c.status]}</Badge>{' '}
                {c.status === 'complete' ? `All ${c.surah.ayahs} ayat` : `Ayat ${c.from}–${c.to} of ${c.surah.ayahs}`} ·{' '}
                {c.surah.meccan ? 'Makki' : 'Madani'}
              </div>
              {(c.status === 'complete' || c.status === 'started') && (
                <p className="mt-1.5 text-sm text-stone-700">{SURAH_OVERVIEWS[c.surah.n]}</p>
              )}
            </li>
          ))}
        </ul>
      </div>
      {passages.length > 0 && (
        <div>
          <h3 className="mb-2 font-semibold">Key passages and stories</h3>
          <ul className="space-y-1.5">
            {passages.map((p) => (
              <li key={p.ref} className="flex gap-3 text-sm">
                <span className="w-20 shrink-0 font-mono text-xs leading-5 text-stone-500">{p.ref}</span>
                <span>{p.title}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
