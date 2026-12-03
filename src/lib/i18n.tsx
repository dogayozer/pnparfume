'use client'

// Mağaza dil altyapısı (çerezle dil değişimi; adresler değişmez).
// Varsayılan Türkçe; çerez "pn_lang" = tr | en | ar. Türkiye dışı IP'lerde ilk girişte
// middleware.ts çerezi "en" olarak yazar. Metinler satır içi üçlü ile verilir: t('Sepet', 'Cart', 'السلة').
import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { SITE, type Lang } from '@/lib/siteMode'
import { pickText, formatMoney as formatMoneyFor, USD_RATE as USD_RATE_VALUE } from '@/lib/langText'

export type { Lang }
export const LANG_COOKIE = 'pn_lang'
// Türkiye sitesi: tr | en | ar. Makedonya sitesi (NEXT_PUBLIC_SITE_MODE=mk): mk | sq | en.
const LANGS: Lang[] = SITE.langs

function readCookie(): Lang | null {
  try {
    const m = document.cookie.match(new RegExp('(?:^|; )' + LANG_COOKIE + '=([^;]*)'))
    const v = m ? decodeURIComponent(m[1]) : ''
    return (LANGS as string[]).includes(v) ? (v as Lang) : null
  } catch {
    return null
  }
}

type Ctx = { lang: Lang; setLang: (l: Lang) => void }
const LocaleContext = createContext<Ctx>({ lang: SITE.defaultLang, setLang: () => {} })

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  // İlk render her zaman site varsayılanı (sunucu HTML'i ile aynı); çerez okununca güncellenir.
  const [cookieLang, setLangState] = useState<Lang>(SITE.defaultLang)
  // /en, /ar, /mk ve /sq altındaki kurumsal sayfalar kendi dilindedir: menü/altbilgi de o dilde görünür.
  const pathname = usePathname() || ''
  const pathMatch = pathname.match(/^\/(en|ar|mk|sq)(\/|$)/)
  const pathLang: Lang | null = pathMatch && LANGS.includes(pathMatch[1] as Lang) ? (pathMatch[1] as Lang) : null
  const lang: Lang = pathLang ?? cookieLang

  useEffect(() => {
    const c = readCookie()
    if (c) setLangState(c)
  }, [])

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
  }, [lang])

  const setLang = useCallback((l: Lang) => {
    try {
      document.cookie = `${LANG_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`
    } catch {}
    setLangState(l)
  }, [])

  return <LocaleContext.Provider value={{ lang, setLang }}>{children}</LocaleContext.Provider>
}

export function useLang(): Lang {
  return useContext(LocaleContext).lang
}

export function useSetLang() {
  return useContext(LocaleContext).setLang
}

/** t(tr, en, ar, mk, sq): bulunamayan dilde İngilizceye, o da yoksa Türkçeye düşer. */
export function useT() {
  const lang = useLang()
  return useCallback(
    (tr: string, en?: string, ar?: string, mk?: string, sq?: string) => pickText(lang, { tr, en, ar, mk, sq }),
    [lang]
  )
}

/** Sunucu bileşenlerinde satır içi çeviri: <T tr="Sepet" en="Cart" ar="السلة" mk="Кошничка" sq="Shporta" /> */
export function T({ tr, en, ar, mk, sq }: { tr: string; en?: string; ar?: string; mk?: string; sq?: string }) {
  const t = useT()
  return <>{t(tr, en, ar, mk, sq)}</>
}

/** İngilizce/Arapça sitede gösterim kuru: 1 USD = 50 TL (yalnız gösterim; sipariş tutarı TL kalır). */
export const USD_RATE = USD_RATE_VALUE

/** Türkiye sitesi: tr → "599 ₺", diğer diller USD. Makedonya sitesi: "1.250 ден.". */
export function formatMoney(tl: number, lang: Lang): string {
  return formatMoneyFor(tl, lang, SITE.mode)
}

/** const money = useMoney(); money(599) → "599 ₺" (tr) / "$11.98" (en, ar) / "599 ден." (mk sitesi) */
export function useMoney() {
  const lang = useLang()
  return useCallback((tl: number) => formatMoney(tl, lang), [lang])
}

/** Sunucu bileşenlerinde: <Money tl={599} /> */
export function Money({ tl }: { tl: number }) {
  const money = useMoney()
  return <>{money(tl)}</>
}
