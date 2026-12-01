import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/adminAuth'

// API anahtar/sırrı hiçbir yanıtta tarayıcıya gönderilmez (yalnız sunucu tarafı eşitleme kodu okur).
const PUBLIC_STORE_FIELDS = { id: true, name: true, platform: true, sellerId: true, isActive: true, createdAt: true, updatedAt: true } as const

export async function GET(req: Request) {
  try {
    const admin = requireAdmin(req)
    if (!admin) return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 })

    const stores = await prisma.marketplaceStore.findMany({
      orderBy: { createdAt: 'desc' },
      select: PUBLIC_STORE_FIELDS,
    })
    return NextResponse.json(stores)
  } catch (error) {
    return NextResponse.json({ error: 'Mağazalar getirilemedi' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const admin = requireAdmin(req)
    if (!admin) return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 })

    const body = await req.json()
    const { name, platform, sellerId, apiKey, apiSecret } = body

    if (!name || !platform || !sellerId || !apiKey || !apiSecret) {
      return NextResponse.json({ error: 'Tüm alanları doldurun' }, { status: 400 })
    }

    const newStore = await prisma.marketplaceStore.create({
      data: {
        name,
        platform,
        sellerId,
        apiKey,
        apiSecret,
        isActive: true
      },
      select: PUBLIC_STORE_FIELDS,
    })

    return NextResponse.json(newStore)
  } catch (error) {
    return NextResponse.json({ error: 'Mağaza eklenirken hata oluştu' }, { status: 500 })
  }
}
