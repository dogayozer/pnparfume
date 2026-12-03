import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/adminAuth'
import { istanbulDayRange, summarizeOrders } from '@/lib/trendyolSync'
import { trOnlyGuard } from '@/lib/siteGuards'

export const dynamic = 'force-dynamic'

// Seçilen İstanbul gününün Trendyol siparişleri + gün özeti. `date=YYYY-MM-DD`, boşsa bugün.
export async function GET(req: Request) {
  const blocked = trOnlyGuard()
  if (blocked) return blocked
  if (!requireAdmin(req)) return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 })
  const url = new URL(req.url)
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(new Date())
  const date = url.searchParams.get('date') || today
  const range = istanbulDayRange(date)
  if (!range) return NextResponse.json({ error: 'Geçersiz tarih' }, { status: 400 })

  const orders = await prisma.marketplaceOrder.findMany({
    where: { store: { platform: 'trendyol' }, orderDate: { gte: range.start, lt: range.end } },
    orderBy: { orderDate: 'desc' },
    select: {
      id: true, trendyolOrderId: true, orderNumber: true, orderDate: true, status: true, totalPrice: true,
      shipmentTrackingNo: true, cargoProviderName: true, customerName: true, customerCity: true, customerPhone: true,
      shipmentAddress: true, lines: true, isCommercial: true,
      parasutStatus: true, parasutError: true, parasutInvoiceNo: true, parasutIssuedAt: true,
      store: { select: { name: true } },
    },
  })
  return NextResponse.json({ date, orders, summary: summarizeOrders(orders) })
}
