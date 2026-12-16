import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireCustomer } from '@/lib/customerAuth'
import type { DealerDepositEntry } from '@/lib/dealerPrice'

const DEPOSITS_KEY = 'DEALER_DEPOSITS_LEDGER'

export async function POST(req: Request) {
  const auth = requireCustomer(req)
  if (!auth) return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 })

  const customer = await prisma.customer.findUnique({
    where: { id: auth.id },
    select: { id: true, name: true, email: true, is_dealer: true },
  })
  if (!customer?.is_dealer) {
    return NextResponse.json({ error: 'Yalnızca bayi hesapları talep oluşturabilir' }, { status: 403 })
  }

  try {
    const body = await req.json()
    const amountTL = Number(body?.amountTL)
    const description = String(body?.description || '').trim().slice(0, 400)
    if (!amountTL || amountTL <= 0) {
      return NextResponse.json({ error: 'Geçerli bir tutar giriniz' }, { status: 400 })
    }

    const row = await prisma.scenarioRule.findUnique({ where: { rule_key: DEPOSITS_KEY } })
    const existing: DealerDepositEntry[] = row?.description ? JSON.parse(row.description) : []
    const entry: DealerDepositEntry = {
      id: 'dep_' + Date.now(),
      customerId: customer.id,
      customerName: customer.name || customer.email,
      customerEmail: customer.email,
      type: 'overcharge_refund',
      amountTL,
      status: 'pending_refund',
      description: description || 'Fazla kredi kartı çekimi iade talebi',
      createdBy: 'dealer',
      createdAt: new Date().toISOString(),
    }
    const next = [entry, ...(Array.isArray(existing) ? existing : [])]
    await prisma.scenarioRule.upsert({
      where: { rule_key: DEPOSITS_KEY },
      update: { description: JSON.stringify(next), is_active: true },
      create: {
        rule_key: DEPOSITS_KEY,
        rule_value: next.length,
        description: JSON.stringify(next),
        is_active: true,
      },
    })
    return NextResponse.json({ success: true, entry })
  } catch (e: any) {
    console.error('Dealer deposit request error:', e)
    return NextResponse.json({ error: e?.message || 'Talep oluşturulamadı' }, { status: 500 })
  }
}
