'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { useLang } from '@/lib/i18n'
import { SITE } from '@/lib/siteMode'

// mk sitesinde sekme başlığı sunucuda tek dilde (Makedonca) üretilir; dil değişince de değişmesi için
// yalnızca varsayılan site başlığı gösteriliyorsa (sayfaya özel bir başlık yoksa) dile göre değiştirilir.
// Next başlığı hidrasyondan sonra yeniden yazabildiği için <head> izlenir ve gerekirse düzeltilir.
const DEFAULT_TITLES: Record<string, string> = {
  mk: 'PN Parfüm | Парфеми и дистрибуција во Македонија',
  sq: 'PN Parfüm | Parfume dhe distribuim në Maqedoni',
  en: 'PN Parfüm | Perfumes and Distribution in Macedonia',
}
const KNOWN = Object.values(DEFAULT_TITLES)

export default function LocalizedTitle() {
  const lang = useLang()
  const pathname = usePathname()
  useEffect(() => {
    if (SITE.mode !== 'mk') return
    const target = DEFAULT_TITLES[lang]
    if (!target) return
    const apply = () => {
      if (document.title !== target && KNOWN.includes(document.title)) document.title = target
    }
    apply()
    const obs = new MutationObserver(apply)
    obs.observe(document.head, { childList: true, subtree: true, characterData: true })
    return () => obs.disconnect()
  }, [lang, pathname])
  return null
}
