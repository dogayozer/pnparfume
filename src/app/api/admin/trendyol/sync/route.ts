import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/adminAuth'
import { syncTrendyolOrders } from '@/lib/trendyolSync'
import { syncParasutInvoices } from '@/lib/parasutSync'
import { TrendyolError } from '@/lib/trendyolClient'
import { trOnlyGuard } from '@/lib/siteGuards'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

// Admin "Eşitle" düğmesi: Trendyol'dan son N günün siparişlerini çekip kaydeder (yalnız okur; Trendyol'a yazmaz).
export async function POST(req: Request) {
  const blocked = trOnlyGuard()
  if (blocked) return blocked
  if (!requireAdmin(req)) return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 })
  let days: number | undefined
  try {
    const body = await req.json()
    if (body && body.days !== undefined) days = Number(body.days)
  } catch {
    days = undefined
  }
  try {
    const result = await syncTrendyolOrders({ days })
    // Aynı düğme, muhasebenin Paraşüt'te kestiği resmî faturaları (numara) da siparişlere işler; hata eşitlemeyi bozmaz.
    let invoices: { checked: number; issued: number; errors: number } | null = null
    try {
      invoices = await syncParasutInvoices()
    } catch (e) {
      console.error('Trendyol sync: Paraşüt fatura eşitleme hatası:', e instanceof Error ? e.message : 'bilinmeyen hata')
    }
    return NextResponse.json({ ...result, invoices })
  } catch (e) {
    if (e instanceof TrendyolError) return NextResponse.json({ error: e.message }, { status: 400 })
    console.error('Trendyol sync error:', e instanceof Error ? e.message : 'bilinmeyen hata')
    return NextResponse.json({ error: 'Eşitleme başarısız' }, { status: 500 })
  }
}
