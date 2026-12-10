import { NextResponse } from 'next/server'
import * as XLSX from 'xlsx'
import { prisma } from '@/lib/prisma'
import { rejectApiRequest } from '@/lib/apiKey'
import { toApiProduct } from '@/lib/apiV1'
import { MARKETPLACES } from '@/lib/marketplaces'

// Pazaryeri toplu yükleme satırları: ?gender=Erkek|Kadın[&format=xlsx&teslimatSablonu=…&hazirlik=1&fiyatCarpani=1]
export async function GET(req: Request, { params }: { params: Promise<{ platform: string }> }) {
  const rejected = await rejectApiRequest(req, 'products:read')
  if (rejected) return rejected

  const { platform } = await params
  const market = Object.hasOwn(MARKETPLACES, platform) ? MARKETPLACES[platform] : null
  if (!market) return NextResponse.json({ error: `Bu pazaryeri tanımlı değil. Tanımlı: ${Object.keys(MARKETPLACES).join(', ')}` }, { status: 404 })

  const url = new URL(req.url)
  const q = url.searchParams
  const gender = q.get('gender') ?? ''
  if (!market.genders.includes(gender)) return NextResponse.json({ error: `gender gerekli: ${market.genders.join(' | ')}` }, { status: 400 })
  const options = {
    teslimatSablonu: q.get('teslimatSablonu') ?? '',
    hazirlik: Math.max(1, Math.trunc(Number(q.get('hazirlik'))) || 1),
    fiyatCarpani: Number(q.get('fiyatCarpani') ?? 1),
  }
  if (!(options.fiyatCarpani > 0)) return NextResponse.json({ error: 'fiyatCarpani pozitif sayı olmalı' }, { status: 400 })

  const products = await prisma.product.findMany({
    where: { gender, publish_status: 'ACTIVE', sku: { not: 'PAYTR' } },
    select: {
      sku: true, barcode: true, gender: true, publish_status: true, updatedAt: true, base_cost: true,
      top_notes: true, heart_notes: true, base_notes: true, fragrance_family: true,
      marketplaceListings: {
        where: { platform: 'trendyol' },
        take: 1,
        select: { price: true, marketPrice: true, stock: true, images: true, description: true },
      },
    },
    orderBy: { sku: 'asc' },
  })

  // Fiyatı ya da görseli olmayan ürün yüklenemez; sessizce kaybolmasın diye ayrıca listelenir.
  const rows: Record<string, string | number>[] = []
  const skipped: { sku: string; reason: string }[] = []
  for (const p of products.map((x) => toApiProduct(x, url.origin))) {
    if (!p.price) skipped.push({ sku: p.sku, reason: 'fiyat yok' })
    else if (!p.images.length) skipped.push({ sku: p.sku, reason: 'görsel yok' })
    else rows.push(market.row(p, options))
  }

  if (q.get('format') === 'xlsx') {
    const book = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(rows, { header: market.columns }), market.sheetName)
    const body = XLSX.write(book, { type: 'buffer', bookType: 'xlsx' })
    return new NextResponse(new Uint8Array(body), {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${platform}-${gender === 'Kadın' ? 'kadin' : gender.toLowerCase()}-parfum.xlsx"`,
      },
    })
  }
  return NextResponse.json({ marketplace: platform, gender, columns: market.columns, rows, total: rows.length, skipped })
}
