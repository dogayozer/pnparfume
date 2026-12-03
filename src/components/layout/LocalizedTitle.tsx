'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { useLang } from '@/lib/i18n'
import { SITE } from '@/lib/siteMode'

// mk sitesinde sekme başlığı sunucuda tek dilde (Makedonca) üretilir; dil değişince de değişmesi için
// yalnızca varsayılan site başlığı gösteriliyorsa (sayfaya özel bir başlık yoksa) dile göre değiştirilir.
const DEFAULT_TITLES: Record<string, string> = {
  mk: 'PN Parfüm | Парфеми и дистрибуција во Македонија',
  sq: 'PN Parfüm | Parfume dhe distribuim në Maqedoni',
  en: 'PN Parfüm | Perfumes and Distribution in Macedonia',
}

export default function LocalizedTitle() {
  const lang = useLang()
  const pathname = usePathname()
  useEffect(() => {
    if (SITE.mode !== 'mk') return
    const next = DEFAULT_TITLES[lang]
    if (next && Object.values(DEFAULT_TITLES).includes(document.title)) document.title = next
  }, [lang, pathname])
  return null
}
