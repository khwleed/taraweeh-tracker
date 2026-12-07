import { Link, createFileRoute, redirect } from '@tanstack/react-router'
import { getMyDashboard } from '../fns/masjid.functions'
import { formatDate } from '../lib/dates'
import { buildNights, personalProgress, recitedSoFar, streak } from '../lib/view'
import { rangeLabel } from '../components/NightBits'
import { Card, ProgressBar } from '../components/ui'

export const Route = createFileRoute('/me')({
  beforeLoad: ({ context }) => {
    if (!context.viewer) throw redirect({ to: '/login', search: { redirect: '/me' } })
  },
  loader: () => getMyDashboard(),
  head: () => ({ meta: [{ title: 'My Ramadan · Taraweeh Tracker' }] }),
  component: Me,
})

function Me() {
  const { user, masjids } = Route.useLoaderData()
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8">
      <h1 className="text-2xl font-bold">Assalamu alaikum, {user.name}</h1>
      {masjids.length === 0 && (
        <Card>
          <p className="text-stone-600">
            You aren’t following any masajid yet. <Link to="/" className="text-emerald-700 underline">Find your masjid</Link> and tap
            “Follow” or “I attended tonight”.
          </p>
        </Card>
      )}
      {masjids.map((view) => {
        const nights = buildNights(view.masjid, view.nights, view.todayNight)
        const att = view.viewer.attended
        const mine = personalProgress(nights, att)
        const theirs = recitedSoFar(nights, view.todayNight)
        const s = streak(att, view.todayNight)
        const missed = nights.filter((x) => x.end !== null && x.n < view.todayNight && !att.includes(x.n))
        return (
          <Card key={view.masjid.slug}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <Link to="/m/$slug" params={{ slug: view.masjid.slug }} className="text-lg font-semibold hover:text-emerald-700">
                {view.masjid.name}
              </Link>
              <span className="text-sm text-stone-500">{view.masjid.city}</span>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <Stat label="Nights attended" value={String(att.length)} />
              <Stat label="Current streak" value={`${s.current} night${s.current === 1 ? '' : 's'}`} />
              <Stat label="Best streak" value={`${s.best} night${s.best === 1 ? '' : 's'}`} />
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <div className="flex justify-between text-sm"><span>You’ve heard</span><span>{Math.round(mine * 100)}%</span></div>
                <ProgressBar value={mine} label="Your progress" className="mt-1" />
              </div>
              <div>
                <div className="flex justify-between text-sm text-stone-500"><span>Masjid has recited</span><span>{Math.round(theirs * 100)}%</span></div>
                <ProgressBar value={theirs} label="Masjid progress" className="mt-1 opacity-60" />
              </div>
            </div>

            <AttendanceStrip attended={att} todayNight={view.todayNight} />

            {missed.length > 0 && (
              <div className="mt-5">
                <h3 className="font-medium">Portions to catch up on</h3>
                <ul className="mt-2 divide-y divide-stone-100 text-sm">
                  {missed.map((x) => (
                    <li key={x.n} className="flex items-center justify-between py-1.5">
                      <span>
                        <span className="text-stone-500">Night {x.n} · {formatDate(x.date)} ·</span> {rangeLabel(x)}
                      </span>
                      <Link to="/m/$slug/night/$n" params={{ slug: view.masjid.slug, n: String(x.n) }} className="text-emerald-700 hover:underline">
                        Read
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Card>
        )
      })}
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-stone-50 p-3">
      <div className="text-xs text-stone-500">{label}</div>
      <div className="text-xl font-semibold">{value}</div>
    </div>
  )
}

function AttendanceStrip({ attended, todayNight }: { attended: number[]; todayNight: number }) {
  const set = new Set(attended)
  return (
    <div className="mt-4 flex flex-wrap gap-1" aria-label="Nights attended">
      {Array.from({ length: 30 }, (_, i) => i + 1).map((n) => (
        <span
          key={n}
          title={`Night ${n}${set.has(n) ? ' — attended' : ''}`}
          className={
            'flex h-6 w-6 items-center justify-center rounded text-[10px] ' +
            (set.has(n) ? 'bg-emerald-600 text-white' : n < todayNight ? 'bg-stone-200 text-stone-500' : n === todayNight ? 'border border-sky-400 text-sky-700' : 'bg-stone-100 text-stone-400')
          }
        >
          {n}
        </span>
      ))}
    </div>
  )
}
