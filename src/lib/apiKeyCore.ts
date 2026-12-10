// Dış uygulamalar için API anahtarı kuralları (saf; DB yok). Anahtarın kendisi saklanmaz, yalnız SHA-256 özeti.
import { createHash, randomBytes } from 'node:crypto'

export const API_SCOPES = ['orders:read', 'products:read'] as const
export type ApiScope = (typeof API_SCOPES)[number]

export const hashApiKey = (key: string) => createHash('sha256').update(key).digest('hex')

export function generateApiKey(): { key: string; prefix: string; keyHash: string } {
  const key = `pnk_${randomBytes(32).toString('base64url')}`
  return { key, prefix: key.slice(0, 8), keyHash: hashApiKey(key) }
}

// Yalnız başlıktan okunur; URL'de anahtar kabul edilmez (loglara düşer).
export function readApiKey(req: Request): string | null {
  const bearer = req.headers.get('authorization')?.match(/^Bearer\s+(\S+)$/i)?.[1]
  const key = req.headers.get('x-api-key')?.trim() || bearer
  return key?.startsWith('pnk_') ? key : null
}

export const parseScopes = (v: unknown): ApiScope[] => (Array.isArray(v) ? API_SCOPES.filter((s) => v.includes(s)) : [])

export function apiKeyProblem(
  row: { scopes: string; revokedAt: Date | null; expiresAt: Date | null } | null,
  scope: ApiScope,
  now: Date,
): { status: 401 | 403; error: string } | null {
  if (!row || row.revokedAt || (row.expiresAt && row.expiresAt <= now)) {
    return { status: 401, error: 'API anahtarı geçersiz, iptal edilmiş ya da süresi dolmuş' }
  }
  if (!row.scopes.split(',').includes(scope)) return { status: 403, error: `Bu anahtarda ${scope} yetkisi yok` }
  return null
}
