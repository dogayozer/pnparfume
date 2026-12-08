import { NextResponse } from 'next/server'
import { requestReset, resetPassword } from '@/lib/catalogRequest'
import { catalogDeps } from '@/lib/catalogDeps'
import { checkRateLimit, getClientIp } from '@/lib/rateLimit'

// { email, lang } → sıfırlama maili iste.  { token, password } → yeni şifre yaz.
export async function POST(request: Request) {
  try {
    if (!checkRateLimit(`reset:${getClientIp(request)}`, 10, 60 * 60 * 1000)) {
      return NextResponse.json({ ok: false, code: 'limit' }, { status: 429 })
    }
    const body = await request.json()
    if (typeof body.token === 'string') {
      const result = await resetPassword(catalogDeps, body.token, body.password)
      return NextResponse.json(result, { status: result.ok ? 200 : 400 })
    }
    const email = String(body.email || '').trim().toLowerCase()
    // Adres kayıtlı olsun olmasın aynı yanıt: üyelik listesi dışarıdan öğrenilemesin.
    if (email && checkRateLimit(`reset-mail:${email}`, 3, 60 * 60 * 1000)) {
      await requestReset(catalogDeps, email, body.lang === 'en' ? 'en' : 'tr')
        .catch((error) => console.error('Şifre sıfırlama maili gönderilemedi:', error))
    }
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Şifre sıfırlama hatası:', error)
    return NextResponse.json({ ok: false, code: 'server' }, { status: 500 })
  }
}
