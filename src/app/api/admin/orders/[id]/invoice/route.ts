import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/adminAuth'
import { fetchInvoicePdf } from '@/lib/parasutClient'
import { trOnlyGuard } from '@/lib/siteGuards'

export const dynamic = 'force-dynamic'

// Admin: kesilmiş resmî faturanın PDF'i (Paraşüt'ten aktarılır). Fatura kesilmediyse 404.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const blocked = trOnlyGuard()
  if (blocked) return blocked
  if (!requireAdmin(req)) return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 })
  const { id } = await params
  const order = await prisma.order.findUnique({ where: { id }, select: { orderNumber: true, parasutInvoiceId: true, parasutIssuedAt: true } })
  if (!order?.parasutInvoiceId || !order.parasutIssuedAt) return NextResponse.json({ error: 'Fatura bulunamadı' }, { status: 404 })
  try {
    const pdf = await fetchInvoicePdf(order.parasutInvoiceId)
    if (!pdf) return NextResponse.json({ error: 'Fatura bulunamadı' }, { status: 404 })
    return new NextResponse(pdf as unknown as BodyInit, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="fatura-${order.orderNumber}.pdf"`,
        'Cache-Control': 'private, no-store',
      },
    })
  } catch (e) {
    console.error('Admin invoice pdf error:', e instanceof Error ? e.message : 'bilinmeyen hata')
    return NextResponse.json({ error: 'Fatura şu an alınamadı' }, { status: 502 })
  }
}
