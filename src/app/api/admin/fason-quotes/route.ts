import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/adminAuth'
import { getUserAllowedTabs } from '@/lib/adminPermissions'
import type { FasonQuote } from '@/lib/costCalculator'

export const dynamic = 'force-dynamic'

const FASON_KEY = 'FASON_QUOTES_DATA'

async function requireCostAccess(req: Request): Promise<{ id: string; actor: string } | NextResponse> {
  const admin = requireAdmin(req)
  if (!admin) return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 })
  const allowed = await getUserAllowedTabs(admin.id)
  if (allowed !== null && !allowed.includes('cost-calc')) {
    return NextResponse.json({ error: 'Maliyet ve teklif sekmesine erişim yetkiniz yok' }, { status: 403 })
  }
  const u = await prisma.adminUser.findUnique({ where: { id: admin.id }, select: { name: true, username: true } })
  const actor = u ? `${u.name} (@${u.username})` : admin.id
  return { id: admin.id, actor }
}

async function readQuotes(): Promise<FasonQuote[]> {
  const row = await prisma.scenarioRule.findUnique({ where: { rule_key: FASON_KEY } })
  if (!row?.description) return []
  try {
    const parsed = JSON.parse(row.description)
    return Array.isArray(parsed) ? (parsed as FasonQuote[]) : []
  } catch {
    return []
  }
}

async function writeQuotes(list: FasonQuote[]): Promise<void> {
  await prisma.scenarioRule.upsert({
    where: { rule_key: FASON_KEY },
    update: { description: JSON.stringify(list), is_active: true },
    create: { rule_key: FASON_KEY, rule_value: 1, description: JSON.stringify(list), is_active: true },
  })
}

export async function GET(req: Request) {
  const auth = await requireCostAccess(req)
  if (auth instanceof NextResponse) return auth
  const quotes = await readQuotes()
  return NextResponse.json({ quotes })
}

export async function POST(req: Request) {
  const auth = await requireCostAccess(req)
  if (auth instanceof NextResponse) return auth

  try {
    const body = (await req.json()) as Partial<FasonQuote>
    const now = new Date().toISOString()
    const quote: FasonQuote = {
      id: `fq_${Date.now()}`,
      title: String(body.title || 'Fason Üretim Teklifi').trim(),
      customerName: String(body.customerName || '').trim(),
      contactPerson: String(body.contactPerson || '').trim() || undefined,
      customerPhone: String(body.customerPhone || '').trim() || undefined,
      customerEmail: String(body.customerEmail || '').trim() || undefined,
      customerNote: String(body.customerNote || '').trim() || undefined,
      templateName: String(body.templateName || '').trim() || undefined,
      quantity: Number(body.quantity) || 1000,
      usdKuru: Number(body.usdKuru) || 45,
      esansOrani: Number(body.esansOrani) || 20,
      esansKgFiyati: Number(body.esansKgFiyati) || 150,
      ml: Number(body.ml) || 50,
      alkolLtFiyati: Number(body.alkolLtFiyati) || 1.35,
      koliFiyati: Number(body.koliFiyati) || 1,
      laborPerUnitTL: Number(body.laborPerUnitTL) || 0,
      items: Array.isArray(body.items) ? body.items : [],
      unitCostTL: Number(body.unitCostTL) || 0,
      unitOfferPriceTL: Number(body.unitOfferPriceTL) || 0,
      totalOfferPriceTL: Number(body.totalOfferPriceTL) || 0,
      unitProfitTL: Number(body.unitProfitTL) || 0,
      totalProfitTL: Number(body.totalProfitTL) || 0,
      includeVat: Boolean(body.includeVat),
      vatRate: Number(body.vatRate) || 20,
      createdBy: auth.actor,
      updatedBy: auth.actor,
      createdAt: now,
      updatedAt: now,
    }
    const list = await readQuotes()
    const next = [quote, ...list]
    await writeQuotes(next)
    return NextResponse.json({ quote, quotes: next })
  } catch (e) {
    console.error('Fason quote POST error:', e)
    return NextResponse.json({ error: 'Teklif kaydedilemedi' }, { status: 500 })
  }
}

export async function PUT(req: Request) {
  const auth = await requireCostAccess(req)
  if (auth instanceof NextResponse) return auth

  try {
    const body = (await req.json()) as Partial<FasonQuote>
    if (!body.id) return NextResponse.json({ error: 'Teklif ID gereklidir' }, { status: 400 })
    const list = await readQuotes()
    const idx = list.findIndex((q) => q.id === body.id)
    if (idx === -1) return NextResponse.json({ error: 'Teklif bulunamadı' }, { status: 404 })

    const prev = list[idx]
    const updated: FasonQuote = {
      ...prev,
      ...body,
      id: prev.id,
      createdBy: prev.createdBy,
      createdAt: prev.createdAt,
      updatedBy: auth.actor,
      updatedAt: new Date().toISOString(),
    }
    list[idx] = updated
    await writeQuotes(list)
    return NextResponse.json({ quote: updated, quotes: list })
  } catch (e) {
    console.error('Fason quote PUT error:', e)
    return NextResponse.json({ error: 'Teklif güncellenemedi' }, { status: 500 })
  }
}

export async function DELETE(req: Request) {
  const auth = await requireCostAccess(req)
  if (auth instanceof NextResponse) return auth

  try {
    const url = new URL(req.url)
    const id = url.searchParams.get('id') || ''
    if (!id) return NextResponse.json({ error: 'Teklif ID gereklidir' }, { status: 400 })
    const list = await readQuotes()
    const next = list.filter((q) => q.id !== id)
    await writeQuotes(next)
    return NextResponse.json({ ok: true, quotes: next })
  } catch (e) {
    console.error('Fason quote DELETE error:', e)
    return NextResponse.json({ error: 'Teklif silinemedi' }, { status: 500 })
  }
}
