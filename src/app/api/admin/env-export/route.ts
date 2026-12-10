import { NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/adminAuth'
import { buildAppEnv } from '@/lib/envExport'
import { checkRateLimit, getClientIp } from '@/lib/rateLimit'

// Dosya Paraşüt şifresini açık içerir: oturum yetmez, admin şifresi yeniden istenir.
export async function POST(req: Request) {
  const session = requireAdmin(req)
  if (!session) return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 })
  if (!checkRateLimit(`env-export:${getClientIp(req)}`, 5, 15 * 60_000)) {
    return NextResponse.json({ error: 'Çok fazla deneme; 15 dakika bekleyin' }, { status: 429 })
  }
  const body = await req.json().catch(() => null)
  const admin = await prisma.adminUser.findUnique({ where: { id: session.id } })
  // 401 yerine 403: panel 401'de oturumu kapatıyor, yanlış şifre bunu tetiklemesin.
  if (!admin || !(await bcrypt.compare(String(body?.password ?? ''), admin.password))) {
    return NextResponse.json({ error: 'Şifre hatalı' }, { status: 403 })
  }
  return new NextResponse(buildAppEnv(process.env, new URL(req.url).origin), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Content-Disposition': 'attachment; filename="parasut.env"',
      'Cache-Control': 'no-store',
    },
  })
}
