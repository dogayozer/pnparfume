import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/adminAuth'
import { generateApiKey, parseScopes } from '@/lib/apiKeyCore'

const unauthorized = () => NextResponse.json({ error: 'Yetkisiz' }, { status: 401 })
const publicFields = { id: true, name: true, prefix: true, scopes: true, expiresAt: true, lastUsedAt: true, revokedAt: true, createdAt: true }

export async function GET(req: Request) {
  if (!requireAdmin(req)) return unauthorized()
  return NextResponse.json(await prisma.apiKey.findMany({ select: publicFields, orderBy: { createdAt: 'desc' } }))
}

export async function POST(req: Request) {
  if (!requireAdmin(req)) return unauthorized()
  const body = await req.json().catch(() => null)
  const name = String(body?.name ?? '').trim().slice(0, 80)
  const scopes = parseScopes(body?.scopes)
  const expiresAt = body?.expiresAt ? new Date(body.expiresAt) : null
  if (!name) return NextResponse.json({ error: 'Anahtar adı gerekli' }, { status: 400 })
  if (!scopes.length) return NextResponse.json({ error: 'En az bir yetki seçin' }, { status: 400 })
  if (expiresAt && !(expiresAt.getTime() > Date.now())) {
    return NextResponse.json({ error: 'Bitiş tarihi gelecekte olmalı' }, { status: 400 })
  }
  const { key, prefix, keyHash } = generateApiKey()
  await prisma.apiKey.create({ data: { name, prefix, keyHash, scopes: scopes.join(','), expiresAt } })
  // Anahtar yalnız bu yanıtta döner.
  return NextResponse.json({ key })
}

// İptal (kayıt silinmez, geri alınamaz).
export async function DELETE(req: Request) {
  if (!requireAdmin(req)) return unauthorized()
  const id = new URL(req.url).searchParams.get('id') ?? ''
  const { count } = await prisma.apiKey.updateMany({ where: { id, revokedAt: null }, data: { revokedAt: new Date() } })
  return count ? NextResponse.json({ ok: true }) : NextResponse.json({ error: 'Anahtar bulunamadı' }, { status: 404 })
}
