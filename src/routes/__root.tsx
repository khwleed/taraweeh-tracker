/// <reference types="vite/client" />
import { HeadContent, Link, Outlet, Scripts, createRootRoute, useRouter } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { getViewer, logout } from '../fns/auth.functions'
import appCss from '../styles.css?url'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'Taraweeh Tracker' },
      { name: 'description', content: 'Follow the surahs and ayat recited each night of Taraweeh at your masjid.' },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
      { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Amiri+Quran&family=Inter:wght@400;500;600;700&display=swap' },
    ],
  }),
  beforeLoad: async () => ({ viewer: await getViewer() }),
  component: RootComponent,
  errorComponent: ({ error }) => (
    <RootDocument>
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-2xl font-semibold">Something went wrong</h1>
        <p className="mt-2 text-stone-600">{error instanceof Error ? error.message : String(error)}</p>
        <a href="/" className="mt-4 inline-block text-emerald-700 underline">Go home</a>
      </div>
    </RootDocument>
  ),
})

function RootComponent() {
  return (
    <RootDocument>
      <Header />
      <main>
        <Outlet />
      </main>
      <footer className="mx-auto max-w-5xl px-4 py-10 text-xs text-stone-500">
        Quran text and translations from the{' '}
        <a className="underline" href="https://quranenc.com" target="_blank" rel="noreferrer">Noble Qur’an Encyclopedia</a> via{' '}
        <a className="underline" href="https://github.com/risan/quran-json" target="_blank" rel="noreferrer">quran-json</a>{' '}
        (CC BY-SA 4.0). Page, juz and ruku divisions follow the Madani mushaf.
      </footer>
    </RootDocument>
  )
}

function Header() {
  const { viewer } = Route.useRouteContext()
  const router = useRouter()
  return (
    <header className="border-b border-stone-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center gap-4 px-4 py-3">
        <Link to="/" className="flex items-center gap-2 font-semibold text-emerald-800">
          <span aria-hidden className="text-xl">☾</span> Taraweeh Tracker
        </Link>
        <nav className="ml-auto flex items-center gap-4 text-sm">
          {viewer ? (
            <>
              <Link to="/me" className="hover:text-emerald-700" activeProps={{ className: 'text-emerald-700 font-medium' }}>My Ramadan</Link>
              <Link to="/admin" className="hover:text-emerald-700" activeProps={{ className: 'text-emerald-700 font-medium' }}>Masjid admin</Link>
              <button
                className="text-stone-500 hover:text-stone-800"
                onClick={async () => {
                  await logout()
                  await router.invalidate()
                  router.navigate({ to: '/' })
                }}
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link to="/admin" className="hover:text-emerald-700">For masajid</Link>
              <Link to="/login" className="rounded-md bg-emerald-700 px-3 py-1.5 font-medium text-white hover:bg-emerald-800">Sign in</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  )
}

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body className="min-h-screen">
        {children}
        <Scripts />
      </body>
    </html>
  )
}
