import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/adminAuth'
import { syncTrendyolOrders } from '@/lib/trendyolSync'
import { TrendyolError } from '@/lib/trendyolClient'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

// Admin "Eşitle" düğmesi: Trendyol'dan son N günün siparişlerini çekip kaydeder (yalnız okur; Trendyol'a yazmaz).
export async function POST(req: Request) {
  if (!requireAdmin(req)) return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 })
  let days: number | undefined
  try {
    const body = await req.json()
    if (body && body.days !== undefined) days = Number(body.days)
  } catch {
    days = undefined
  }
  try {
    return NextResponse.json(await syncTrendyolOrders({ days }))
  } catch (e) {
    if (e instanceof TrendyolError) return NextResponse.json({ error: e.message }, { status: 400 })
    console.error('Trendyol sync error:', e instanceof Error ? e.message : 'bilinmeyen hata')
    return NextResponse.json({ error: 'Eşitleme başarısız' }, { status: 500 })
  }
}
