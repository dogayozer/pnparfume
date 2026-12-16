import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/adminAuth'
import { getUserAllowedTabs } from '@/lib/adminPermissions'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  const admin = requireAdmin(req)
  if (!admin) return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 })

  const allowed = await getUserAllowedTabs(admin.id)
  if (allowed !== null && !allowed.includes('dealer') && !allowed.includes('orders')) {
    return NextResponse.json({ error: 'Bu alana erişim yetkiniz yok' }, { status: 403 })
  }

  try {
    const orders = await prisma.order.findMany({
      where: {
        customer: { is_dealer: true },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: {
        id: true,
        orderNumber: true,
        totalAmount: true,
        status: true,
        shippingFee: true,
        items: true,
        createdAt: true,
        customerName: true,
        customerPhone: true,
        customer: {
          select: {
            id: true,
            name: true,
            email: true,
            dealer_tier: true,
          },
        },
      },
    })

    return NextResponse.json(orders)
  } catch (e) {
    console.error('Fetch dealer orders error:', e)
    return NextResponse.json([], { status: 500 })
  }
}
