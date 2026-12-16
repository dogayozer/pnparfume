import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/adminAuth'

export const dynamic = 'force-dynamic'

const CAMPAIGNS_KEY = 'DEALER_CAMPAIGNS'

export async function GET(req: Request) {
  const admin = requireAdmin(req)
  if (!admin) return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 })

  try {
    const row = await prisma.scenarioRule.findUnique({ where: { rule_key: CAMPAIGNS_KEY } })
    const campaigns = row?.description ? JSON.parse(row.description) : []
    return NextResponse.json(Array.isArray(campaigns) ? campaigns : [])
  } catch (e) {
    console.error('Fetch dealer campaigns error:', e)
    return NextResponse.json([])
  }
}

export async function PUT(req: Request) {
  const admin = requireAdmin(req)
  if (!admin) return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 })

  try {
    const body = await req.json()
    const list = Array.isArray(body?.campaigns) ? body.campaigns : []
    await prisma.scenarioRule.upsert({
      where: { rule_key: CAMPAIGNS_KEY },
      update: { description: JSON.stringify(list), is_active: true },
      create: {
        rule_key: CAMPAIGNS_KEY,
        rule_value: list.length,
        description: JSON.stringify(list),
        is_active: true,
      },
    })
    return NextResponse.json({ success: true, campaigns: list })
  } catch (e: any) {
    console.error('Save dealer campaigns error:', e)
    return NextResponse.json({ error: e?.message || 'Kampanyalar kaydedilemedi' }, { status: 500 })
  }
}
