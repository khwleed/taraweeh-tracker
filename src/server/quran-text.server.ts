import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

// Text: Uthmani script via the quran-json package (CC BY-SA 4.0), sourced from the Noble Qur'an Encyclopedia.
export type Lang = 'en' | 'ur'
type Chapter = { id: number; verses: { id: number; text: string; translation: string }[] }

const require = createRequire(import.meta.url)
const cache = new Map<Lang, { text: string; translation: string }[]>()

function load(lang: Lang) {
  let flat = cache.get(lang)
  if (!flat) {
    const chapters = JSON.parse(readFileSync(require.resolve(`quran-json/dist/quran_${lang}.json`), 'utf8')) as Chapter[]
    flat = chapters.flatMap((c) => c.verses.map((v) => ({ text: v.text, translation: v.translation })))
    cache.set(lang, flat)
  }
  return flat
}

export function ayahText(start: number, end: number, lang: Lang) {
  const all = load(lang)
  return all.slice(start - 1, end).map((v, i) => ({ id: start + i, ...v }))
}
