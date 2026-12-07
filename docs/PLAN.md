# Taraweeh Tracker — Product Plan

A website where people attending Taraweeh can follow which surahs and ayat their masjid recites each night of Ramadan.

Two sides:
- **Masjid side (admins / imams):** set up Ramadan, choose a pace, record what was actually recited, add notes.
- **Follower side (public):** see tonight's portion, overall progress, and a summary of what was read.

Core idea: track **the plan vs. what actually happened**, and let the schedule adapt.

---

## Guiding principles

- **Open by default.** Everything a masjid publishes (schedule, tonight's portion, progress, summaries, imam notes) is viewable without signing up.
- **Accounts only for personal features** — attendance/habit tracking, personal progress, reminders. Never a sign-up wall in front of public information.
- **Simple for admins.** Nightly update should take seconds.

---

## 1. Masjid side

### Masjid setup
- Profile: name, location, Taraweeh time.
- **Rakaat:** 8, 20, or custom; plus Witr. Can be overridden per night (e.g. extra qiyam in the last 10 nights, a shorter night).
- Multiple admins (imam, committee, volunteer) and multiple imams; show who leads each night.
- Choice of mushaf for page numbers (Madani 15-line or Indo-Pak).

### Pace presets

| Preset | Typical approach |
|---|---|
| 1 juz per night, finish on the 30th | Most common; night 30 acts as buffer if Ramadan is 29 days |
| Finish on the 29th | Slightly more than a juz on some nights |
| Finish on the 27th | ~1.25 juz/night or heavier early nights; aims at Laylat al-Qadr |
| Ruku-based (Indo-Pak) | One ruku per rakat; 20 rakaat/night finishes around the 27th |
| Faster khatm (10/15/20 nights) | Shabina-style or accelerated programs |
| Haramain style | Taraweeh all month plus late-night qiyam in last 10 nights, finish ~29th |
| Custom | Target night, start point, split by juz / page / ruku / even spread, or hand-edit |

- Generates a night-by-night schedule to preview and adjust before publishing.
- Option to end nights at natural stopping points (end of surah / ruku / page).
- Rakaat count feeds into the schedule (e.g. ruku-per-rakat), shown to followers, and can give an estimated end time.

### Nightly update and schedule editing
- One-tap "followed the plan", or enter where the imam actually stopped (surah + ayah).
- Difference shown clearly ("2 pages more than planned", "half a juz less").
- Admin chooses how to react, with a before/after preview:

| Read more | Read less |
|---|---|
| Keep finish night, lighten remaining nights | Keep finish night, spread shortfall over remaining nights |
| Finish earlier | Make it up on one chosen night |
| Keep as buffer | Move finish night later |

- Hand-edit any upcoming night; following nights adjust so nothing is skipped or repeated.
- Correct past nights.
- Warnings (e.g. khatm past night 30, one night far heavier than others).
- Change history (who changed what, when).
- Mark nights cancelled/changed; post announcements (e.g. khatm du'a night).

### Imam notes
- Imams can add their own notes to any night: reflections, context on the passage, ayat to ponder, reminders.
- Shown alongside the standard daily summary, clearly labelled as from the imam.
- Can be written ahead of time or after the night.

---

## 2. Follower side

### Public (no account)
- Find a masjid by search, location, QR code, or shared link.
- **Tonight card:** surahs, ayat range, pages, juz, rakaat, imam. Shows planned portion before prayer, actual after the update.
- Read along: Arabic text of tonight's portion, optional translation.
- Progress bar through the whole Quran, Ramadan calendar (done / tonight / upcoming, planned vs. actual), khatm countdown.
- Schedule-change notices ("Khatm now on the 29th").
- **Daily summary:** surahs covered (started / continued / completed), main themes and stories, notable ayat — prepared in advance for the whole Quran — plus the imam's notes.

### With an account (optional)
- Follow masajid.
- Mark nights attended — habit tracker / streak.
- Personal progress bar: how much of the Quran you've heard this Ramadan.
- Missed portions list to catch up on.
- Reminders before Taraweeh with tonight's portion.

---

## 3. Later ideas
- Masjid display / projector mode.
- Per-rakat breakdown of tonight's portion.
- Compare masajid nearby by pace / khatm night.
- Reuse last year's plan; archive past Ramadans.
- Arabic, Urdu and other interface languages.
- WhatsApp / SMS updates.

---

## First version (MVP)
1. Admin creates a masjid, sets rakaat, picks a preset pace and tweaks it.
2. Admin posts each night's actual stopping point; schedule adapts with the options above.
3. Imams add nightly notes.
4. Public masjid page: tonight, progress, calendar, daily summary + imam notes — no sign-up.
5. Optional follower accounts: attendance tracker and personal progress.
