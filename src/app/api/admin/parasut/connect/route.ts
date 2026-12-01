import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/adminAuth'
import { startConnect, ParasutAuthError } from '@/lib/parasutAuth'

// Admin "Paraşüt'e bağlan" düğmesi: yetkilendirme adresini döner (tarayıcı yönlendirmesi Bearer başlığı taşıyamadığı için POST + JSON).
export async function POST(req: Request) {
  if (!requireAdmin(req)) return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 })
  try {
    const { url } = await startConnect()
    return NextResponse.json({ url })
  } catch (e) {
    const msg = e instanceof ParasutAuthError ? e.message : 'Bağlantı başlatılamadı'
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
