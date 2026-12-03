// Site modu: aynı kod tabanı iki siteyi çalıştırır. NEXT_PUBLIC_SITE_MODE=mk olan Vercel
// projesi Makedonya sitesidir (mk.pnparfume.com); değişken yoksa ya da başka bir değerse
// site Türkiye (pnparfume.com) gibi çalışır ve mevcut davranış değişmez.
export type Lang = 'tr' | 'en' | 'ar' | 'mk' | 'sq'
export type SiteMode = 'tr' | 'mk'

export interface SiteConfig {
  mode: SiteMode
  langs: Lang[]
  defaultLang: Lang
  currency: 'TRY' | 'EUR'
  paymentMethods: ('card' | 'bank_transfer' | 'cod')[]
  // PayTR, HepsiJET, Netgsm, Trendyol, Paraşüt: yalnız Türkiye sitesinde açık.
  trIntegrations: boolean
  whatsappNumber: string
  // Sitenin kendi adresi: canonical, sitemap, robots için.
  baseUrl: string
  // Müşteriye gösterilen iletişim e-postası ve form bildirimlerinin gideceği adresler.
  contactEmail: string
  formRecipients: string[]
}

const TR_WHATSAPP = '902127360990'

export function resolveSiteConfig(mode: string | undefined, whatsapp?: string | undefined): SiteConfig {
  const digits = String(whatsapp ?? '').replace(/\D/g, '')
  if (mode === 'mk') {
    return {
      mode: 'mk',
      langs: ['mk', 'sq', 'en'],
      defaultLang: 'mk',
      currency: 'EUR',
      paymentMethods: ['cod'],
      trIntegrations: false,
      whatsappNumber: digits,
      baseUrl: 'https://mk.pnparfume.com',
      contactEmail: 'europe@pnparfume.com',
      formRecipients: ['europe@pnparfume.com'],
    }
  }
  return {
    mode: 'tr',
    langs: ['tr', 'en', 'ar'],
    defaultLang: 'tr',
    currency: 'TRY',
    paymentMethods: ['card', 'bank_transfer'],
    trIntegrations: true,
    whatsappNumber: digits || TR_WHATSAPP,
    baseUrl: 'https://pnparfume.com',
    contactEmail: 'info@pnparfume.com',
    formRecipients: ['dogayozer@gmail.com', 'pnparfumsales@gmail.com'],
  }
}

export const SITE: SiteConfig = resolveSiteConfig(
  process.env.NEXT_PUBLIC_SITE_MODE,
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER
)

export function isTrIntegrationOn(): boolean {
  return SITE.trIntegrations
}

export const LANG_LABELS: Record<Lang, string> = {
  tr: 'Türkçe',
  en: 'English',
  ar: 'العربية',
  mk: 'Македонски',
  sq: 'Shqip',
}
