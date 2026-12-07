// Fills the database with a demo: a masjid halfway through Ramadan, its team, and a follower.
// Run: npm run seed:demo   (wipes the database at DATABASE_PATH, default data/taraweeh.db)
//
// Demo accounts (password for all: ramadan123)
//   imam@demo.test   — admin of Masjid an-Noor
//   bilal@demo.test  — imam at Masjid an-Noor
//   aisha@demo.test  — follower with attendance history
import { rmSync } from 'node:fs'
import { resolve } from 'node:path'
import { nightDate, todayIn } from '../src/lib/dates'
import { formatRange } from '../src/lib/quran'
import { passagesInRange } from '../src/lib/quran/summaries'
import { adjust, generatePlan, resolve as resolveNights, type Night } from '../src/lib/schedule'

const DB_PATH = resolve(process.env.DATABASE_PATH ?? 'data/taraweeh.db')
for (const suffix of ['', '-wal', '-shm']) rmSync(DB_PATH + suffix, { force: true })

const { db } = await import('../src/server/db.server')
const { hashPassword } = await import('../src/server/password.server')

const TZ = 'Europe/London'
const TONIGHT = 15
const today = todayIn(TZ)
const firstNight = nightDate(today, 2 - TONIGHT) // so that today is night 15

const password = hashPassword('ramadan123')
const addUser = (name: string, email: string) =>
  Number(db().prepare('INSERT INTO users (email, name, password_hash) VALUES (?, ?, ?)').run(email, name, password).lastInsertRowid)

const yusuf = addUser('Imam Yusuf', 'imam@demo.test')
const bilal = addUser('Hafiz Bilal', 'bilal@demo.test')
const aisha = addUser('Aisha', 'aisha@demo.test')

function addMasjid(m: {
  slug: string
  name: string
  city: string
  address: string
  time: string
  rakaat: number
  preset: Parameters<typeof generatePlan>[0]['preset']
  snap: Parameters<typeof generatePlan>[0]['snap']
}) {
  return Number(
    db()
      .prepare(
        `INSERT INTO masjids (slug, name, city, address, timezone, taraweeh_time, rakaat, witr, ramadan_year, first_night_date, preset, snap)
         VALUES (?, ?, ?, ?, ?, ?, ?, 3, 2027, ?, ?, ?)`,
      )
      .run(m.slug, m.name, m.city, m.address, TZ, m.time, m.rakaat, firstNight, m.preset, m.snap).lastInsertRowid,
  )
}

const saveNights = (masjidId: number, nights: Night[]) => {
  const stmt = db().prepare(
    `INSERT INTO nights (masjid_id, n, planned_end, actual_end, cancelled) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (masjid_id, n) DO UPDATE SET planned_end = excluded.planned_end, actual_end = excluded.actual_end, cancelled = excluded.cancelled`,
  )
  for (const x of nights) stmt.run(masjidId, x.n, x.plannedEnd, x.actualEnd, x.cancelled ? 1 : 0)
}
const log = (masjidId: number, author: string, summary: string, isPublic = false) =>
  db().prepare('INSERT INTO changes (masjid_id, author, summary, public) VALUES (?, ?, ?, ?)').run(masjidId, author, summary, isPublic ? 1 : 0)

// ---------------------------------------------------------------------------------------------
// Masjid an-Noor: 20 rakaat, finishing on the 27th, halfway through Ramadan
// ---------------------------------------------------------------------------------------------
const noor = addMasjid({
  slug: 'masjid-an-noor',
  name: 'Masjid an-Noor',
  city: 'Leicester',
  address: '12 Mercy Lane',
  time: 'After Isha, 8:45pm',
  rakaat: 20,
  preset: 'finish-27',
  snap: 'ruku',
})
db().prepare(`INSERT INTO masjid_members (masjid_id, user_id, role) VALUES (?, ?, 'admin'), (?, ?, 'imam')`).run(noor, yusuf, noor, bilal)
log(noor, 'Imam Yusuf', 'Created the masjid and published the Ramadan schedule')

let nights = generatePlan({ preset: 'finish-27', snap: 'ruku', rakaat: 20, finishNight: 27 })
for (let n = 1; n < TONIGHT; n++) {
  const r = resolveNights(nights)
  const night = r[n - 1]
  let actual = night.end!
  let note: string | undefined
  if (n === 5) {
    // Read a little less; the next night simply picks up from here.
    actual = Math.max(night.start, actual - 12)
    note = 'Recorded night 5: stopped 12 ayat early; made it up on the next night'
  } else if (n === 9) {
    // A strong night: read further, then lighten the rest to keep the khatm on the 27th.
    actual += 25
  }
  nights = nights.map((x) => (x.n === n ? { ...x, actualEnd: actual } : x))
  if (n === 9) {
    nights = adjust(nights, 9, { kind: 'keep-finish' }, 'ruku')
    log(noor, 'Hafiz Bilal', 'Recorded night 9: read further than planned; kept the khatm on night 27 and lightened the remaining nights')
  } else log(noor, n % 2 ? 'Imam Yusuf' : 'Hafiz Bilal', note ?? `Recorded night ${n} as read as planned`)
}
saveNights(noor, nights)

// Who leads each night, and imam notes.
const details = db().prepare('UPDATE nights SET imam_name = ?, rakaat = ? WHERE masjid_id = ? AND n = ?')
for (let n = 1; n <= 30; n++) details.run(n % 2 ? 'Imam Yusuf' : 'Hafiz Bilal', null, noor, n)

const resolved = resolveNights(nights)
const noteFor = (n: number, text: (titles: string[], range: string) => string) => {
  const x = resolved[n - 1]
  const titles = passagesInRange(x.start, x.end!).map((p) => p.title)
  db()
    .prepare(`UPDATE nights SET note = ?, note_author = ?, note_updated_at = datetime('now') WHERE masjid_id = ? AND n = ?`)
    .run(text(titles, formatRange(x.start, x.end!)), n % 2 ? 'Imam Yusuf' : 'Hafiz Bilal', noor, n)
}
noteFor(1, () => 'Welcome to the first night of Taraweeh. We begin with al-Fatihah and al-Baqarah. Pray at your own pace, and may Allah accept our fasting and qiyam.')
noteFor(9, () => 'Alhamdulillah we read further than planned tonight. The rest of the schedule has been lightened slightly so we still complete the Quran on the 27th.')
noteFor(14, (t) => `Tonight’s highlights: ${t.slice(0, 3).join('; ')}. Try to read the translation before tomorrow’s Taraweeh.`)
noteFor(TONIGHT, (t, range) =>
  `Tonight we recite ${range}. ${t.length ? `Listen out for: ${t.slice(0, 3).join('; ')}.` : ''} We are now past the halfway point of the khatm — keep going!`,
)
noteFor(27, () => 'Khatm night, in shaa Allah. The du’a will be made after the final rakat. Please arrive early as the masjid will be full.')

db().prepare('INSERT INTO announcements (masjid_id, body, author) VALUES (?, ?, ?)').run(noor, 'Community iftar every Saturday in the main hall. All welcome — please bring a dish if you can.', 'Imam Yusuf')
db().prepare('INSERT INTO announcements (masjid_id, body, author) VALUES (?, ?, ?)').run(noor, 'Khatm du’a on the 27th night after Taraweeh. Bring the family!', 'Imam Yusuf')

// A follower who has attended most nights.
db().prepare('INSERT INTO follows (user_id, masjid_id) VALUES (?, ?)').run(aisha, noor)
const attend = db().prepare('INSERT INTO attendance (user_id, masjid_id, n) VALUES (?, ?, ?)')
for (const n of [1, 2, 3, 5, 6, 7, 8, 10, 11, 12, 13, 14]) attend.run(aisha, noor, n)

// ---------------------------------------------------------------------------------------------
// A second masjid so search has something to show: 8 rakaat, one juz a night
// ---------------------------------------------------------------------------------------------
const east = addMasjid({
  slug: 'east-side-islamic-centre',
  name: 'East Side Islamic Centre',
  city: 'Leicester',
  address: '4 Orchard Road',
  time: '9:15pm',
  rakaat: 8,
  preset: 'juz-30',
  snap: 'juz',
})
db().prepare(`INSERT INTO masjid_members (masjid_id, user_id, role) VALUES (?, ?, 'admin')`).run(east, yusuf)
let eastNights = generatePlan({ preset: 'juz-30', snap: 'juz', rakaat: 8, finishNight: 30 })
eastNights = eastNights.map((x) => (x.n < TONIGHT ? { ...x, actualEnd: x.plannedEnd } : x))
saveNights(east, eastNights)

console.log(`Seeded demo data. Tonight is night ${TONIGHT}; first Taraweeh was ${firstNight}.`)
console.log('Accounts (password ramadan123): imam@demo.test (admin), bilal@demo.test (imam), aisha@demo.test (follower)')
