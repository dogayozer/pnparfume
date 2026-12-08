import { NextResponse } from 'next/server'
import { get } from '@vercel/blob'
import { prisma } from '@/lib/prisma'
import { requireCustomer } from '@/lib/customerAuth'
import { dealerCatalogAccess } from '@/lib/dealerCatalog'

const FILE_NAMES = { tr: 'PN-Parfum-Fiyatli-Katalog.pdf', en: 'PN-Parfume-Price-Catalogue.pdf' }

// Fiyatlı katalog private Blob'da durur; her indirmede bayilik yeniden kontrol edilir.
export async function GET(req: Request) {
  try {
    const access = await dealerCatalogAccess(
      requireCustomer(req),
      new URL(req.url).searchParams.get('lang'),
      async (id) => !!(await prisma.customer.findUnique({ where: { id }, select: { is_dealer: true } }))?.is_dealer,
    )
    if (access.status !== 200) return NextResponse.json({ error: 'İndirilemedi' }, { status: access.status })

    const file = await get(`kataloglar/fiyatli-${access.lang}.pdf`, { access: 'private' })
    if (!file?.stream) throw new Error(`Fiyatlı katalog bulunamadı: ${access.lang}`)

    return new Response(file.stream, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${FILE_NAMES[access.lang]}"`,
        'Cache-Control': 'private, no-store',
      },
    })
  } catch (error) {
    console.error('Bayi katalog indirme hatası:', error)
    return NextResponse.json({ error: 'İndirilemedi' }, { status: 500 })
  }
}
