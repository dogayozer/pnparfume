import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/adminAuth'
import { createParasutDraftInvoice } from '@/lib/parasutDraftInvoice'
import { trOnlyGuard } from '@/lib/siteGuards'

// Admin "Fatura aç / Yeniden dene": siparişin Paraşüt taslak faturasını (tekrar) açmayı dener.
// Zaten faturası varsa ikinci fatura açılmaz (createParasutDraftInvoice bunu garanti eder).
export async function POST(req: Request) {
  const blocked = trOnlyGuard()
  if (blocked) return blocked
  if (!requireAdmin(req)) return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 })
  let orderId: unknown
  try {
    orderId = (await req.json())?.orderId
  } catch {
    orderId = undefined
  }
  if (typeof orderId !== 'string' || !orderId) return NextResponse.json({ error: 'Sipariş ID gereklidir' }, { status: 400 })

  const result = await createParasutDraftInvoice(orderId)
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { parasutInvoiceId: true, parasutStatus: true, parasutError: true },
  })
  return NextResponse.json({ ...result, order })
}
