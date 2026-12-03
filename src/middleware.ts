import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { trToLang, trToMkSq } from '@/lib/pagePairs'
import { decideLang } from '@/lib/langPolicy'
import { SITE } from '@/lib/siteMode'

// Dil: mağaza adresleri değişmez, dil "pn_lang" çerezi ile seçilir (tr | en | ar).
// Çerez yoksa ve ziyaretçi Türkiye dışındaysa (Vercel'in x-vercel-ip-country başlığı)
// ilk girişte çerez "en" yazılır; kullanıcı dil menüsünden değiştirirse çerez onu hatırlar.
// Türkçe kurumsal bir sayfa (örn. /kurumsal/bayilik) İngilizce/Arapça seçiliyken açılırsa,
// o sayfanın /en veya /ar karşılığına yönlendirilir.
// Arama motoru botlarına dokunulmaz (Türkçe içerik indekslenmeye devam eder).
// Yerelde (Vercel dışı) ülke başlığı gelmez: varsayılan Türkçe kalır.
const LANG_COOKIE = 'pn_lang'

export function middleware(request: NextRequest) {
  const userAgent = request.headers.get('user-agent') || ''
  if (/bot|crawl|spider|slurp|facebookexternalhit|whatsapp/i.test(userAgent)) {
    return NextResponse.next()
  }

  const cookieLang = request.cookies.get(LANG_COOKIE)?.value
  const country = request.headers.get('x-vercel-ip-country')
  const { lang, setCookie } = decideLang({ cookie: cookieLang, country, site: SITE })

  const pathname = request.nextUrl.pathname
  const target =
    lang === 'mk' || lang === 'sq' ? trToMkSq(pathname, lang) : lang === 'tr' ? null : trToLang(pathname, lang)
  const response = target
    ? NextResponse.redirect(new URL(target, request.url))
    : NextResponse.next()

  if (setCookie) {
    response.cookies.set(LANG_COOKIE, lang, { maxAge: 60 * 60 * 24 * 365, path: '/', sameSite: 'lax' })
  }
  return response
}

// Yalnızca sayfa isteklerinde çalışır: api, _next, admin ve dosya uzantılı yollar hariç.
export const config = {
  matcher: ['/((?!api|_next|admin|.*\\..*).*)'],
}
