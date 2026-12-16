import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/adminAuth'
import { getUserAllowedTabs } from '@/lib/adminPermissions'

export const dynamic = 'force-dynamic'

const DEPOSITS_KEY = 'DEALER_DEPOSITS_LEDGER'

export async function GET(req: Request) {
  const admin = requireAdmin(req)
  if (!admin) return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 })

  const allowed = await getUserAllowedTabs(admin.id)
  if (allowed !== null && !allowed.includes('dealer')) {
    return NextResponse.json({ error: 'Bayi Yönetimi yetkiniz yok' }, { status: 403 })
  }

  try {
    const row = await prisma.scenarioRule.findUnique({ where: { rule_key: DEPOSITS_KEY } })
    const items = row?.description ? JSON.parse(row.description) : []
    return NextResponse.json(Array.isArray(items) ? items : [])
  } catch (e) {
    console.error('Fetch dealer deposits error:', e)
    return NextResponse.json([])
  }
}

export async function PUT(req: Request) {
  const admin = requireAdmin(req)
  if (!admin) return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 })

  const allowed = await getUserAllowedTabs(admin.id)
  if (allowed !== null && !allowed.includes('dealer')) {
    return NextResponse.json({ error: 'Bayi Yönetimi yetkiniz yok' }, { status: 403 })
  }

  try {
    const body = await req.json()
    const list = Array.isArray(body?.entries) ? body.entries : []
    await prisma.scenarioRule.upsert({
      where: { rule_key: DEPOSITS_KEY },
      update: { description: JSON.stringify(list), is_active: true },
      create: {
        rule_key: DEPOSITS_KEY,
        rule_value: list.length,
        description: JSON.stringify(list),
        is_active: true,
      },
    })
    return NextResponse.json({ success: true, entries: list })
  } catch (e: any) {
    console.error('Save dealer deposits error:', e)
    return NextResponse.json({ error: e?.message || 'Teminat kayıtları kaydedilemedi' }, { status: 500 })
  }
}
