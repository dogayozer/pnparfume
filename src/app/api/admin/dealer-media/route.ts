import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/adminAuth'
import { getUserAllowedTabs } from '@/lib/adminPermissions'

export const dynamic = 'force-dynamic'

const MEDIA_KEY = 'DEALER_MEDIA_KIT'

export async function GET(req: Request) {
  const admin = requireAdmin(req)
  if (!admin) return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 })

  const allowed = await getUserAllowedTabs(admin.id)
  if (allowed !== null && !allowed.includes('dealer')) {
    return NextResponse.json({ error: 'Bayi Yönetimi yetkiniz yok' }, { status: 403 })
  }

  try {
    const row = await prisma.scenarioRule.findUnique({ where: { rule_key: MEDIA_KEY } })
    const items = row?.description ? JSON.parse(row.description) : []
    return NextResponse.json(Array.isArray(items) ? items : [])
  } catch (e) {
    console.error('Fetch dealer media error:', e)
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
    const list = Array.isArray(body?.items) ? body.items : []
    await prisma.scenarioRule.upsert({
      where: { rule_key: MEDIA_KEY },
      update: { description: JSON.stringify(list), is_active: true },
      create: {
        rule_key: MEDIA_KEY,
        rule_value: list.length,
        description: JSON.stringify(list),
        is_active: true,
      },
    })
    return NextResponse.json({ success: true, items: list })
  } catch (e: any) {
    console.error('Save dealer media error:', e)
    return NextResponse.json({ error: e?.message || 'İçerikler kaydedilemedi' }, { status: 500 })
  }
}
