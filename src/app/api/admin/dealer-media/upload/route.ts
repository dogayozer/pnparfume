import { NextResponse } from 'next/server'
import { put } from '@vercel/blob'
import { requireAdmin } from '@/lib/adminAuth'
import { getUserAllowedTabs } from '@/lib/adminPermissions'

export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  const admin = requireAdmin(req)
  if (!admin) return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 })

  const allowed = await getUserAllowedTabs(admin.id)
  if (allowed !== null && !allowed.includes('dealer')) {
    return NextResponse.json({ error: 'Bayi Yönetimi yetkiniz yok' }, { status: 403 })
  }

  try {
    const form = await req.formData()
    const file = form.get('file')
    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: 'Dosya seçilmedi' }, { status: 400 })
    }
    if (file.size > 25 * 1024 * 1024) {
      return NextResponse.json({ error: 'Dosya boyutu en fazla 25 MB olabilir' }, { status: 400 })
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
    const blob = await put(`dealer-media/${Date.now()}-${safeName}`, file, {
      access: 'public',
    })

    return NextResponse.json({
      success: true,
      url: blob.url,
      fileName: file.name,
      contentType: file.type,
    })
  } catch (e: any) {
    console.error('Dealer media upload error:', e)
    return NextResponse.json({ error: e?.message || 'Dosya yüklenemedi' }, { status: 500 })
  }
}
