import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { rejectApiRequest } from '@/lib/apiKey'
import { toApiOrder } from '@/lib/apiV1'

export async function GET(req: Request, { params }: { params: Promise<{ orderNumber: string }> }) {
  const rejected = await rejectApiRequest(req, 'orders:read')
  if (rejected) return rejected

  const { orderNumber } = await params
  const order = await prisma.order.findUnique({ where: { orderNumber }, include: { orderItems: true } })
  if (!order) return NextResponse.json({ error: 'Sipariş bulunamadı' }, { status: 404 })
  return NextResponse.json(toApiOrder(order))
}
