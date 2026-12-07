import { formatDate, nightDate } from '../../lib/dates'
import { formatRange, pagesIn } from '../../lib/quran'
import { resolve, type Night } from '../../lib/schedule'
import { juzLabel } from '../NightBits'
import { cx } from '../ui'

/** Night-by-night table of a plan. When `before` is given, changed nights are highlighted with the old range. */
export function SchedulePreview({
  nights,
  before,
  firstNightDate,
  startAyah = 1,
  onlyChanged = false,
  fromNight = 1,
}: {
  nights: Night[]
  before?: Night[]
  firstNightDate: string
  startAyah?: number
  onlyChanged?: boolean
  fromNight?: number
}) {
  const r = resolve(nights, startAyah)
  const old = before ? resolve(before, startAyah) : null
  const rows = r.filter((x, i) => {
    if (x.n < fromNight) return false
    if (!onlyChanged || !old) return true
    return old[i].start !== x.start || old[i].end !== x.end
  })
  if (rows.length === 0) return <p className="text-sm text-stone-500">No changes to later nights.</p>
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-stone-200 text-left text-xs uppercase tracking-wide text-stone-500">
            <th className="py-2 pr-3">Night</th>
            <th className="py-2 pr-3">Date</th>
            <th className="py-2 pr-3">Recitation</th>
            <th className="py-2 pr-3">Juz</th>
            <th className="py-2 text-right">Pages</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((x) => {
            const o = old?.find((y) => y.n === x.n)
            const changed = o && (o.start !== x.start || o.end !== x.end)
            return (
              <tr key={x.n} className={cx('border-b border-stone-100', changed && 'bg-amber-50')}>
                <td className="py-1.5 pr-3 font-medium">{x.n}</td>
                <td className="py-1.5 pr-3 text-stone-500">{formatDate(nightDate(firstNightDate, x.n))}</td>
                <td className="py-1.5 pr-3">
                  {x.cancelled ? <span className="text-red-700">Cancelled</span> : x.end === null ? <span className="text-stone-400">—</span> : formatRange(x.start, x.end)}
                  {changed && (
                    <div className="text-xs text-stone-500 line-through">
                      {o.end === null ? '—' : formatRange(o.start, o.end)}
                    </div>
                  )}
                </td>
                <td className="py-1.5 pr-3 text-stone-500">{x.end !== null && juzLabel(x.start, x.end)}</td>
                <td className="py-1.5 text-right tabular-nums">{x.end !== null ? pagesIn(x.start, x.end).toFixed(1) : ''}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
