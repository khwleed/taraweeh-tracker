import { fromAyahId, surahs, toAyahId } from '../lib/quran'
import { Input, Select } from './ui'

/** Choose a single ayah by surah and ayah number. */
export function AyahPicker({ value, onChange, min = 1 }: { value: number; onChange: (id: number) => void; min?: number }) {
  const { surah, ayah } = fromAyahId(value)
  const minRef = fromAyahId(min)
  const s = surahs[surah - 1]
  const minAyah = surah === minRef.surah ? minRef.ayah : 1
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_6rem] gap-2">
      <Select
        aria-label="Surah"
        value={surah}
        onChange={(e) => {
          const n = Number(e.target.value)
          onChange(toAyahId(n, n === minRef.surah ? minRef.ayah : 1))
        }}
      >
        {surahs
          .filter((x) => x.n >= minRef.surah)
          .map((x) => (
            <option key={x.n} value={x.n}>
              {x.n}. {x.translit}
            </option>
          ))}
      </Select>
      <Input
        aria-label="Ayah"
        type="number"
        min={minAyah}
        max={s.ayahs}
        value={ayah}
        onChange={(e) => {
          const a = Math.max(minAyah, Math.min(s.ayahs, Number(e.target.value) || 1))
          onChange(toAyahId(surah, a))
        }}
      />
    </div>
  )
}
