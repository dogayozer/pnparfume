import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/adminAuth'
import { TrendyolError, updateTrendyolPackageStatus } from '@/lib/trendyolClient'

export const dynamic = 'force-dynamic'

// POST: Pazaryeri siparişini "İşleme Al" (Created → Picking) olarak günceller ve Trendyol'a bildirir.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!requireAdmin(req)) return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 })
  const { id } = await params

  let nextStatus: 'Picking' | 'Invoiced' = 'Picking'
  try {
    const body = await req.json()
    if (body?.status === 'Invoiced') nextStatus = 'Invoiced'
  } catch {
    // varsayılan Picking
  }

  const order = await prisma.marketplaceOrder.findUnique({
    where: { id },
    include: { store: true },
  })
  if (!order) return NextResponse.json({ error: 'Sipariş bulunamadı' }, { status: 404 })
  if (order.status === 'Cancelled' || order.status === 'Delivered' || order.status === 'Shipped') {
    return NextResponse.json({ error: `Bu durumdaki (${order.status}) sipariş işleme alınamaz` }, { status: 400 })
  }

  try {
    if (order.store?.platform?.toLowerCase() === 'trendyol') {
      await updateTrendyolPackageStatus(
        { sellerId: order.store.sellerId, apiKey: order.store.apiKey, apiSecret: order.store.apiSecret },
        order.trendyolOrderId,
        order.lines,
        nextStatus,
      )
    }
    const updated = await prisma.marketplaceOrder.update({
      where: { id },
      data: { status: nextStatus, packageStatus: nextStatus },
      select: { id: true, status: true },
    })
    return NextResponse.json({ ok: true, order: updated })
  } catch (e) {
    if (e instanceof TrendyolError) return NextResponse.json({ error: e.message }, { status: 400 })
    console.error('Trendyol status update error:', e instanceof Error ? e.message : 'bilinmeyen hata')
    return NextResponse.json({ error: 'Durum güncellenemedi' }, { status: 500 })
  }
}
