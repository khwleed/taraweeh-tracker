// Schedule engine: generating a night-by-night plan and adjusting it when the masjid reads more or less.
//
// A schedule is a list of nights. Each night stores only where recitation is planned to END (and, once
// recorded, where it actually ended). A night starts right after wherever the previous night really ended,
// so nothing is ever skipped or read twice, however the plan is edited.
import { TOTAL_AYAHS, boundaries, pagesIn, pagesThrough, rukuEnds, type SnapUnit } from './quran'

export const MAX_NIGHTS = 30

export type Night = {
  n: number
  plannedEnd: number | null // null = nothing planned (e.g. after the khatm)
  actualEnd: number | null // null = not recorded yet
  cancelled: boolean
}

export type ResolvedNight = Night & {
  start: number
  end: number | null // actual if recorded, else planned; null if nothing is read this night
  recorded: boolean
  pages: number
}

/** Work out where each night starts and ends, following actuals where recorded. */
export function resolve(nights: Night[], startAyah = 1): ResolvedNight[] {
  let cursor = startAyah // next ayah to be recited
  return [...nights]
    .sort((a, b) => a.n - b.n)
    .map((night) => {
      const start = cursor
      const raw = night.cancelled ? null : (night.actualEnd ?? night.plannedEnd)
      const end = raw !== null && raw >= start ? raw : null
      if (end !== null) cursor = end + 1
      return {
        ...night,
        start,
        end,
        recorded: night.actualEnd !== null || night.cancelled,
        pages: end === null ? 0 : pagesIn(start, end),
      }
    })
}

/** Choose the boundary nearest to a target page position, strictly after `after`. */
function snapTo(targetPages: number, unit: SnapUnit, after: number): number {
  const b = boundaries(unit)
  let best = TOTAL_AYAHS
  let bestDist = Infinity
  for (const id of b) {
    if (id <= after) continue
    const d = Math.abs(pagesThrough(id) - targetPages)
    if (d < bestDist) {
      bestDist = d
      best = id
    } else if (pagesThrough(id) > targetPages) break
  }
  return best
}

/**
 * Spread the ayahs from `startAyah` to the end of the Quran over `nightCount` nights, in proportion to
 * `weights` (default equal), ending each night on a boundary of `unit`. Returns the planned end of each night.
 */
export function distribute(startAyah: number, nightCount: number, unit: SnapUnit, weights?: number[]): number[] {
  if (nightCount <= 0 || startAyah > TOTAL_AYAHS) return []
  const w = weights ?? Array(nightCount).fill(1)
  const total = w.reduce((a, b) => a + b, 0)
  const from = pagesThrough(startAyah - 1)
  const span = pagesThrough(TOTAL_AYAHS) - from
  const ends: number[] = []
  let prev = startAyah - 1
  let acc = 0
  for (let i = 0; i < nightCount; i++) {
    acc += w[i]
    if (prev >= TOTAL_AYAHS) break
    const end = i === nightCount - 1 ? TOTAL_AYAHS : snapTo(from + (span * acc) / total, unit, prev)
    ends.push(end)
    prev = end
  }
  return ends
}

export type PresetId = 'juz-30' | 'finish-29' | 'finish-27' | 'ruku' | 'haramain' | 'fast-20' | 'fast-15' | 'fast-10' | 'custom'

export type PlanOptions = {
  preset: PresetId
  rakaat: number
  snap: SnapUnit
  finishNight: number // used by custom
  startAyah?: number
}

export const PRESETS: { id: PresetId; name: string; description: string; defaultSnap: SnapUnit }[] = [
  {
    id: 'juz-30',
    name: 'One juz a night',
    description: 'The most common pace. One juz each night, finishing on the 30th. If Ramadan has 29 days, the last juz is usually joined to the 29th night.',
    defaultSnap: 'juz',
  },
  {
    id: 'finish-29',
    name: 'Finish on the 29th',
    description: 'Slightly more than a juz a night so the khatm is complete even if Ramadan ends after 29 days.',
    defaultSnap: 'ruku',
  },
  {
    id: 'finish-27',
    name: 'Finish on the 27th',
    description: 'About 1⅛ juz a night, completing the Quran on the 27th night in hope of Laylat al-Qadr.',
    defaultSnap: 'ruku',
  },
  {
    id: 'ruku',
    name: 'One ruku per rakat',
    description: 'The Indo-Pak tradition: one ruku is recited in each rakat. With 20 rakaat this finishes around the 27th night.',
    defaultSnap: 'ruku',
  },
  {
    id: 'haramain',
    name: 'Haramain style',
    description: 'Finish on the 29th, with a heavier portion in the last ten nights when Qiyam is added after Taraweeh.',
    defaultSnap: 'page',
  },
  { id: 'fast-20', name: 'Finish in 20 nights', description: 'A faster khatm, about 1½ juz a night.', defaultSnap: 'ruku' },
  { id: 'fast-15', name: 'Finish in 15 nights', description: 'Two juz a night, finishing halfway through Ramadan.', defaultSnap: 'juz' },
  { id: 'fast-10', name: 'Finish in 10 nights', description: 'Three juz a night — a shabina-style program.', defaultSnap: 'juz' },
  { id: 'custom', name: 'Custom', description: 'Choose the night to finish on and where nights should end.', defaultSnap: 'ruku' },
]

/** The night on which a preset completes the Quran. */
export function presetFinishNight(opts: PlanOptions): number {
  switch (opts.preset) {
    case 'juz-30':
      return 30
    case 'finish-29':
    case 'haramain':
      return 29
    case 'finish-27':
      return 27
    case 'ruku':
      return Math.min(MAX_NIGHTS, Math.ceil(rukuEnds.length / Math.max(1, opts.rakaat)))
    case 'fast-20':
      return 20
    case 'fast-15':
      return 15
    case 'fast-10':
      return 10
    case 'custom':
      return Math.max(1, Math.min(MAX_NIGHTS, opts.finishNight))
  }
}

/** Build the planned end for nights 1..30 from a preset. */
export function generatePlan(opts: PlanOptions): Night[] {
  const start = opts.startAyah ?? 1
  const finish = presetFinishNight(opts)
  let ends: number[]
  if (opts.preset === 'ruku') {
    const per = Math.max(1, opts.rakaat)
    const firstRuku = rukuEnds.findIndex((e) => e >= start)
    ends = []
    for (let i = firstRuku + per - 1; ends.length < finish; i += per) ends.push(rukuEnds[Math.min(i, rukuEnds.length - 1)])
    ends[ends.length - 1] = TOTAL_AYAHS
  } else {
    const weights =
      opts.preset === 'haramain' ? Array.from({ length: finish }, (_, i) => (i >= finish - 10 ? 1.5 : 1)) : undefined
    ends = distribute(start, finish, opts.snap, weights)
  }
  return Array.from({ length: MAX_NIGHTS }, (_, i) => ({
    n: i + 1,
    plannedEnd: ends[i] ?? null,
    actualEnd: null,
    cancelled: false,
  }))
}

/** The last night that has anything planned or read. */
export function finishNight(nights: Night[], startAyah = 1): number | null {
  const r = resolve(nights, startAyah)
  const last = r.find((x) => x.end === TOTAL_AYAHS)
  return last ? last.n : null
}

// ---------------------------------------------------------------------------------------------
// Adjustments after a night that went differently from the plan
// ---------------------------------------------------------------------------------------------

export type Adjustment =
  | { kind: 'keep-finish' } // keep the khatm night; spread the difference over the remaining nights
  | { kind: 'shift' } // keep each night's size; the khatm moves earlier or later
  | { kind: 'absorb'; night: number } // keep sizes until `night`, which absorbs the difference
  | { kind: 'new-finish'; night: number } // re-plan the remaining nights to finish on a chosen night
  | { kind: 'none' } // leave the plan; the next night simply starts where this one stopped

/** How far ahead (+) or behind (−) the masjid is after night `n`, in pages. */
export function differenceAfter(nights: Night[], n: number, startAyah = 1): number {
  const r = resolve(nights, startAyah)
  const night = r.find((x) => x.n === n)
  if (!night) return 0
  const actual = night.end ?? night.start - 1
  // Where the plan expected us to be at the end of night n.
  let planned = startAyah - 1
  for (const x of [...nights].sort((a, b) => a.n - b.n)) {
    if (x.n > n) break
    if (x.plannedEnd !== null && x.plannedEnd > planned) planned = x.plannedEnd
  }
  return pagesThrough(actual) - pagesThrough(planned)
}

/** Apply an adjustment to every night after night `n`. Returns a new list; the input is not changed. */
export function adjust(nights: Night[], n: number, adj: Adjustment, snap: SnapUnit, startAyah = 1): Night[] {
  const sorted = [...nights].sort((a, b) => a.n - b.n).map((x) => ({ ...x }))
  if (adj.kind === 'none') return sorted
  const r = resolve(sorted, startAyah)
  const here = r.find((x) => x.n === n)
  if (!here) return sorted
  const resumeAt = (here.end ?? here.start - 1) + 1
  const later = sorted.filter((x) => x.n > n && !x.cancelled && x.actualEnd === null)

  const replan = (targetFinish: number) => {
    const nightsToUse = later.filter((x) => x.n <= targetFinish)
    const ends = distribute(resumeAt, nightsToUse.length, snap)
    for (const x of later) x.plannedEnd = null
    nightsToUse.forEach((x, i) => (x.plannedEnd = ends[i] ?? null))
    return sorted
  }

  switch (adj.kind) {
    case 'keep-finish': {
      const fin = finishNight(nights, startAyah) ?? MAX_NIGHTS
      return replan(Math.max(fin, later[0]?.n ?? fin))
    }
    case 'new-finish':
      return replan(adj.night)
    case 'shift':
    case 'absorb': {
      const delta = differenceAfter(nights, n, startAyah)
      const stopAt = adj.kind === 'absorb' ? adj.night : Infinity
      // Size of each later night in the current plan, in pages.
      let prevPlanned = r.find((x) => x.n === n)?.plannedEnd ?? resumeAt - 1
      const sizes = later.map((x) => {
        const size = x.plannedEnd === null ? 0 : pagesThrough(x.plannedEnd) - pagesThrough(prevPlanned)
        if (x.plannedEnd !== null) prevPlanned = x.plannedEnd
        return size
      })
      const avg = sizes.filter((s) => s > 0).reduce((a, b, _, arr) => a + b / arr.length, 0) || 20
      let pos = pagesThrough(resumeAt - 1)
      let prevEnd = resumeAt - 1
      for (let i = 0; i < later.length; i++) {
        const x = later[i]
        if (prevEnd >= TOTAL_AYAHS) {
          x.plannedEnd = null
          continue
        }
        if (x.n >= stopAt && x.plannedEnd !== null) {
          // This night absorbs the difference and keeps its planned end; the rest stays unchanged.
          if (x.plannedEnd <= prevEnd) x.plannedEnd = snapTo(pos + avg, snap, prevEnd)
          break
        }
        const size = sizes[i] > 0 ? sizes[i] : delta < 0 ? avg : 0 // extend into empty nights when behind
        if (size === 0) {
          x.plannedEnd = null
          continue
        }
        pos += size
        x.plannedEnd = pos >= pagesThrough(TOTAL_AYAHS) - 0.5 ? TOTAL_AYAHS : snapTo(pos, snap, prevEnd)
        prevEnd = x.plannedEnd
      }
      return sorted
    }
  }
}

// ---------------------------------------------------------------------------------------------
// Warnings
// ---------------------------------------------------------------------------------------------

export function warnings(nights: Night[], startAyah = 1): string[] {
  const r = resolve(nights, startAyah)
  const out: string[] = []
  const fin = r.find((x) => x.end === TOTAL_AYAHS)
  if (!fin) {
    const last = [...r].reverse().find((x) => x.end !== null)
    out.push(
      last
        ? `The plan does not reach the end of the Quran by night ${MAX_NIGHTS}. It currently stops on night ${last.n}.`
        : 'Nothing is planned yet.',
    )
  }
  const sizes = r.filter((x) => x.pages > 0).map((x) => x.pages).sort((a, b) => a - b)
  const median = sizes.length ? sizes[Math.floor(sizes.length / 2)] : 0
  for (const x of r) {
    if (!x.recorded && median > 0 && x.pages > median * 1.8)
      out.push(`Night ${x.n} is much longer than usual (${x.pages.toFixed(0)} pages vs about ${median.toFixed(0)}).`)
  }
  for (const x of nights) {
    if (!x.cancelled && x.actualEnd === null && x.plannedEnd !== null) {
      const rx = r.find((y) => y.n === x.n)
      if (rx && rx.end === null && (!fin || x.n < fin.n))
        out.push(`Night ${x.n}'s planned end is before where the previous night stops, so nothing is read that night.`)
    }
  }
  return out
}

export const TOTAL_QURAN_PAGES = () => pagesThrough(TOTAL_AYAHS)

/**
 * Re-plan every night from `fromNight` onwards using a preset, starting from wherever the previous night ended.
 * Earlier nights are left untouched.
 */
export function replanFrom(nights: Night[], fromNight: number, opts: PlanOptions): Night[] {
  const sorted = [...nights].sort((a, b) => a.n - b.n).map((x) => ({ ...x }))
  const startAyah = opts.startAyah ?? 1
  const r = resolve(sorted, startAyah)
  const prev = r.filter((x) => x.n < fromNight && x.end !== null).pop()
  const resumeAt = prev ? prev.end! + 1 : startAyah
  const finish = Math.max(fromNight, presetFinishNight(opts))
  const targets = sorted.filter((x) => x.n >= fromNight && !x.cancelled && x.actualEnd === null)
  const usable = targets.filter((x) => x.n <= finish)
  let ends: number[]
  if (opts.preset === 'ruku') {
    const per = Math.max(1, opts.rakaat)
    const first = rukuEnds.findIndex((e) => e >= resumeAt)
    ends = []
    for (let i = first + per - 1; first >= 0 && ends.length < targets.length; i += per) {
      const end = rukuEnds[Math.min(i, rukuEnds.length - 1)]
      ends.push(end)
      if (end === TOTAL_AYAHS) break
    }
    for (const x of targets) x.plannedEnd = null
    targets.forEach((x, i) => (x.plannedEnd = ends[i] ?? null))
    return sorted
  }
  const weights = opts.preset === 'haramain' ? usable.map((x) => (x.n > finish - 10 ? 1.5 : 1)) : undefined
  ends = distribute(resumeAt, usable.length, opts.snap, weights)
  for (const x of targets) x.plannedEnd = null
  usable.forEach((x, i) => (x.plannedEnd = ends[i] ?? null))
  return sorted
}
