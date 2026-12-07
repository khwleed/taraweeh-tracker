import { Link, createFileRoute, useRouter } from '@tanstack/react-router'
import { getMasjidView, setAttendance, setFollow } from '../fns/masjid.functions'
import { formatDate } from '../lib/dates'
import { buildNights, khatmNight, personalProgress, recitedSoFar } from '../lib/view'
import { NightCalendar, juzLabel, pageLabel, rangeLabel } from '../components/NightBits'
import { Badge, Button, Card, ProgressBar, useAction } from '../components/ui'

export const Route = createFileRoute('/m/$slug/')({
  loader: ({ params }) => getMasjidView({ data: { slug: params.slug } }),
  head: ({ loaderData }) => ({ meta: [{ title: loaderData ? `${loaderData.masjid.name} · Taraweeh Tracker` : 'Taraweeh Tracker' }] }),
  component: MasjidPage,
})

function MasjidPage() {
  const view = Route.useLoaderData()
  const { masjid, viewer, todayNight } = view
  const router = useRouter()
  const nights = buildNights(masjid, view.nights, todayNight)
  const khatm = khatmNight(nights)
  const featuredN = Math.max(1, Math.min(30, todayNight))
  const featured = nights[featuredN - 1]
  const before = todayNight < 1
  const after = todayNight > 30 || (khatm !== null && todayNight > khatm)
  const progress = recitedSoFar(nights, todayNight)
  const { pending, run } = useAction()
  const attendedTonight = viewer.attended.includes(featuredN)

  const toggleAttend = () =>
    run(async () => {
      await setAttendance({ data: { slug: masjid.slug, n: featuredN, attended: !attendedTonight } })
      await router.invalidate()
    })

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">{masjid.name}</h1>
          <p className="mt-1 text-stone-600">
            {[masjid.address, masjid.city].filter(Boolean).join(', ')}
            {masjid.taraweehTime && <> · Taraweeh at {masjid.taraweehTime}</>}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Badge tone="emerald">{masjid.rakaat} rakaat</Badge>
            {masjid.witr > 0 && <Badge>Witr: {masjid.witr}</Badge>}
            <Badge>Ramadan {masjid.ramadanYear}</Badge>
            {khatm && <Badge tone="sky">Khatm on night {khatm}</Badge>}
          </div>
        </div>
        <div className="flex gap-2">
          {viewer.role && (
            <Link to="/admin/$slug" params={{ slug: masjid.slug }}>
              <Button variant="secondary">Manage</Button>
            </Link>
          )}
          {viewer.signedIn ? (
            <Button
              variant={viewer.following ? 'secondary' : 'primary'}
              disabled={pending}
              onClick={() =>
                run(async () => {
                  await setFollow({ data: { slug: masjid.slug, follow: !viewer.following } })
                  await router.invalidate()
                })
              }
            >
              {viewer.following ? 'Following ✓' : 'Follow'}
            </Button>
          ) : (
            <Link to="/signup" search={{ redirect: `/m/${masjid.slug}` }}>
              <Button variant="secondary">Track my attendance</Button>
            </Link>
          )}
        </div>
      </header>

      {view.updates[0] && (
        <div className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-2.5 text-sm text-sky-900">
          <strong>Schedule update:</strong> {view.updates[0].summary}
        </div>
      )}

      <Card className="border-emerald-200 bg-gradient-to-br from-emerald-50 to-white">
        {after ? (
          <div>
            <h2 className="text-xl font-semibold">Ramadan complete</h2>
            <p className="mt-1 text-stone-600">
              {khatm ? `The khatm was completed on night ${khatm}.` : 'This Ramadan’s Taraweeh has finished.'} May Allah accept it from all of us.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-center">
            <div>
              <div className="text-sm font-medium uppercase tracking-wide text-emerald-800">
                {before
                  ? `Ramadan begins in ${1 - todayNight} day${1 - todayNight === 1 ? '' : 's'} · First night`
                  : featured.actualEnd !== null
                    ? `Tonight · Night ${featuredN} · recited`
                    : `Tonight · Night ${featuredN}`}{' '}
                · {formatDate(featured.date)}
              </div>
              <h2 className="mt-1 text-2xl font-bold text-stone-900">{featured.cancelled ? 'No Taraweeh recitation tonight' : rangeLabel(featured)}</h2>
              {featured.end !== null && (
                <p className="mt-1 text-stone-600">
                  {juzLabel(featured.start, featured.end)} · {pageLabel(featured.start, featured.end)} · about {featured.pages.toFixed(0)} pages ·{' '}
                  {featured.rakaat} rakaat{featured.imamName && <> · led by {featured.imamName}</>}
                </p>
              )}
              {featured.note && <p className="mt-2 line-clamp-2 text-sm text-amber-900">Imam’s note: {featured.note}</p>}
            </div>
            <div className="flex flex-col gap-2">
              <Link to="/m/$slug/night/$n" params={{ slug: masjid.slug, n: String(featuredN) }}>
                <Button className="w-full">Summary & read along</Button>
              </Link>
              {viewer.signedIn && !before && (
                <Button variant="secondary" disabled={pending} onClick={toggleAttend}>
                  {attendedTonight ? 'Attended ✓' : 'I attended tonight'}
                </Button>
              )}
            </div>
          </div>
        )}
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <div className="flex items-baseline justify-between">
            <h2 className="font-semibold">Masjid progress</h2>
            <span className="text-sm text-stone-600">{Math.round(progress * 100)}% of the Quran</span>
          </div>
          <ProgressBar value={progress} label="Masjid progress" className="mt-3" />
          <p className="mt-2 text-sm text-stone-500">
            {khatm ? (before ? `Khatm planned for night ${khatm}.` : todayNight <= khatm ? `${khatm - todayNight} night${khatm - todayNight === 1 ? '' : 's'} until the khatm (night ${khatm}).` : '') : 'Khatm night not set.'}
          </p>
        </Card>
        <Card>
          <h2 className="font-semibold">Your progress</h2>
          {viewer.signedIn ? (
            <>
              <div className="mt-1 text-sm text-stone-600">
                You’ve heard {Math.round(personalProgress(nights, viewer.attended) * 100)}% of the Quran here · {viewer.attended.length} night
                {viewer.attended.length === 1 ? '' : 's'} attended
              </div>
              <ProgressBar value={personalProgress(nights, viewer.attended)} label="Your progress" className="mt-3" />
              <Link to="/me" className="mt-2 inline-block text-sm text-emerald-700 underline">See missed portions →</Link>
            </>
          ) : (
            <p className="mt-1 text-sm text-stone-600">
              <Link to="/signup" search={{ redirect: `/m/${masjid.slug}` }} className="text-emerald-700 underline">Create a free account</Link> to
              mark the nights you attend, keep a streak, and see which portions you missed.
            </p>
          )}
        </Card>
      </div>

      {view.announcements.length > 0 && (
        <Card>
          <h2 className="mb-2 font-semibold">Announcements</h2>
          <ul className="space-y-3">
            {view.announcements.map((a) => (
              <li key={a.id} className="border-l-2 border-emerald-500 pl-3">
                <p className="whitespace-pre-wrap">{a.body}</p>
                <p className="text-xs text-stone-500">{a.author} · {formatDate(a.createdAt.slice(0, 10))}</p>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <section>
        <h2 className="mb-3 text-lg font-semibold">Ramadan calendar</h2>
        <NightCalendar slug={masjid.slug} nights={nights} attended={viewer.attended} />
      </section>
    </div>
  )
}
