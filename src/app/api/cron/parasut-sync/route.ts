import { NextResponse } from 'next/server'
import { syncParasutInvoices } from '@/lib/parasutSync'
import { trOnlyGuard } from '@/lib/siteGuards'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

// Paraşüt'te muhasebenin kestiği resmî faturaları siparişlere işler (Vercel Cron, saatlik). Yalnız okur; idempotent.
export async function GET(request: Request) {
  const blocked = trOnlyGuard()
  if (blocked) return blocked
  const cronSecret = process.env.CRON_SECRET
  if (cronSecret && request.headers.get('authorization') !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 })
  }
  try {
    return NextResponse.json(await syncParasutInvoices())
  } catch (e) {
    console.error('Parasut sync error:', e instanceof Error ? e.message : 'bilinmeyen hata')
    return NextResponse.json({ error: 'Eşitleme başarısız' }, { status: 500 })
  }
}
