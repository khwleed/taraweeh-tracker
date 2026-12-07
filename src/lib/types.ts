// Shared, client-safe types for data passed between server functions and pages.
import type { PresetId } from './schedule'
import type { SnapUnit } from './quran'

export type MasjidInfo = {
  id: number
  slug: string
  name: string
  city: string
  address: string
  timezone: string
  taraweehTime: string
  rakaat: number
  witr: number
  ramadanYear: number
  firstNightDate: string
  preset: PresetId
  snap: SnapUnit
  startAyah: number
}

export type NightRow = {
  n: number
  plannedEnd: number | null
  actualEnd: number | null
  cancelled: boolean
  rakaat: number | null
  imamName: string | null
  note: string | null
  noteAuthor: string | null
  noteUpdatedAt: string | null
}

export type Announcement = { id: number; body: string; author: string; createdAt: string }
export type Change = { id: number; author: string; summary: string; public: boolean; createdAt: string }

export type Viewer = { id: number; name: string; email: string } | null

export type MasjidView = {
  masjid: MasjidInfo
  nights: NightRow[]
  announcements: Announcement[]
  updates: Change[] // public schedule-change notices
  /** Night number whose Taraweeh is today in the masjid's timezone (may be < 1 or > 30). */
  todayNight: number
  viewer: {
    signedIn: boolean
    role: 'admin' | 'imam' | null
    following: boolean
    attended: number[]
  }
}

export type MasjidSummary = { slug: string; name: string; city: string; ramadanYear: number }
