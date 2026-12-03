// Dil politikası (middleware kullanır): hangi dilde açılacağını ve çerez yazılıp yazılmayacağını söyler.
import type { Lang, SiteConfig } from './siteMode'

export function decideLang(opts: {
  cookie?: string
  country?: string | null
  site: SiteConfig
}): { lang: Lang; setCookie: boolean } {
  const { cookie, country, site } = opts
  const valid = !!cookie && (site.langs as string[]).includes(cookie)
  if (site.mode === 'mk') {
    if (valid) return { lang: cookie as Lang, setCookie: false }
    return { lang: 'mk', setCookie: !!cookie }
  }
  if (valid) return { lang: cookie as Lang, setCookie: false }
  if (country && country !== 'TR') return { lang: 'en', setCookie: true }
  return { lang: 'tr', setCookie: false }
}
