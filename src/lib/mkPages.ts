// mk sitesi kurumsal sayfaları (/mk/*, /sq/*): metadata yardımcıları.
import type { Metadata } from 'next'

export type MkLang = 'mk' | 'sq'
export type MkPage = 'dealership' | 'distributor' | 'contact' | 'about'

const BASE = 'https://mk.pnparfume.com'

// TASLAK: yerel konuşurla gözden geçirilecek
const META: Record<MkPage, Record<MkLang, { title: string; description: string }>> = {
  dealership: {
    mk: { title: 'Станете дилер на PN Parfüm', description: 'Аплицирајте да ги продавате парфемите PN Parfüm во вашата продавница или онлајн: пополнете го формуларот и нашиот тим ќе ве контактира.' },
    sq: { title: 'Bëhuni dealer i PN Parfüm', description: 'Aplikoni për të shitur parfumet PN Parfüm në dyqanin tuaj ose online: plotësoni formularin dhe ekipi ynë do t\'ju kontaktojë.' },
  },
  distributor: {
    mk: { title: 'Станете дистрибутер на PN Parfüm', description: 'Аплицирајте да ги дистрибуирате парфемите PN Parfüm во вашата држава или град.' },
    sq: { title: 'Bëhuni distributor i PN Parfüm', description: 'Aplikoni për të distribuar parfumet PN Parfüm në shtetin ose qytetin tuaj.' },
  },
  contact: {
    mk: { title: 'Контакт | PN Parfüm', description: 'Контактирајте го тимот на PN Parfüm за прашања за мириси, нарачки и дистрибуција.' },
    sq: { title: 'Kontakt | PN Parfüm', description: 'Kontaktoni ekipin e PN Parfüm për pyetje rreth aromave, porosive dhe distribucionit.' },
  },
  about: {
    mk: { title: 'За PN Parfüm', description: 'Произведуваме парфеми од 2002 година. Запознајте го PN Parfüm.' },
    sq: { title: 'Rreth PN Parfüm', description: 'Prodhojmë parfume që nga viti 2002. Njihuni me PN Parfüm.' },
  },
}

export function mkMetadata(page: MkPage, lang: MkLang): Metadata {
  const m = META[page][lang]
  const url = (l: string) => `${BASE}/${l}/${page}`
  return {
    title: m.title,
    description: m.description,
    alternates: {
      canonical: url(lang),
      languages: { mk: url('mk'), sq: url('sq'), 'x-default': url('mk') },
    },
    openGraph: { title: m.title, description: m.description, url: url(lang), siteName: 'PN Parfüm', locale: lang === 'mk' ? 'mk_MK' : 'sq_AL', type: 'website' },
  }
}
