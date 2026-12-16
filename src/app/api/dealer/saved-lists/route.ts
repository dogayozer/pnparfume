import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireCustomer } from '@/lib/customerAuth'

export const dynamic = 'force-dynamic'

const keyFor = (customerId: string) => `DEALER_SAVED_LISTS_${customerId}`

export async function GET(req: Request) {
  const auth = requireCustomer(req)
  if (!auth) return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 })

  try {
    const row = await prisma.scenarioRule.findUnique({ where: { rule_key: keyFor(auth.id) } })
    const lists = row?.description ? JSON.parse(row.description) : []
    return NextResponse.json(Array.isArray(lists) ? lists : [])
  } catch (e) {
    console.error('Fetch saved dealer lists error:', e)
    return NextResponse.json([])
  }
}

export async function PUT(req: Request) {
  const auth = requireCustomer(req)
  if (!auth) return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 })

  try {
    const body = await req.json()
    const lists = Array.isArray(body?.lists) ? body.lists.slice(0, 30) : []
    const key = keyFor(auth.id)
    await prisma.scenarioRule.upsert({
      where: { rule_key: key },
      update: { description: JSON.stringify(lists), is_active: true },
      create: {
        rule_key: key,
        rule_value: lists.length,
        description: JSON.stringify(lists),
        is_active: true,
      },
    })
    return NextResponse.json({ success: true, lists })
  } catch (e: any) {
    console.error('Save dealer lists error:', e)
    return NextResponse.json({ error: e?.message || 'Liste kaydedilemedi' }, { status: 500 })
  }
}
