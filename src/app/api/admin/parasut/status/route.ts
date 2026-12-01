import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/adminAuth'
import { getConnectionStatus } from '@/lib/parasutAuth'

export async function GET(req: Request) {
  if (!requireAdmin(req)) return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 })
  try {
    return NextResponse.json(await getConnectionStatus())
  } catch {
    return NextResponse.json({ error: 'Durum okunamadı' }, { status: 500 })
  }
}
