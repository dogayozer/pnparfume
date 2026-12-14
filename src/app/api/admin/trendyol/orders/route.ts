import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/adminAuth'
import { istanbulDayRange, summarizeOrders } from '@/lib/trendyolSync'

export const dynamic = 'force-dynamic'

// Seçilen İstanbul gününün Pazaryeri (Trendyol vb.) siparişleri + özet. `date=YYYY-MM-DD`, boşsa bugün, `date=all` ise son 200 sipariş.
// `platform` parametresi verilmezse veya `all` ise tüm pazaryeri platformları döner.
export async function GET(req: Request) {
  if (!requireAdmin(req)) return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 })
  const url = new URL(req.url)
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(new Date())
  const date = url.searchParams.get('date') || today
  const platform = url.searchParams.get('platform')

  let dateFilter: { gte: Date; lt: Date } | undefined
  if (date !== 'all') {
    const range = istanbulDayRange(date)
    if (!range) return NextResponse.json({ error: 'Geçersiz tarih' }, { status: 400 })
    dateFilter = { gte: range.start, lt: range.end }
  }

  const [orders, stores] = await Promise.all([
    prisma.marketplaceOrder.findMany({
      where: {
        ...(platform && platform !== 'all' ? { store: { platform } } : {}),
        ...(dateFilter ? { orderDate: dateFilter } : {}),
      },
      orderBy: { orderDate: 'desc' },
      take: date === 'all' ? 200 : undefined,
      select: {
        id: true, trendyolOrderId: true, orderNumber: true, orderDate: true, status: true, totalPrice: true,
        shipmentTrackingNo: true, cargoProviderName: true, customerName: true, customerCity: true, customerPhone: true,
        shipmentAddress: true, lines: true, isCommercial: true,
        parasutStatus: true, parasutError: true, parasutInvoiceNo: true, parasutIssuedAt: true,
        store: { select: { name: true, platform: true } },
      },
    }),
    prisma.marketplaceStore.findMany({
      where: { isActive: true },
      select: { platform: true },
    }),
  ])
  const connectedPlatforms = Array.from(new Set(stores.map((s) => s.platform.toLowerCase())))
  return NextResponse.json({ date, orders, summary: summarizeOrders(orders), connectedPlatforms })
}
