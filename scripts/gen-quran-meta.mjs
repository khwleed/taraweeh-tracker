// Generates src/lib/quran/meta.json from the quran-meta (MIT) and quran-json (CC BY-SA 4.0) packages.
// Run: node scripts/gen-quran-meta.mjs
import { HafsLists } from 'quran-meta/hafs'
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const en = JSON.parse(readFileSync(require.resolve('quran-json/dist/quran_en.json'), 'utf8'))

// quran-meta lists are padded with a leading sentinel and a trailing 6237 sentinel.
const inner = (list) => list.slice(1, -1)

const surahs = inner(HafsLists.SurahList).map(([start, ayahs, , rukus, name, meccan], i) => ({
  n: i + 1,
  name,
  translit: en[i].transliteration,
  meaning: en[i].translation,
  ayahs,
  rukus,
  start,
  meccan,
}))

const meta = {
  totalAyahs: 6236,
  surahs,
  juzStarts: inner(HafsLists.JuzList),
  pageStarts: inner(HafsLists.PageList),
  rukuStarts: inner(HafsLists.RukuList),
  hizbQuarterStarts: inner(HafsLists.HizbQuarterList),
}

if (surahs.length !== 114 || meta.juzStarts.length !== 30 || meta.pageStarts.length !== 604) {
  throw new Error('Unexpected metadata shape')
}
writeFileSync(new URL('../src/lib/quran/meta.json', import.meta.url), JSON.stringify(meta))
console.log(`surahs=${surahs.length} juz=${meta.juzStarts.length} pages=${meta.pageStarts.length} rukus=${meta.rukuStarts.length} quarters=${meta.hizbQuarterStarts.length}`)
