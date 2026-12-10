import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { rejectApiRequest } from '@/lib/apiKey'
import { orderWhere, pageParams, toApiOrder } from '@/lib/apiV1'

export async function GET(req: Request) {
  const rejected = await rejectApiRequest(req, 'orders:read')
  if (rejected) return rejected

  const q = new URL(req.url).searchParams
  const filter = orderWhere(q)
  if ('error' in filter) return NextResponse.json({ error: filter.error }, { status: 400 })
  const { page, pageSize } = pageParams(q)

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where: filter.where,
      include: { orderItems: true },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.order.count({ where: filter.where }),
  ])
  return NextResponse.json({ orders: orders.map(toApiOrder), total, page, pageSize })
}
