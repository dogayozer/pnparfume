// Yerel sözlükten metin seçer: istenen dil yoksa İngilizceye düşer.
import type { Lang } from './siteMode'

export function pickLocale<D extends { en: unknown } & Partial<Record<Lang, unknown>>>(dict: D, locale: Lang): D[keyof D] {
  return ((dict as Partial<Record<Lang, unknown>>)[locale] ?? dict.en) as D[keyof D]
}
