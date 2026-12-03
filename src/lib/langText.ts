// Dil metni seçimi ve para biçimi (saf fonksiyonlar; i18n.tsx ve testler kullanır).
import type { Lang, SiteMode } from './siteMode'

/** İngilizce/Arapça sitede gösterim kuru: 1 USD = 50 TL (yalnız gösterim; sipariş tutarı TL kalır). */
export const USD_RATE = 50

export interface Texts { tr: string; en?: string; ar?: string; mk?: string; sq?: string }

/** Bulunamayan dilde önce İngilizceye, o da yoksa Türkçeye düşer (en yalnız Türkçeye). */
export function pickText(lang: Lang, v: Texts): string {
  switch (lang) {
    case 'en': return v.en ?? v.tr
    case 'ar': return v.ar ?? v.en ?? v.tr
    case 'mk': return v.mk ?? v.en ?? v.tr
    case 'sq': return v.sq ?? v.en ?? v.tr
    default: return v.tr
  }
}

export function formatMoney(amount: number, lang: Lang, mode: SiteMode): string {
  if (mode === 'mk') return `€${Number(amount).toLocaleString('en-US', { maximumFractionDigits: 2 })}`
  if (lang === 'tr') return `${Number(amount).toLocaleString('tr-TR')} ₺`
  const usd = Math.round(Number(amount) / USD_RATE)
  return `$${usd.toLocaleString('en-US')}`
}
