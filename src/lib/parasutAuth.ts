import crypto from 'crypto'
import { encryptSecret, decryptSecret } from '@/lib/parasutCrypto'

// Paraşüt OAuth2: Authorization Code + PKCE (S256). Admin bir kez "bağlan" der; refresh token
// tek satırlık ParasutAuth tablosunda AES-256-GCM ile şifreli saklanır, access token (~300 sn) önbelleklenir.

const AUTH_URL = 'https://id.parasut.com/realms/parasut/protocol/openid-connect/auth'
const TOKEN_URL = 'https://id.parasut.com/realms/parasut/protocol/openid-connect/token'
const REDIRECT_URI = 'https://pnparfume.com/api/parasut/callback'
const STATE_TTL_MS = 10 * 60 * 1000
const ACCESS_MARGIN_MS = 30 * 1000
const ROW_ID = 'singleton'

export class ParasutAuthError extends Error {}

export type ParasutAuthRow = {
  id: string
  refreshTokenEnc: string | null
  accessTokenEnc: string | null
  accessExpiresAt: Date | null
  pendingState: string | null
  pendingVerifier: string | null
  pendingAt: Date | null
  connectedAt: Date | null
  lastError: string | null
}

export type AuthDb = {
  parasutAuth: {
    findUnique(args: { where: { id: string } }): Promise<ParasutAuthRow | null>
    upsert(args: { where: { id: string }; create: Partial<ParasutAuthRow>; update: Partial<ParasutAuthRow> }): Promise<unknown>
    updateMany(args: { where: Partial<ParasutAuthRow>; data: Partial<ParasutAuthRow> }): Promise<{ count: number }>
  }
}

export type AuthDeps = {
  fetch: typeof fetch
  env: Record<string, string | undefined>
  now: () => Date
  db: AuthDb
}

async function resolveDeps(d?: Partial<AuthDeps>): Promise<AuthDeps> {
  return {
    fetch: d?.fetch ?? fetch,
    env: d?.env ?? process.env,
    now: d?.now ?? (() => new Date()),
    db: d?.db ?? ((await import('@/lib/prisma')).prisma as unknown as AuthDb),
  }
}

function clientCreds(env: AuthDeps['env']) {
  const id = env.PARASUT_CLIENT_ID
  const secret = env.PARASUT_CLIENT_SECRET
  if (!id || !secret) throw new ParasutAuthError('Paraşüt ayarı eksik (PARASUT_CLIENT_ID / PARASUT_CLIENT_SECRET)')
  return { id, secret }
}

const save = (db: AuthDb, data: Partial<ParasutAuthRow>) =>
  db.parasutAuth.upsert({ where: { id: ROW_ID }, create: { id: ROW_ID, ...data }, update: data })

export async function startConnect(deps?: Partial<AuthDeps>): Promise<{ url: string }> {
  const d = await resolveDeps(deps)
  const { id } = clientCreds(d.env)
  const state = crypto.randomBytes(24).toString('base64url')
  const verifier = crypto.randomBytes(32).toString('base64url')
  const challenge = crypto.createHash('sha256').update(verifier).digest('base64url')
  await save(d.db, { pendingState: state, pendingVerifier: verifier, pendingAt: d.now() })
  const q = new URLSearchParams({
    response_type: 'code',
    client_id: id,
    redirect_uri: REDIRECT_URI,
    scope: 'openid offline_access',
    state,
    code_challenge: challenge,
    code_challenge_method: 'S256',
  })
  return { url: `${AUTH_URL}?${q.toString().replace(/\+/g, '%20')}` }
}

type TokenResult = { ok: true; access: string; refresh: string; expiresInSec: number } | { ok: false; status: number; invalidGrant: boolean }

async function tokenRequest(d: AuthDeps, form: Record<string, string>): Promise<TokenResult> {
  const { id, secret } = clientCreds(d.env)
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 15_000)
  try {
    const res = await d.fetch(TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ ...form, client_id: id, client_secret: secret }).toString(),
      signal: ctrl.signal,
    })
    const json = (await res.json().catch(() => ({}))) as { access_token?: string; refresh_token?: string; expires_in?: number; error?: string }
    if (!res.ok) return { ok: false, status: res.status, invalidGrant: res.status === 400 && json.error === 'invalid_grant' }
    if (!json.access_token || !json.refresh_token) return { ok: false, status: res.status, invalidGrant: false }
    return { ok: true, access: json.access_token, refresh: json.refresh_token, expiresInSec: Number(json.expires_in) > 0 ? Number(json.expires_in) : 300 }
  } catch {
    throw new ParasutAuthError('Paraşüt token isteği ulaşamadı')
  } finally {
    clearTimeout(timer)
  }
}

const storeTokens = (d: AuthDeps, t: Extract<TokenResult, { ok: true }>, extra: Partial<ParasutAuthRow> = {}) =>
  save(d.db, {
    refreshTokenEnc: encryptSecret(t.refresh),
    accessTokenEnc: encryptSecret(t.access),
    accessExpiresAt: new Date(d.now().getTime() + t.expiresInSec * 1000),
    lastError: null,
    ...extra,
  })

export async function completeConnect(params: { code: string; state: string }, deps?: Partial<AuthDeps>): Promise<void> {
  const d = await resolveDeps(deps)
  const row = await d.db.parasutAuth.findUnique({ where: { id: ROW_ID } })
  const fresh = row?.pendingAt && d.now().getTime() - row.pendingAt.getTime() <= STATE_TTL_MS
  if (!row || !params.state || !row.pendingState || row.pendingState !== params.state || !row.pendingVerifier || !fresh) {
    throw new ParasutAuthError('Geçersiz veya süresi geçmiş bağlantı isteği')
  }
  // state tek kullanımlık: atomik olarak tüket, tüketemeyen (eşzamanlı ikinci çağrı) reddedilir.
  const verifier = row.pendingVerifier
  const claimed = await d.db.parasutAuth.updateMany({
    where: { id: ROW_ID, pendingState: params.state },
    data: { pendingState: null, pendingVerifier: null, pendingAt: null },
  })
  if (claimed.count !== 1) throw new ParasutAuthError('Geçersiz veya süresi geçmiş bağlantı isteği')

  const t = await tokenRequest(d, { grant_type: 'authorization_code', code: params.code, redirect_uri: REDIRECT_URI, code_verifier: verifier })
  if (!t.ok) throw new ParasutAuthError(`Paraşüt yetkilendirmeyi reddetti (${t.status})`)
  await storeTokens(d, t, { connectedAt: d.now() })
}

export async function getAccessToken(deps?: Partial<AuthDeps>): Promise<string> {
  const d = await resolveDeps(deps)
  let row = await d.db.parasutAuth.findUnique({ where: { id: ROW_ID } })
  if (!row?.refreshTokenEnc) throw new ParasutAuthError('Paraşüt bağlı değil')

  const cached = (r: ParasutAuthRow) =>
    r.accessTokenEnc && r.accessExpiresAt && r.accessExpiresAt.getTime() - d.now().getTime() > ACCESS_MARGIN_MS ? decryptSecret(r.accessTokenEnc) : null
  const hit = cached(row)
  if (hit) return hit

  let used = decryptSecret(row.refreshTokenEnc)
  for (let attempt = 0; attempt < 2; attempt++) {
    const t = await tokenRequest(d, { grant_type: 'refresh_token', refresh_token: used })
    if (t.ok) {
      await storeTokens(d, t)
      return t.access
    }
    if (t.invalidGrant) {
      // Başka bir örnek token'ı bu arada yenilemiş olabilir: satırı yeniden oku.
      row = await d.db.parasutAuth.findUnique({ where: { id: ROW_ID } })
      const again = row && cached(row)
      if (again) return again
      const latest = row?.refreshTokenEnc ? decryptSecret(row.refreshTokenEnc) : null
      if (latest && latest !== used && attempt === 0) {
        used = latest
        continue
      }
      await save(d.db, { lastError: 'Bağlantı koptu: Paraşüt yenileme anahtarını reddetti, yeniden bağlanın' })
      throw new ParasutAuthError('Paraşüt bağlantısı koptu, yeniden bağlanın')
    }
    throw new ParasutAuthError(`Paraşüt token yenilenemedi (${t.status})`)
  }
  throw new ParasutAuthError('Paraşüt token yenilenemedi')
}

export async function getConnectionStatus(deps?: Partial<AuthDeps>): Promise<{ connected: boolean; connectedAt: string | null; lastError: string | null }> {
  const d = await resolveDeps(deps)
  const row = await d.db.parasutAuth.findUnique({ where: { id: ROW_ID } })
  return {
    connected: !!row?.refreshTokenEnc && !row.lastError,
    connectedAt: row?.connectedAt ? row.connectedAt.toISOString() : null,
    lastError: row?.lastError ?? null,
  }
}
