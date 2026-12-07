import { Link, createFileRoute, redirect } from '@tanstack/react-router'
import { z } from 'zod'
import { getAdminData, getMasjidView } from '../fns/masjid.functions'
import { RecordNight } from '../components/admin/RecordNight'
import { ScheduleEditor } from '../components/admin/ScheduleEditor'
import { AnnouncementsPanel, HistoryPanel, NotesPanel, SettingsPanel, TeamPanel } from '../components/admin/Panels'
import { Badge, cx } from '../components/ui'

const TABS = [
  ['record', 'Record a night'],
  ['schedule', 'Schedule'],
  ['notes', 'Imam notes'],
  ['announcements', 'Announcements'],
  ['team', 'Team'],
  ['settings', 'Settings & sharing'],
  ['history', 'History'],
] as const
type Tab = (typeof TABS)[number][0]

export const Route = createFileRoute('/admin/$slug')({
  validateSearch: z.object({ tab: z.enum(TABS.map((t) => t[0]) as [Tab, ...Tab[]]).optional() }),
  beforeLoad: ({ context, params }) => {
    if (!context.viewer) throw redirect({ to: '/login', search: { redirect: `/admin/${params.slug}` } })
  },
  loader: async ({ params }) => {
    const [view, admin] = await Promise.all([getMasjidView({ data: { slug: params.slug } }), getAdminData({ data: { slug: params.slug } })])
    return { view, admin }
  },
  head: ({ loaderData }) => ({ meta: [{ title: loaderData ? `Manage ${loaderData.view.masjid.name}` : 'Manage masjid' }] }),
  component: AdminMasjid,
})

function AdminMasjid() {
  const { view, admin } = Route.useLoaderData()
  const { tab = 'record' } = Route.useSearch()
  const isAdmin = admin.role === 'admin'
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{view.masjid.name}</h1>
          <p className="text-sm text-stone-600">
            Ramadan {view.masjid.ramadanYear} · {view.masjid.rakaat} rakaat · <Badge tone={isAdmin ? 'emerald' : 'sky'}>{admin.role}</Badge>
          </p>
        </div>
        <Link to="/m/$slug" params={{ slug: view.masjid.slug }} className="text-sm font-medium text-emerald-700 hover:underline">
          View public page →
        </Link>
      </div>

      <nav className="mt-6 flex gap-1 overflow-x-auto border-b border-stone-200">
        {TABS.map(([id, label]) => (
          <Link
            key={id}
            to="/admin/$slug"
            params={{ slug: view.masjid.slug }}
            search={{ tab: id }}
            className={cx(
              '-mb-px whitespace-nowrap border-b-2 px-3 py-2 text-sm',
              tab === id ? 'border-emerald-600 font-medium text-emerald-800' : 'border-transparent text-stone-600 hover:text-stone-900',
            )}
          >
            {label}
          </Link>
        ))}
      </nav>

      <div className="mt-6">
        {tab === 'record' && <RecordNight key={view.masjid.slug} view={view} />}
        {tab === 'schedule' && <ScheduleEditor view={view} />}
        {tab === 'notes' && <NotesPanel view={view} />}
        {tab === 'announcements' && <AnnouncementsPanel view={view} />}
        {tab === 'team' && <TeamPanel slug={view.masjid.slug} members={admin.members} canManage={isAdmin} />}
        {tab === 'settings' && <SettingsPanel view={view} canManage={isAdmin} />}
        {tab === 'history' && <HistoryPanel history={admin.history} />}
      </div>
    </div>
  )
}
