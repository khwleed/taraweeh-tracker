import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { z } from 'zod'
import { searchMasjids } from '../fns/masjid.functions'
import { Button, Card, Input } from '../components/ui'

export const Route = createFileRoute('/')({
  validateSearch: z.object({ q: z.string().optional() }),
  loaderDeps: ({ search }) => ({ q: search.q ?? '' }),
  loader: ({ deps }) => searchMasjids({ data: { q: deps.q } }),
  component: Home,
})

function Home() {
  const results = Route.useLoaderData()
  const { q = '' } = Route.useSearch()
  const navigate = useNavigate({ from: '/' })
  const [text, setText] = useState(q)
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <section className="text-center">
        <h1 className="text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">Follow the Quran through Taraweeh</h1>
        <p className="mx-auto mt-3 max-w-2xl text-stone-600">
          See which surahs and ayat your masjid recites each night of Ramadan, how far through the khatm they are, and a short
          summary of what was read. No sign-up needed.
        </p>
        <form
          className="mx-auto mt-6 flex max-w-lg gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            navigate({ search: { q: text || undefined } })
          }}
        >
          <Input placeholder="Search by masjid name or city" value={text} onChange={(e) => setText(e.target.value)} aria-label="Search masajid" />
          <Button type="submit">Search</Button>
        </form>
      </section>

      <section className="mt-10">
        <h2 className="mb-3 text-lg font-semibold">{q ? `Results for “${q}”` : 'Masajid'}</h2>
        {results.length === 0 ? (
          <p className="text-stone-500">No masajid found{q ? ' — try another name or city' : ' yet'}.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((m) => (
              <Link key={m.slug} to="/m/$slug" params={{ slug: m.slug }}>
                <Card className="h-full transition hover:border-emerald-500">
                  <div className="font-semibold">{m.name}</div>
                  <div className="text-sm text-stone-500">{m.city || '—'} · Ramadan {m.ramadanYear}</div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="mt-12 grid gap-4 sm:grid-cols-2">
        <Card>
          <h3 className="font-semibold">For people at the masjid</h3>
          <p className="mt-1 text-sm text-stone-600">
            Open your masjid’s page to see tonight’s portion, read along in Arabic with a translation, and catch up on nights
            you missed. Create a free account if you’d like to track the nights you attend.
          </p>
        </Card>
        <Card>
          <h3 className="font-semibold">For masajid</h3>
          <p className="mt-1 text-sm text-stone-600">
            Choose a pace — one juz a night, finish on the 27th, one ruku per rakat and more — then update each night in a tap.
            The schedule adjusts if the imam reads more or less.
          </p>
          <Link to="/admin/new" className="mt-3 inline-block text-sm font-medium text-emerald-700 underline">Set up your masjid →</Link>
        </Card>
      </section>
    </div>
  )
}
