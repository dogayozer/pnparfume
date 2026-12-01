import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireCustomer } from '@/lib/customerAuth'
import { fetchInvoicePdf } from '@/lib/parasutClient'

export const dynamic = 'force-dynamic'

// Müşteri: YALNIZ kendi siparişinin kesilmiş resmî faturasını indirir. Başkasının/olmayan/kesilmemiş fatura → 404.
// Paraşüt adresleri ve kimlikleri müşteriye hiç gösterilmez; PDF buradan aktarılır.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const customer = requireCustomer(req)
  if (!customer) return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 })
  const { id } = await params
  const order = await prisma.order.findUnique({ where: { id }, select: { orderNumber: true, customerId: true, parasutInvoiceId: true, parasutIssuedAt: true } })
  if (!order || order.customerId !== customer.id || !order.parasutInvoiceId || !order.parasutIssuedAt) {
    return NextResponse.json({ error: 'Fatura bulunamadı' }, { status: 404 })
  }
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
    console.error('Customer invoice pdf error:', e instanceof Error ? e.message : 'bilinmeyen hata')
    return NextResponse.json({ error: 'Fatura şu an alınamadı' }, { status: 502 })
  }
}
