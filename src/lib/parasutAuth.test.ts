import test from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'crypto'
import { startConnect, completeConnect, getAccessToken, getConnectionStatus, ParasutAuthError, type ParasutAuthRow } from './parasutAuth'
import { encryptSecret, decryptSecret } from './parasutCrypto'

process.env.SESSION_SECRET = 'test-secret'

const ENV = { PARASUT_CLIENT_ID: 'API-Client-X', PARASUT_CLIENT_SECRET: 'SECRET-XYZ', PARASUT_COMPANY_ID: '520170' }
const REDIRECT = 'https://pnparfume.com/api/parasut/callback'

function makeDb(initial?: Partial<ParasutAuthRow>) {
  const state: { row: ParasutAuthRow | null } = {
    row: initial
      ? { id: 'singleton', refreshTokenEnc: null, accessTokenEnc: null, accessExpiresAt: null, pendingState: null, pendingVerifier: null, pendingAt: null, connectedAt: null, lastError: null, ...initial }
      : null,
  }
  const db = {
    parasutAuth: {
      findUnique: async () => (state.row ? { ...state.row } : null),
      upsert: async ({ create, update }: { create: Partial<ParasutAuthRow>; update: Partial<ParasutAuthRow> }) => {
        state.row = state.row
          ? { ...state.row, ...update }
          : { id: 'singleton', refreshTokenEnc: null, accessTokenEnc: null, accessExpiresAt: null, pendingState: null, pendingVerifier: null, pendingAt: null, connectedAt: null, lastError: null, ...create }
        return state.row
      },
      updateMany: async ({ where, data }: { where: Partial<ParasutAuthRow>; data: Partial<ParasutAuthRow> }) => {
        if (!state.row) return { count: 0 }
        for (const [k, v] of Object.entries(where)) if ((state.row as Record<string, unknown>)[k] !== v) return { count: 0 }
        state.row = { ...state.row, ...data }
        return { count: 1 }
      },
    },
  }
  return { state, db }
}

type Call = { url: string; body: URLSearchParams }
function makeFetch(responses: { status: number; json: unknown }[], calls: Call[], onCall?: (n: number) => void) {
  let n = 0
  return (async (url: string, init?: RequestInit) => {
    calls.push({ url: String(url), body: new URLSearchParams(String(init?.body ?? '')) })
    onCall?.(n)
    const r = responses[Math.min(n++, responses.length - 1)]
    return { ok: r.status >= 200 && r.status < 300, status: r.status, json: async () => r.json } as Response
  }) as unknown as typeof fetch
}

const t0 = new Date('2026-12-01T10:00:00Z')
const tokenOk = (a: string, r: string) => ({ status: 200, json: { access_token: a, refresh_token: r, expires_in: 300 } })

test('startConnect: S256 PKCE yetkilendirme adresi ve bekleyen state yazılır', async () => {
  const { state, db } = makeDb()
  const { url } = await startConnect({ db, env: ENV, now: () => t0 })
  const u = new URL(url)
  assert.equal(u.origin + u.pathname, 'https://id.parasut.com/realms/parasut/protocol/openid-connect/auth')
  assert.equal(u.searchParams.get('response_type'), 'code')
  assert.equal(u.searchParams.get('client_id'), 'API-Client-X')
  assert.equal(u.searchParams.get('redirect_uri'), REDIRECT)
  assert.equal(u.searchParams.get('scope'), 'openid offline_access')
  assert.equal(u.searchParams.get('code_challenge_method'), 'S256')
  const verifier = state.row!.pendingVerifier!
  assert.equal(u.searchParams.get('code_challenge'), crypto.createHash('sha256').update(verifier).digest('base64url'))
  assert.equal(u.searchParams.get('state'), state.row!.pendingState)
  assert.ok(!url.includes('SECRET-XYZ'))
})

test('completeConnect: kod token ile değişir, tokenlar şifreli yazılır, state tek kullanımlık', async () => {
  const { state, db } = makeDb()
  const { url } = await startConnect({ db, env: ENV, now: () => t0 })
  const st = new URL(url).searchParams.get('state')!
  const verifier = state.row!.pendingVerifier!
  const calls: Call[] = []
  await completeConnect({ code: 'CODE1', state: st }, { db, env: ENV, now: () => t0, fetch: makeFetch([tokenOk('AT1', 'RT1')], calls) })
  assert.equal(calls[0].url, 'https://id.parasut.com/realms/parasut/protocol/openid-connect/token')
  assert.equal(calls[0].body.get('grant_type'), 'authorization_code')
  assert.equal(calls[0].body.get('code'), 'CODE1')
  assert.equal(calls[0].body.get('code_verifier'), verifier)
  assert.equal(calls[0].body.get('redirect_uri'), REDIRECT)
  assert.notEqual(state.row!.refreshTokenEnc, 'RT1')
  assert.equal(decryptSecret(state.row!.refreshTokenEnc!), 'RT1')
  assert.equal(decryptSecret(state.row!.accessTokenEnc!), 'AT1')
  assert.equal(state.row!.pendingState, null)
  assert.equal(state.row!.pendingVerifier, null)
  await assert.rejects(
    completeConnect({ code: 'CODE1', state: st }, { db, env: ENV, now: () => t0, fetch: makeFetch([tokenOk('AT2', 'RT2')], []) }),
    ParasutAuthError,
  )
})

test('completeConnect: yanlış veya süresi geçmiş state reddedilir, token yazılmaz', async () => {
  const { state, db } = makeDb()
  const { url } = await startConnect({ db, env: ENV, now: () => t0 })
  const st = new URL(url).searchParams.get('state')!
  const calls: Call[] = []
  await assert.rejects(completeConnect({ code: 'C', state: 'sahte' }, { db, env: ENV, now: () => t0, fetch: makeFetch([tokenOk('A', 'R')], calls) }), ParasutAuthError)
  const later = new Date(t0.getTime() + 11 * 60 * 1000)
  await assert.rejects(completeConnect({ code: 'C', state: st }, { db, env: ENV, now: () => later, fetch: makeFetch([tokenOk('A', 'R')], calls) }), ParasutAuthError)
  assert.equal(calls.length, 0)
  assert.equal(state.row!.refreshTokenEnc, null)
})

test('getAccessToken: geçerli access token varsa ağ çağrısı yapılmaz', async () => {
  const { db } = makeDb({ refreshTokenEnc: encryptSecret('RT1'), accessTokenEnc: encryptSecret('AT1'), accessExpiresAt: new Date(t0.getTime() + 120_000) })
  const calls: Call[] = []
  const tok = await getAccessToken({ db, env: ENV, now: () => t0, fetch: makeFetch([tokenOk('X', 'Y')], calls) })
  assert.equal(tok, 'AT1')
  assert.equal(calls.length, 0)
})

test('getAccessToken: süresi dolunca yeniler ve DÖNEN yeni refresh token kaydedilir', async () => {
  const { state, db } = makeDb({ refreshTokenEnc: encryptSecret('RT1'), accessTokenEnc: encryptSecret('AT1'), accessExpiresAt: new Date(t0.getTime() - 1000) })
  const calls: Call[] = []
  const tok = await getAccessToken({ db, env: ENV, now: () => t0, fetch: makeFetch([tokenOk('AT2', 'RT2')], calls) })
  assert.equal(tok, 'AT2')
  assert.equal(calls[0].body.get('grant_type'), 'refresh_token')
  assert.equal(calls[0].body.get('refresh_token'), 'RT1')
  assert.equal(calls[0].body.get('client_secret'), 'SECRET-XYZ')
  assert.equal(decryptSecret(state.row!.refreshTokenEnc!), 'RT2')
  assert.equal(decryptSecret(state.row!.accessTokenEnc!), 'AT2')
  assert.equal(state.row!.accessExpiresAt!.getTime(), t0.getTime() + 300_000)
})

test('getAccessToken: eşzamanlı yenileme (invalid_grant + token değişmiş) yeni tokenla bir kez daha dener', async () => {
  const { state, db } = makeDb({ refreshTokenEnc: encryptSecret('RT-OLD'), accessExpiresAt: new Date(t0.getTime() - 1000) })
  const calls: Call[] = []
  const f = makeFetch([{ status: 400, json: { error: 'invalid_grant' } }, tokenOk('AT-N', 'RT-N2')], calls, (n) => {
    if (n === 0) state.row!.refreshTokenEnc = encryptSecret('RT-NEW') // başka örnek yenilemiş
  })
  const tok = await getAccessToken({ db, env: ENV, now: () => t0, fetch: f })
  assert.equal(tok, 'AT-N')
  assert.equal(calls.length, 2)
  assert.equal(calls[1].body.get('refresh_token'), 'RT-NEW')
})

test('getAccessToken: kalıcı invalid_grant → ParasutAuthError, lastError yazılır, bağlantı kopuk görünür', async () => {
  const { state, db } = makeDb({ refreshTokenEnc: encryptSecret('RT-OLD'), accessExpiresAt: new Date(t0.getTime() - 1000), connectedAt: t0 })
  const calls: Call[] = []
  await assert.rejects(getAccessToken({ db, env: ENV, now: () => t0, fetch: makeFetch([{ status: 400, json: { error: 'invalid_grant' } }], calls) }), ParasutAuthError)
  assert.equal(calls.length, 1)
  assert.ok(state.row!.lastError)
  const st = await getConnectionStatus({ db, env: ENV, now: () => t0 })
  assert.equal(st.connected, false)
})

test('getAccessToken: hiç bağlanılmadıysa ParasutAuthError("Paraşüt bağlı değil")', async () => {
  const { db } = makeDb()
  await assert.rejects(getAccessToken({ db, env: ENV, now: () => t0, fetch: makeFetch([], []) }), /Paraşüt bağlı değil/)
})

test('hata mesajlarında client secret ve token geçmez', async () => {
  const { db } = makeDb({ refreshTokenEnc: encryptSecret('RT-SIR'), accessExpiresAt: new Date(t0.getTime() - 1000) })
  try {
    await getAccessToken({ db, env: ENV, now: () => t0, fetch: makeFetch([{ status: 500, json: { error: 'boom', client_secret: 'SECRET-XYZ', refresh_token: 'RT-SIR' } }], []) })
    assert.fail('hata bekleniyordu')
  } catch (e) {
    const msg = (e as Error).message
    assert.ok(!msg.includes('SECRET-XYZ') && !msg.includes('RT-SIR'))
  }
})

test('ayar eksikse (client id/secret) ParasutAuthError', async () => {
  const { db } = makeDb()
  await assert.rejects(startConnect({ db, env: {}, now: () => t0 }), /ayar/i)
})
