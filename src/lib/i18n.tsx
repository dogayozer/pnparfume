'use client'

// Mağaza dil altyapısı (çerezle dil değişimi; adresler değişmez).
// Varsayılan Türkçe; çerez "pn_lang" = tr | en | ar. Türkiye dışı IP'lerde ilk girişte
// middleware.ts çerezi "en" olarak yazar. Metinler satır içi üçlü ile verilir: t('Sepet', 'Cart', 'السلة').
import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'

export type Lang = 'tr' | 'en' | 'ar' | 'sq' | 'ru'
export const LANG_COOKIE = 'pn_lang'
const LANGS: Lang[] = ['tr', 'en', 'ar', 'sq', 'ru']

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
const LocaleContext = createContext<Ctx>({ lang: 'tr', setLang: () => {} })

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  // İlk render her zaman 'tr' (sunucu HTML'i ile aynı); çerez okununca güncellenir.
  const [cookieLang, setLangState] = useState<Lang>('tr')
  // /en ve /ar altındaki kurumsal sayfalar kendi dilindedir: menü/altbilgi de o dilde görünür.
  const pathname = usePathname() || ''
  const pathLang: Lang | null = /^\/en(\/|$)/.test(pathname) ? 'en' : /^\/ar(\/|$)/.test(pathname) ? 'ar' : null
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

/** t(tr, en, ar, sq, ru): bulunamayan dilde İngilizceye veya Türkçeye düşer. */
export function useT() {
  const lang = useLang()
  return useCallback(
    (tr: string, en?: string, ar?: string, sq?: string, ru?: string) =>
      lang === 'en'
        ? en ?? tr
        : lang === 'ar'
          ? ar ?? en ?? tr
          : lang === 'sq'
            ? sq ?? en ?? tr
            : lang === 'ru'
              ? ru ?? en ?? tr
              : tr,
    [lang]
  )
}

/** Sunucu bileşenlerinde satır içi çeviri: <T tr="Sepet" en="Cart" ar="السلة" sq="Shporta" ru="Корзина" /> */
export function T({ tr, en, ar, sq, ru }: { tr: string; en?: string; ar?: string; sq?: string; ru?: string }) {
  const t = useT()
  return <>{t(tr, en, ar, sq, ru)}</>
}

/** İngilizce/Arapça sitede gösterim kuru: 1 USD = 50 TL (yalnız gösterim; sipariş tutarı TL kalır). */
export const USD_RATE = 50

export function formatMoney(tl: number, lang: Lang): string {
  if (lang === 'tr') return `${Number(tl).toLocaleString('tr-TR')} ₺`
  const usd = Math.round(Number(tl) / USD_RATE)
  return `$${usd.toLocaleString('en-US')}`
}

/** const money = useMoney(); money(599) → "599 ₺" (tr) / "$11.98" (en, ar) */
export function useMoney() {
  const lang = useLang()
  return useCallback((tl: number) => formatMoney(tl, lang), [lang])
}

/** Sunucu bileşenlerinde: <Money tl={599} /> */
export function Money({ tl }: { tl: number }) {
  const money = useMoney()
  return <>{money(tl)}</>
}
