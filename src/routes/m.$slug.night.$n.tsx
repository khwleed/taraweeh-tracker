import { Link, createFileRoute, notFound, useRouter } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { getAyahs, getMasjidView, setAttendance } from '../fns/masjid.functions'
import { formatDate } from '../lib/dates'
import { fromAyahId, surahs } from '../lib/quran'
import { buildNights } from '../lib/view'
import { NightSummary, StateBadge, juzLabel, pageLabel, rangeLabel } from '../components/NightBits'
import { Button, Card, cx, useAction } from '../components/ui'

export const Route = createFileRoute('/m/$slug/night/$n')({
  loader: async ({ params }) => {
    const n = Number(params.n)
    if (!Number.isInteger(n) || n < 1 || n > 30) throw notFound()
    return { view: await getMasjidView({ data: { slug: params.slug } }), n }
  },
  head: ({ loaderData }) => ({
    meta: [{ title: loaderData ? `Night ${loaderData.n} · ${loaderData.view.masjid.name}` : 'Taraweeh Tracker' }],
  }),
  component: NightPage,
})

function NightPage() {
  const { view, n } = Route.useLoaderData()
  const { masjid, viewer } = view
  const router = useRouter()
  const nights = buildNights(masjid, view.nights, view.todayNight)
  const night = nights[n - 1]
  const attended = viewer.attended.includes(n)
  const { pending, run } = useAction()
  const diff = night.actualEnd !== null && night.plannedPages > 0 ? night.pages - night.plannedPages : 0

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8">
      <nav className="flex items-center justify-between text-sm">
        <Link to="/m/$slug" params={{ slug: masjid.slug }} className="text-emerald-700 hover:underline">← {masjid.name}</Link>
        <div className="flex gap-3">
          {n > 1 && <Link to="/m/$slug/night/$n" params={{ slug: masjid.slug, n: String(n - 1) }} className="hover:underline">‹ Night {n - 1}</Link>}
          {n < 30 && <Link to="/m/$slug/night/$n" params={{ slug: masjid.slug, n: String(n + 1) }} className="hover:underline">Night {n + 1} ›</Link>}
        </div>
      </nav>

      <Card>
        <div className="flex flex-wrap items-center gap-2 text-sm text-stone-600">
          <span className="font-semibold text-stone-800">Night {n}</span> · {formatDate(night.date, { weekday: 'long', day: 'numeric', month: 'long' })}
          <StateBadge state={night.state} />
        </div>
        <h1 className="mt-1 text-2xl font-bold">{night.cancelled ? 'Cancelled' : rangeLabel(night)}</h1>
        {night.end !== null && (
          <p className="mt-1 text-stone-600">
            {juzLabel(night.start, night.end)} · {pageLabel(night.start, night.end)} · about {night.pages.toFixed(1)} pages · {night.rakaat} rakaat
            {night.imamName && <> · led by {night.imamName}</>}
          </p>
        )}
        {Math.abs(diff) >= 0.5 && (
          <p className={cx('mt-1 text-sm', diff > 0 ? 'text-emerald-700' : 'text-amber-700')}>
            The imam read {Math.abs(diff).toFixed(1)} pages {diff > 0 ? 'more' : 'less'} than planned.
          </p>
        )}
        {viewer.signedIn && n <= view.todayNight && night.end !== null && (
          <Button
            className="mt-3"
            variant={attended ? 'secondary' : 'primary'}
            disabled={pending}
            onClick={() =>
              run(async () => {
                await setAttendance({ data: { slug: masjid.slug, n, attended: !attended } })
                await router.invalidate()
              })
            }
          >
            {attended ? 'Attended ✓' : 'I attended this night'}
          </Button>
        )}
      </Card>

      <Card>
        <h2 className="mb-4 text-lg font-semibold">Summary</h2>
        <NightSummary night={night} />
      </Card>

      {night.end !== null && <ReadAlong start={night.start} end={night.end} />}
    </div>
  )
}

type Lang = 'en' | 'ur' | 'none'

function ReadAlong({ start, end }: { start: number; end: number }) {
  const [lang, setLang] = useState<Lang>('en')
  const [open, setOpen] = useState(false)
  const [verses, setVerses] = useState<{ id: number; text: string; translation: string }[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    let live = true
    setVerses(null)
    getAyahs({ data: { start, end, lang: lang === 'ur' ? 'ur' : 'en' } })
      .then((v) => live && setVerses(v))
      .catch((e) => live && setError(String(e.message ?? e)))
    return () => {
      live = false
    }
  }, [open, start, end, lang])

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">Read along</h2>
        {open && (
          <div className="flex gap-1 text-sm" role="group" aria-label="Translation">
            {(['en', 'ur', 'none'] as const).map((l) => (
              <button
                key={l}
                onClick={() => setLang(l)}
                className={cx('rounded-md px-2.5 py-1', lang === l ? 'bg-emerald-700 text-white' : 'bg-stone-100 hover:bg-stone-200')}
              >
                {l === 'en' ? 'English' : l === 'ur' ? 'اردو' : 'Arabic only'}
              </button>
            ))}
          </div>
        )}
      </div>
      {!open ? (
        <div className="mt-2">
          <p className="mb-3 text-sm text-stone-600">Show the Arabic text of this night’s recitation, with an optional translation.</p>
          <Button variant="secondary" onClick={() => setOpen(true)}>Show the text</Button>
        </div>
      ) : error ? (
        <p className="mt-3 text-red-700">{error}</p>
      ) : !verses ? (
        <p className="mt-3 text-stone-500">Loading…</p>
      ) : (
        <div className="mt-4 space-y-5">
          {verses.map((v) => {
            const ref = fromAyahId(v.id)
            const s = surahs[ref.surah - 1]
            return (
              <div key={v.id}>
                {ref.ayah === 1 && (
                  <div className="mb-4 mt-6 rounded-lg bg-emerald-50 py-3 text-center">
                    <div className="arabic text-2xl text-emerald-900">{s.name}</div>
                    <div className="text-sm text-emerald-800">{s.n}. {s.translit} — {s.meaning}</div>
                  </div>
                )}
                <p className="arabic text-right text-2xl text-stone-900">
                  {v.text} <span className="mx-1 text-base text-emerald-700">﴿{ref.ayah.toLocaleString('ar-EG')}﴾</span>
                </p>
                {lang !== 'none' && (
                  <p className={cx('mt-1 text-stone-700', lang === 'ur' && 'text-right')} dir={lang === 'ur' ? 'rtl' : 'ltr'}>
                    <span className="mr-1 text-xs text-stone-400">{ref.surah}:{ref.ayah}</span> {v.translation}
                  </p>
                )}
              </div>
            )
          })}
        </div>
      )}
    </Card>
  )
}
