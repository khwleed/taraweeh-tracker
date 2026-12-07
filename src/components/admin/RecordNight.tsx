import { useRouter } from '@tanstack/react-router'
import { useEffect, useMemo, useState } from 'react'
import { recordNight } from '../../fns/masjid.functions'
import { formatDate } from '../../lib/dates'
import { SNAP_LABELS, TOTAL_AYAHS, formatRange, formatRef, type SnapUnit } from '../../lib/quran'
import { adjust, differenceAfter, finishNight, warnings, type Adjustment, type Night } from '../../lib/schedule'
import type { MasjidView } from '../../lib/types'
import { buildNights, toNights } from '../../lib/view'
import { AyahPicker } from '../AyahPicker'
import { juzLabel } from '../NightBits'
import { Button, Card, ErrorText, Field, Select, cx, useAction } from '../ui'
import { SchedulePreview } from './SchedulePreview'

type Outcome = 'as-planned' | 'different' | 'cancelled'
type AdjKind = Adjustment['kind']

/** Record what was actually recited on a night and decide how the rest of the plan reacts. */
export function RecordNight({ view }: { view: MasjidView }) {
  const { masjid } = view
  const router = useRouter()
  const all = buildNights(masjid, view.nights, view.todayNight)
  const defaultN = Math.max(1, Math.min(30, view.todayNight))
  const [n, setN] = useState(defaultN)
  const night = all[n - 1]
  const [outcome, setOutcome] = useState<Outcome>('as-planned')
  const [stoppedAt, setStoppedAt] = useState(night.end ?? night.start)
  const [adjKind, setAdjKind] = useState<AdjKind>('keep-finish')
  const [absorbNight, setAbsorbNight] = useState(Math.min(30, n + 1))
  const [newFinish, setNewFinish] = useState(30)
  const [snap, setSnap] = useState<SnapUnit>(masjid.snap === 'juz' ? 'ruku' : masjid.snap)
  const { pending, error, run } = useAction()
  const [saved, setSaved] = useState<string | null>(null)

  // Reset the form when switching to another night.
  useEffect(() => {
    setOutcome(night.cancelled ? 'cancelled' : night.actualEnd !== null && night.actualEnd !== night.plannedEnd ? 'different' : 'as-planned')
    setStoppedAt(night.end ?? Math.min(TOTAL_AYAHS, night.start))
    setAbsorbNight(Math.min(30, n + 1))
    setSaved(null)
  }, [n])

  const base = toNights(view.nights)
  const plannedEnd = night.plannedEnd !== null && night.plannedEnd >= night.start ? night.plannedEnd : null

  // The nights with this night's outcome applied (before re-planning later nights).
  const withOutcome: Night[] = useMemo(
    () =>
      base.map((x) =>
        x.n !== n
          ? x
          : outcome === 'cancelled'
            ? { ...x, cancelled: true, actualEnd: null }
            : { ...x, cancelled: false, actualEnd: outcome === 'as-planned' ? (plannedEnd ?? x.plannedEnd) : stoppedAt },
      ),
    [view.nights, n, outcome, stoppedAt, plannedEnd],
  )
  const diffPages = differenceAfter(withOutcome, n, masjid.startAyah)
  const differs = outcome !== 'as-planned' && Math.abs(diffPages) > 0.01

  const adjustment: Adjustment =
    !differs
      ? { kind: 'none' }
      : adjKind === 'absorb'
        ? { kind: 'absorb', night: absorbNight }
        : adjKind === 'new-finish'
          ? { kind: 'new-finish', night: newFinish }
          : ({ kind: adjKind } as Adjustment)
  const result = useMemo(() => adjust(withOutcome, n, adjustment, snap, masjid.startAyah), [withOutcome, n, JSON.stringify(adjustment), snap])
  const oldFinish = finishNight(base, masjid.startAyah)
  const newFinishNight = finishNight(result, masjid.startAyah)
  const resultWarnings = warnings(result, masjid.startAyah)

  const ahead = diffPages > 0
  const options: { kind: AdjKind; label: string; detail: string }[] = ahead
    ? [
        { kind: 'keep-finish', label: 'Keep the same khatm night', detail: 'Make the remaining nights a little lighter.' },
        { kind: 'shift', label: 'Finish earlier', detail: 'Keep each night the same length; the khatm moves earlier.' },
        { kind: 'none', label: 'Keep it as a buffer', detail: 'Leave the plan as it is. The next night is simply shorter.' },
        { kind: 'new-finish', label: 'Choose a new khatm night', detail: 'Re-plan the remaining nights to finish on a night you pick.' },
      ]
    : [
        { kind: 'keep-finish', label: 'Keep the same khatm night', detail: 'Spread what was missed over the remaining nights.' },
        { kind: 'absorb', label: 'Make it up on one night', detail: 'Keep nights the same length until the night you choose, which takes the extra.' },
        { kind: 'shift', label: 'Move the khatm later', detail: 'Keep each night the same length; the khatm moves later.' },
        { kind: 'new-finish', label: 'Choose a new khatm night', detail: 'Re-plan the remaining nights to finish on a night you pick.' },
        { kind: 'none', label: 'Make it up on the next night', detail: 'Leave the plan as it is. The next night is longer.' },
      ]

  const save = () =>
    run(async () => {
      const what =
        outcome === 'cancelled'
          ? `Marked night ${n} as cancelled`
          : outcome === 'as-planned'
            ? `Recorded night ${n} as read as planned`
            : `Recorded night ${n}: stopped at ${formatRef(stoppedAt)} (${Math.abs(diffPages).toFixed(1)} pages ${ahead ? 'more' : 'less'} than planned)`
      const adjText = differs ? `; ${options.find((o) => o.kind === adjKind)?.label.toLowerCase()}` : ''
      const finishChanged = newFinishNight !== oldFinish
      const notice =
        outcome === 'cancelled'
          ? `There was no Taraweeh recitation on night ${n}.${finishChanged ? ` The khatm is now planned for night ${newFinishNight ?? '—'}.` : ''}`
          : finishChanged
            ? `The khatm is now planned for night ${newFinishNight ?? '—'} (was night ${oldFinish ?? '—'}).`
            : undefined
      await recordNight({
        data: {
          slug: masjid.slug,
          n,
          actualEnd: outcome === 'cancelled' ? null : (result.find((x) => x.n === n)?.actualEnd ?? null),
          cancelled: outcome === 'cancelled',
          plan: result.filter((x) => x.n > n).map((x) => ({ n: x.n, plannedEnd: x.plannedEnd })),
          summary: what + adjText,
          publicNotice: notice,
        },
      })
      setSaved(`Saved. ${notice ?? ''}`)
      await router.invalidate()
    })

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex flex-wrap items-end gap-4">
          <Field label="Night">
            <Select value={n} onChange={(e) => setN(Number(e.target.value))} className="w-56">
              {all.map((x) => (
                <option key={x.n} value={x.n}>
                  Night {x.n} · {formatDate(x.date)}
                  {x.n === view.todayNight ? ' (tonight)' : ''}
                  {x.actualEnd !== null ? ' ✓' : x.cancelled ? ' ✕' : ''}
                </option>
              ))}
            </Select>
          </Field>
          <div className="pb-2 text-sm text-stone-600">
            Planned:{' '}
            <strong className="text-stone-900">{plannedEnd !== null ? formatRange(night.start, plannedEnd) : 'nothing planned'}</strong>
            {plannedEnd !== null && <> · {juzLabel(night.start, plannedEnd)}</>}
          </div>
        </div>

        <fieldset className="mt-5 space-y-2">
          <legend className="mb-2 text-sm font-medium text-stone-700">What happened?</legend>
          {(
            [
              ['as-planned', 'Read as planned', plannedEnd !== null],
              ['different', 'The imam stopped somewhere else', true],
              ['cancelled', 'No recitation this night (cancelled)', true],
            ] as const
          ).map(([value, label, enabled]) =>
            enabled ? (
              <label key={value} className={cx('flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2', outcome === value ? 'border-emerald-600 bg-emerald-50' : 'border-stone-200')}>
                <input type="radio" name="outcome" checked={outcome === value} onChange={() => setOutcome(value)} />
                {label}
              </label>
            ) : null,
          )}
        </fieldset>

        {outcome === 'different' && (
          <div className="mt-4 max-w-md">
            <Field label="Where did the imam stop? (last ayah recited)">
              <AyahPicker value={stoppedAt} min={night.start} onChange={setStoppedAt} />
            </Field>
            {differs && (
              <p className={cx('mt-2 text-sm font-medium', ahead ? 'text-emerald-700' : 'text-amber-700')}>
                That’s {Math.abs(diffPages).toFixed(1)} pages {ahead ? 'more' : 'less'} than planned.
              </p>
            )}
          </div>
        )}
      </Card>

      {differs && (
        <Card>
          <h3 className="font-semibold">How should the rest of the schedule change?</h3>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {options.map((o) => (
              <label key={o.kind} className={cx('cursor-pointer rounded-md border p-3', adjKind === o.kind ? 'border-emerald-600 bg-emerald-50' : 'border-stone-200')}>
                <div className="flex items-center gap-2">
                  <input type="radio" name="adj" checked={adjKind === o.kind} onChange={() => setAdjKind(o.kind)} />
                  <span className="font-medium">{o.label}</span>
                </div>
                <p className="ml-5 mt-0.5 text-xs text-stone-600">{o.detail}</p>
              </label>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-4">
            {adjKind === 'absorb' && (
              <Field label="Night that makes up the difference">
                <Select value={absorbNight} onChange={(e) => setAbsorbNight(Number(e.target.value))}>
                  {all.filter((x) => x.n > n).map((x) => <option key={x.n} value={x.n}>Night {x.n} · {formatDate(x.date)}</option>)}
                </Select>
              </Field>
            )}
            {adjKind === 'new-finish' && (
              <Field label="New khatm night">
                <Select value={newFinish} onChange={(e) => setNewFinish(Number(e.target.value))}>
                  {all.filter((x) => x.n > n).map((x) => <option key={x.n} value={x.n}>Night {x.n}</option>)}
                </Select>
              </Field>
            )}
            {adjKind !== 'none' && adjKind !== 'absorb' && (
              <Field label="End re-planned nights at">
                <Select value={snap} onChange={(e) => setSnap(e.target.value as SnapUnit)}>
                  {(Object.keys(SNAP_LABELS) as SnapUnit[]).map((k) => <option key={k} value={k}>{SNAP_LABELS[k]}</option>)}
                </Select>
              </Field>
            )}
          </div>
        </Card>
      )}

      {outcome !== 'as-planned' && (
        <Card>
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-semibold">Preview of changes</h3>
            <span className="text-sm text-stone-600">
              Khatm: night {oldFinish ?? '—'} → <strong>night {newFinishNight ?? '—'}</strong>
            </span>
          </div>
          {resultWarnings.map((w) => <p key={w} className="mb-2 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">{w}</p>)}
          <SchedulePreview nights={result} before={base} firstNightDate={masjid.firstNightDate} startAyah={masjid.startAyah} onlyChanged />
        </Card>
      )}

      <ErrorText error={error} />
      {saved && <p className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{saved}</p>}
      <div className="flex justify-end">
        <Button onClick={save} disabled={pending || (outcome === 'as-planned' && plannedEnd === null)}>
          {pending ? 'Saving…' : `Save night ${n}`}
        </Button>
      </div>
    </div>
  )
}
