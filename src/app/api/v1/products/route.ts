import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { rejectApiRequest } from '@/lib/apiKey'
import { pageParams, toApiProduct } from '@/lib/apiV1'

export async function GET(req: Request) {
  const rejected = await rejectApiRequest(req, 'products:read')
  if (rejected) return rejected

  const { page, pageSize } = pageParams(new URL(req.url).searchParams)
  const [products, total] = await Promise.all([
    prisma.product.findMany({
      select: { sku: true, barcode: true, gender: true, publish_status: true, updatedAt: true },
      orderBy: { sku: 'asc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.product.count(),
  ])
  return NextResponse.json({ products: products.map(toApiProduct), total, page, pageSize })
}
