# Taraweeh Tracker

A website that lets people at the masjid follow which surahs and ayat are recited each night of Taraweeh during Ramadan.

- **Masjid side:** set up Ramadan (rakaat, dates, pace), record what was actually recited each night, adjust the schedule when the imam reads more or less, write imam notes, post announcements, and share a link or QR code.
- **Follower side:** no sign-up needed to see tonight’s portion, the Ramadan calendar, progress through the khatm, a summary of each night and the Arabic text with English or Urdu translation. An optional account adds attendance tracking, streaks, personal progress and a list of missed portions.

See [docs/PLAN.md](docs/PLAN.md) for the product plan.

## Running it

Requires Node 22+.

```bash
npm install
npm run dev        # http://localhost:3000
```

Production:

```bash
npm run build
npm start          # serves on port 3000 (set PORT to change)
```

To try it with demo data (a masjid on night 15 of Ramadan, its imams and a follower), run `npm run seed:demo` before starting. It wipes the database and prints the demo logins (password `ramadan123` for all).

Data is stored in SQLite at `data/taraweeh.db` (override with `DATABASE_PATH`). The schema is created automatically on first start.

```bash
npm test           # schedule engine and Quran data tests
npm run typecheck
```

## How it’s built

- [TanStack Start](https://tanstack.com/start) (React, file-based routes in `src/routes`, server functions in `src/fns`)
- SQLite via `better-sqlite3` (`src/server/db.server.ts`); email/password accounts with scrypt-hashed passwords and cookie sessions
- Tailwind CSS
- `src/lib/quran` — Quran structure (surahs, juz, pages, rukus) and the prepared surah overviews and key passages used in nightly summaries
- `src/lib/schedule.ts` — pace presets, plan generation and the “read more / read less” adjustments

A schedule stores only where each night is planned to end (and where it actually ended). Each night starts where the previous one really stopped, so edits can never skip or repeat ayat.

## Data sources

- Quran text (Uthmani) and translations: [quran-json](https://github.com/risan/quran-json), sourced from the Noble Qur’an Encyclopedia — CC BY-SA 4.0.
- Juz, page, ruku and hizb divisions (Madani mushaf): [quran-meta](https://github.com/quran-center/quran-meta) — MIT. Regenerate `src/lib/quran/meta.json` with `npm run gen:quran-meta`.
