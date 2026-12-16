import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/adminAuth'
import { getUserAllowedTabs } from '@/lib/adminPermissions'
import type { CostCalculatorPayload, CostCollection, LaborSettings } from '@/lib/costCalculator'

export const dynamic = 'force-dynamic'

const COST_KEY = 'COST_CALCULATOR_DATA'

const DEFAULT_LABOR: LaborSettings = {
  personelSayisi: 4,
  maas: 60000,
  elektrik: 7000,
  diger: 100000,
  aylikUretimAdedi: 10000,
}

const DEFAULT_COLLECTIONS: CostCollection[] = [
  {
    id: 'pn',
    name: 'PN',
    esansOrani: 15,
    esansKgFiyati: 75,
    ml: 50,
    alkolLtFiyati: 1.35,
    koliFiyati: 1,
    usdKuru: 45,
    satisFiyati: 499,
    komisyonOrani: 22,
    kdvOrani: 20,
    otvOrani: 20,
    kargoGideri: 110,
    items: [
      { id: 'sise', name: 'ŞİŞE', currency: 'USD', amount: 0.65 },
      { id: 'valf', name: 'VALF', currency: 'USD', amount: 0.15 },
      { id: 'kapak', name: 'KAPAK', currency: 'USD', amount: 0.20 },
      { id: 'kutu', name: 'KUTU', currency: 'TL', amount: 7.5 },
      { id: 'etiket', name: 'ETİKET', currency: 'USD', amount: 0.10 },
      { id: 'jelatin', name: 'JELATİN', currency: 'TL', amount: 0 },
      { id: 'barkod', name: 'BARKOD', currency: 'TL', amount: 0 },
    ],
  },
  {
    id: 'pien',
    name: 'PİEN',
    esansOrani: 20,
    esansKgFiyati: 150,
    ml: 50,
    alkolLtFiyati: 1.35,
    koliFiyati: 1,
    usdKuru: 45,
    satisFiyati: 600,
    komisyonOrani: 22,
    kdvOrani: 20,
    otvOrani: 20,
    kargoGideri: 110,
    items: [
      { id: 'sise', name: 'ŞİŞE', currency: 'USD', amount: 0.65 },
      { id: 'valf', name: 'VALF', currency: 'USD', amount: 0.15 },
      { id: 'kapak', name: 'KAPAK', currency: 'USD', amount: 0.25 },
      { id: 'kutu', name: 'KUTU', currency: 'TL', amount: 7.5 },
      { id: 'etiket', name: 'ETİKET', currency: 'USD', amount: 0.10 },
      { id: 'jelatin', name: 'JELATİN', currency: 'TL', amount: 0 },
      { id: 'barkod', name: 'BARKOD', currency: 'TL', amount: 0 },
    ],
  },
  {
    id: 'intens',
    name: 'INTENS',
    esansOrani: 30,
    esansKgFiyati: 150,
    ml: 50,
    alkolLtFiyati: 1.35,
    koliFiyati: 1,
    usdKuru: 45,
    satisFiyati: 900,
    komisyonOrani: 22,
    kdvOrani: 20,
    otvOrani: 20,
    kargoGideri: 110,
    items: [
      { id: 'sise', name: 'ŞİŞE', currency: 'USD', amount: 0.75 },
      { id: 'valf', name: 'VALF', currency: 'USD', amount: 0.15 },
      { id: 'kapak', name: 'KAPAK', currency: 'USD', amount: 0.35 },
      { id: 'kutu', name: 'KUTU', currency: 'TL', amount: 7.5 },
      { id: 'etiket', name: 'ETİKET', currency: 'USD', amount: 0.10 },
      { id: 'jelatin', name: 'JELATİN', currency: 'TL', amount: 0 },
      { id: 'barkod', name: 'BARKOD', currency: 'TL', amount: 0 },
    ],
  },
  {
    id: 'nis100',
    name: '100 ML NİŞ',
    esansOrani: 30,
    esansKgFiyati: 150,
    ml: 100,
    alkolLtFiyati: 1.35,
    koliFiyati: 1,
    usdKuru: 45,
    satisFiyati: 1750,
    komisyonOrani: 22,
    kdvOrani: 20,
    otvOrani: 20,
    kargoGideri: 110,
    items: [
      { id: 'sise', name: 'ŞİŞE', currency: 'USD', amount: 5.0 },
      { id: 'valf', name: 'VALF', currency: 'USD', amount: 0.15 },
      { id: 'kapak', name: 'KAPAK', currency: 'USD', amount: 0.15 },
      { id: 'kutu', name: 'KUTU', currency: 'TL', amount: 7.5 },
      { id: 'etiket', name: 'ETİKET', currency: 'USD', amount: 0.10 },
      { id: 'jelatin', name: 'JELATİN', currency: 'TL', amount: 0 },
      { id: 'barkod', name: 'BARKOD', currency: 'TL', amount: 0 },
    ],
  },
]

async function fetchLiveUsdTryRate(): Promise<{ rate: number | null; source: string | null }> {
  // 1) TCMB bugün XML (ForexSelling)
  try {
    const ctrl = new AbortController()
    const t = setTimeout(() => ctrl.abort(), 3500)
    const res = await fetch('https://www.tcmb.gov.tr/kurlar/today.xml', { signal: ctrl.signal, cache: 'no-store' })
    clearTimeout(t)
    if (res.ok) {
      const xml = await res.text()
      const m = xml.match(/<Currency[^>]*CurrencyCode="USD"[^>]*>[\s\S]*?<ForexSelling>([\d.]+)<\/ForexSelling>/)
      if (m && Number(m[1]) > 1) {
        return { rate: Math.round(Number(m[1]) * 100) / 100, source: 'TCMB' }
      }
    }
  } catch {
    // fallback'e geç
  }

  // 2) open.er-api.com fallback
  try {
    const ctrl = new AbortController()
    const t = setTimeout(() => ctrl.abort(), 3500)
    const res = await fetch('https://open.er-api.com/v6/latest/USD', { signal: ctrl.signal, cache: 'no-store' })
    clearTimeout(t)
    if (res.ok) {
      const j = (await res.json()) as { rates?: { TRY?: number } }
      const tryRate = Number(j?.rates?.TRY)
      if (tryRate > 1) {
        return { rate: Math.round(tryRate * 100) / 100, source: 'Piyasa (FX)' }
      }
    }
  } catch {
    // sessiz
  }

  return { rate: null, source: null }
}

export async function GET(req: Request) {
  const admin = requireAdmin(req)
  if (!admin) return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 })
  const allowed = await getUserAllowedTabs(admin.id)
  if (allowed !== null && !allowed.includes('cost-calc') && !allowed.includes('dealer')) {
    return NextResponse.json({ error: 'Maliyet Hesaplama sekmesine erişim yetkiniz yok' }, { status: 403 })
  }
  const live = await fetchLiveUsdTryRate()
  try {
    const row = await prisma.scenarioRule.findUnique({ where: { rule_key: COST_KEY } })
    if (row?.description) {
      const parsed = JSON.parse(row.description) as Partial<CostCalculatorPayload>
      return NextResponse.json({
        rateMode: parsed.rateMode === 'manual' ? 'manual' : 'auto',
        manualUsdKuru: Number(parsed.manualUsdKuru) || live.rate || 45,
        liveUsdKuru: live.rate,
        liveSource: live.source,
        labor: parsed.labor ?? DEFAULT_LABOR,
        collections: Array.isArray(parsed.collections) && parsed.collections.length > 0 ? parsed.collections : DEFAULT_COLLECTIONS,
      })
    }
    return NextResponse.json({
      rateMode: 'auto',
      manualUsdKuru: live.rate || 45,
      liveUsdKuru: live.rate,
      liveSource: live.source,
      labor: DEFAULT_LABOR,
      collections: DEFAULT_COLLECTIONS,
    })
  } catch (e) {
    console.error('Cost calculator GET error:', e)
    return NextResponse.json({
      rateMode: 'auto',
      manualUsdKuru: live.rate || 45,
      liveUsdKuru: live.rate,
      liveSource: live.source,
      labor: DEFAULT_LABOR,
      collections: DEFAULT_COLLECTIONS,
    })
  }
}

export async function PUT(req: Request) {
  const admin = requireAdmin(req)
  if (!admin) return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 })
  const allowed = await getUserAllowedTabs(admin.id)
  if (allowed !== null && !allowed.includes('cost-calc') && !allowed.includes('dealer')) {
    return NextResponse.json({ error: 'Maliyet Hesaplama sekmesine erişim yetkiniz yok' }, { status: 403 })
  }
  try {
    const body = (await req.json()) as CostCalculatorPayload
    if (!body || !body.labor || !Array.isArray(body.collections)) {
      return NextResponse.json({ error: 'Geçersiz veri formatı' }, { status: 400 })
    }
    await prisma.scenarioRule.upsert({
      where: { rule_key: COST_KEY },
      update: { description: JSON.stringify(body), is_active: true },
      create: { rule_key: COST_KEY, rule_value: 1, description: JSON.stringify(body), is_active: true },
    })
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error('Cost calculator PUT error:', e)
    return NextResponse.json({ error: 'Maliyet verileri kaydedilemedi' }, { status: 500 })
  }
}
