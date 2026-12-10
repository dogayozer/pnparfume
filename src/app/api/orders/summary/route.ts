import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getTransferAccounts } from '@/lib/bankAccounts'
import { buildOrderSummary, readOrderView } from '@/lib/orderSummary'

export const dynamic = 'force-dynamic'

// Onay sayfası: yalnız siparişi oluşturan tarayıcının imzalı çerezindeki sipariş döner.
export async function GET(req: Request) {
  const headers = { 'Cache-Control': 'private, no-store' }
  const id = readOrderView(req)
  const order = id ? await prisma.order.findUnique({ where: { id } }) : null
  if (!order) return NextResponse.json({ error: 'Sipariş bulunamadı' }, { status: 404, headers })

  const accounts = order.status === 'awaiting_transfer'
    ? await getTransferAccounts(order.paymentMethod === 'bank_transfer_intl' ? 'intl' : 'tr')
    : []
  return NextResponse.json({ ...buildOrderSummary(order), accounts }, { headers })
}
