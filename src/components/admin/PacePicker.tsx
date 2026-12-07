import { SNAP_LABELS, type SnapUnit } from '../../lib/quran'
import { PRESETS, presetFinishNight, type PresetId } from '../../lib/schedule'
import { Field, Input, Select, cx } from '../ui'

export type PaceValue = { preset: PresetId; snap: SnapUnit; finishNight: number }

export function PacePicker({ value, onChange, rakaat }: { value: PaceValue; onChange: (v: PaceValue) => void; rakaat: number }) {
  return (
    <div className="space-y-4">
      <div className="grid gap-2 sm:grid-cols-2">
        {PRESETS.map((p) => {
          const selected = value.preset === p.id
          const finish = presetFinishNight({ preset: p.id, rakaat, snap: value.snap, finishNight: value.finishNight })
          return (
            <button
              type="button"
              key={p.id}
              onClick={() => onChange({ ...value, preset: p.id, snap: p.defaultSnap })}
              className={cx(
                'rounded-lg border p-3 text-left transition',
                selected ? 'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-600/20' : 'border-stone-200 bg-white hover:border-stone-400',
              )}
            >
              <div className="flex items-center justify-between">
                <span className="font-medium">{p.name}</span>
                <span className="text-xs text-stone-500">{p.id === 'custom' ? 'you choose' : `khatm night ${finish}`}</span>
              </div>
              <p className="mt-1 text-xs text-stone-600">{p.description}</p>
            </button>
          )
        })}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {value.preset === 'custom' && (
          <Field label="Finish on night">
            <Input
              type="number"
              min={1}
              max={30}
              value={value.finishNight}
              onChange={(e) => onChange({ ...value, finishNight: Math.max(1, Math.min(30, Number(e.target.value) || 1)) })}
            />
          </Field>
        )}
        {value.preset !== 'ruku' && (
          <Field label="End each night at" hint="Nights are rounded to the nearest natural stopping point.">
            <Select value={value.snap} onChange={(e) => onChange({ ...value, snap: e.target.value as SnapUnit })}>
              {(Object.keys(SNAP_LABELS) as SnapUnit[]).map((k) => (
                <option key={k} value={k}>{SNAP_LABELS[k]}</option>
              ))}
            </Select>
          </Field>
        )}
      </div>
    </div>
  )
}
