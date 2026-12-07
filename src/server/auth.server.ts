import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { deleteCookie, getCookie, setCookie } from '@tanstack/react-start/server'
import { db } from './db.server'

const COOKIE = 'tt_session'
const SESSION_DAYS = 60

export type User = { id: number; email: string; name: string }

export function hashPassword(password: string): string {
  const salt = randomBytes(16)
  const hash = scryptSync(password, salt, 64)
  return `scrypt$${salt.toString('base64')}$${hash.toString('base64')}`
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, saltB64, hashB64] = stored.split('$')
  if (scheme !== 'scrypt') return false
  const expected = Buffer.from(hashB64, 'base64')
  const actual = scryptSync(password, Buffer.from(saltB64, 'base64'), expected.length)
  return timingSafeEqual(actual, expected)
}

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex')

export function startSession(userId: number) {
  const token = randomBytes(32).toString('base64url')
  const expires = Date.now() + SESSION_DAYS * 86400_000
  db().prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(sha256(token), userId, expires)
  setCookie(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_DAYS * 86400,
  })
}

export function endSession() {
  const token = getCookie(COOKIE)
  if (token) db().prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha256(token))
  deleteCookie(COOKIE, { path: '/' })
}

export function currentUser(): User | null {
  const token = getCookie(COOKIE)
  if (!token) return null
  const row = db()
    .prepare(
      `SELECT u.id, u.email, u.name, s.expires_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?`,
    )
    .get(sha256(token)) as (User & { expires_at: number }) | undefined
  if (!row || row.expires_at < Date.now()) return null
  return { id: row.id, email: row.email, name: row.name }
}

export function requireUser(): User {
  const user = currentUser()
  if (!user) throw new Error('Please sign in first.')
  return user
}

export type Role = 'admin' | 'imam'

export function roleIn(masjidId: number, userId: number): Role | null {
  const row = db().prepare('SELECT role FROM masjid_members WHERE masjid_id = ? AND user_id = ?').get(masjidId, userId) as
    | { role: Role }
    | undefined
  return row?.role ?? null
}

/** Throws unless the signed-in user has one of the given roles at the masjid. */
export function requireRole(masjidId: number, roles: Role[] = ['admin']): { user: User; role: Role } {
  const user = requireUser()
  const role = roleIn(masjidId, user.id)
  if (!role || !roles.includes(role)) throw new Error('You do not have permission to do that for this masjid.')
  return { user, role }
}
