// Quran structure helpers. Ayahs are addressed by a global id from 1 to 6236 (Hafs numbering).
import meta from './meta.json'

export type Surah = (typeof meta.surahs)[number]

export const TOTAL_AYAHS = meta.totalAyahs
export const TOTAL_PAGES = meta.pageStarts.length
export const TOTAL_RUKUS = meta.rukuStarts.length
export const surahs: Surah[] = meta.surahs

/** Ending ayah ids of each unit, derived from the start lists. */
function endsFromStarts(starts: number[]): number[] {
  return starts.map((_, i) => (i + 1 < starts.length ? starts[i + 1] - 1 : TOTAL_AYAHS))
}

export const juzEnds = endsFromStarts(meta.juzStarts)
export const pageEnds = endsFromStarts(meta.pageStarts)
export const rukuEnds = endsFromStarts(meta.rukuStarts)
export const quarterEnds = endsFromStarts(meta.hizbQuarterStarts)
export const surahEnds = surahs.map((s) => s.start + s.ayahs - 1)

/** Index (0-based) of the unit containing ayah id, given sorted start ids. */
function unitIndex(starts: number[], id: number): number {
  let lo = 0
  let hi = starts.length - 1
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1
    if (starts[mid] <= id) lo = mid
    else hi = mid - 1
  }
  return lo
}

const surahStarts = surahs.map((s) => s.start)
export const surahOf = (id: number) => surahs[unitIndex(surahStarts, id)]
export const juzOf = (id: number) => unitIndex(meta.juzStarts, id) + 1
export const pageOf = (id: number) => unitIndex(meta.pageStarts, id) + 1
export const rukuOf = (id: number) => unitIndex(meta.rukuStarts, id) + 1

export function toAyahId(surah: number, ayah: number): number {
  const s = surahs[surah - 1]
  if (!s || ayah < 1 || ayah > s.ayahs) throw new Error(`Invalid reference ${surah}:${ayah}`)
  return s.start + ayah - 1
}

export function fromAyahId(id: number): { surah: number; ayah: number } {
  const s = surahs[unitIndex(surahStarts, id)]
  return { surah: s.n, ayah: id - s.start + 1 }
}

export function formatRef(id: number): string {
  const { surah, ayah } = fromAyahId(id)
  return `${surahs[surah - 1].translit} ${ayah}`
}

/** "Al-Baqarah 142–252" or "Al-Baqarah 253 – Ali 'Imran 92". */
export function formatRange(start: number, end: number): string {
  const a = fromAyahId(start)
  const b = fromAyahId(end)
  if (a.surah === b.surah) {
    const s = surahs[a.surah - 1]
    if (a.ayah === 1 && b.ayah === s.ayahs) return `${s.translit} (complete)`
    return `${s.translit} ${a.ayah}–${b.ayah}`
  }
  return `${formatRef(start)} – ${formatRef(end)}`
}

/**
 * Cumulative reading weight, measured in mushaf pages (Madani, 604 pages).
 * Each ayah on a page gets an equal share of that page. weight[id] = pages read through the end of ayah id.
 */
const cumulativePages: Float64Array = (() => {
  const w = new Float64Array(TOTAL_AYAHS + 1)
  for (let p = 0; p < TOTAL_PAGES; p++) {
    const start = meta.pageStarts[p]
    const end = pageEnds[p]
    const count = end - start + 1
    for (let id = start; id <= end; id++) w[id] = p + (id - start + 1) / count
  }
  return w
})()

/** Pages read through the end of ayah id (0 for id 0). */
export const pagesThrough = (id: number) => cumulativePages[Math.max(0, Math.min(TOTAL_AYAHS, id))]

/** Pages in the inclusive range of ayah ids. */
export const pagesIn = (start: number, end: number) => (end < start ? 0 : pagesThrough(end) - pagesThrough(start - 1))

export type SnapUnit = 'ayah' | 'ruku' | 'page' | 'quarter' | 'juz' | 'surah'

export const SNAP_LABELS: Record<SnapUnit, string> = {
  ayah: 'Any ayah',
  ruku: 'End of a ruku',
  page: 'End of a page',
  quarter: 'End of a quarter-hizb',
  juz: 'End of a juz',
  surah: 'End of a surah',
}

const boundaryCache = new Map<SnapUnit, number[]>()
/** Sorted ayah ids at which a night may end for a given snap unit. */
export function boundaries(unit: SnapUnit): number[] {
  let b = boundaryCache.get(unit)
  if (!b) {
    switch (unit) {
      case 'ayah':
        b = Array.from({ length: TOTAL_AYAHS }, (_, i) => i + 1)
        break
      case 'ruku':
        b = rukuEnds
        break
      case 'page':
        b = pageEnds
        break
      case 'quarter':
        b = quarterEnds
        break
      case 'juz':
        b = juzEnds
        break
      case 'surah':
        b = surahEnds
        break
    }
    boundaryCache.set(unit, b)
  }
  return b
}

export type SurahCoverage = {
  surah: Surah
  from: number
  to: number
  status: 'complete' | 'started' | 'continued' | 'finished'
}

/** Which surahs a range touches and whether each is begun, continued or finished there. */
export function surahsInRange(start: number, end: number): SurahCoverage[] {
  const out: SurahCoverage[] = []
  let id = start
  while (id <= end) {
    const s = surahOf(id)
    const sEnd = s.start + s.ayahs - 1
    const to = Math.min(end, sEnd)
    const from = id - s.start + 1
    const toAyah = to - s.start + 1
    const begins = from === 1
    const ends = toAyah === s.ayahs
    out.push({
      surah: s,
      from,
      to: toAyah,
      status: begins && ends ? 'complete' : begins ? 'started' : ends ? 'finished' : 'continued',
    })
    id = to + 1
  }
  return out
}
