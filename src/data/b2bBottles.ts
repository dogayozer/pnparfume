// Kendi Markanı Yarat (Private Label) B2B Şişe & Set Kataloğu
// Görseller c:\pnio\b2b_sise_gorselleri\ klasöründen sunucudaki alt klasöre yüklenir.
// Klasör yolu değişirse yalnızca B2B_BOTTLE_IMAGE_BASE_URL satırını güncellemeniz yeterlidir.

import { toSecureImageUrl } from '@/lib/bottleOptions'

export type B2BBottleCategory = 'all' | '100ml-sise' | '100ml-set' | '50ml-sise' | '50ml-set'

export interface B2BBottleItem {
  code: string
  slug: string
  name: string
  category: Exclude<B2BBottleCategory, 'all'>
  volumeMl: 50 | 100
  isSet: boolean
  isNew: boolean
  filename: string
  finish: string
  neck: string
  weightG: number | null
  heightMm: number | null
  widthMm: number | null
  depthMm: number | null
}

export const B2B_BOTTLE_IMAGE_BASE_URL = 'http://parfumtasarla.com/resimler/sise/b2b'

export function getB2BBottleImageUrl(filename: string): string {
  return toSecureImageUrl(`${B2B_BOTTLE_IMAGE_BASE_URL}/${filename}`)
}

export const B2B_BOTTLE_CATEGORIES: { id: B2BBottleCategory; label: string }[] = [
  { id: 'all', label: 'Tümü' },
  { id: '100ml-sise', label: '100 ml Şişe' },
  { id: '100ml-set', label: '100 ml Set (Şişe+Valf+Kapak)' },
  { id: '50ml-sise', label: '50 ml Şişe' },
  { id: '50ml-set', label: '50 ml Set (Şişe+Valf+Kapak)' },
]

export const B2B_BOTTLES: B2BBottleItem[] = [
  { code: 'PN-PL-100ML-COURT', slug: '100ml-sise-court', name: 'Court', category: '100ml-sise', volumeMl: 100, isSet: false, isNew: true, filename: '100ml-sise-court.webp', finish: 'Şeffaf & Renkli', neck: 'FEA 15', weightG: 108, heightMm: 85, widthMm: 60, depthMm: 60 },
  { code: 'PN-PL-100ML-NOIR', slug: '100ml-sise-noir', name: 'Noir', category: '100ml-sise', volumeMl: 100, isSet: false, isNew: true, filename: '100ml-sise-noir.webp', finish: 'Şeffaf', neck: 'FEA 15', weightG: null, heightMm: null, widthMm: null, depthMm: null },
  { code: 'PN-PL-100ML-DOT', slug: '100ml-sise-dot', name: 'Dot', category: '100ml-sise', volumeMl: 100, isSet: false, isNew: true, filename: '100ml-sise-dot.webp', finish: 'Şeffaf', neck: 'FEA 15', weightG: null, heightMm: null, widthMm: null, depthMm: null },
  { code: 'PN-PL-100ML-BLUE', slug: '100ml-sise-blue', name: 'Blue', category: '100ml-sise', volumeMl: 100, isSet: false, isNew: false, filename: '100ml-sise-blue.webp', finish: 'Şeffaf', neck: 'FEA 15', weightG: 114, heightMm: 95, widthMm: 85, depthMm: 30 },
  { code: 'PN-PL-100ML-ROSE', slug: '100ml-sise-rose', name: 'Rose', category: '100ml-sise', volumeMl: 100, isSet: false, isNew: false, filename: '100ml-sise-rose.webp', finish: 'Şeffaf', neck: 'FEA 15', weightG: 120, heightMm: 100, widthMm: 55, depthMm: 45 },
  { code: 'PN-PL-100ML-VITUS', slug: '100ml-sise-vitus', name: 'Vitus', category: '100ml-sise', volumeMl: 100, isSet: false, isNew: true, filename: '100ml-sise-vitus.webp', finish: 'Şeffaf', neck: 'FEA 15', weightG: null, heightMm: null, widthMm: null, depthMm: null },
  { code: 'PN-PL-100ML-KING', slug: '100ml-sise-king', name: 'King', category: '100ml-sise', volumeMl: 100, isSet: false, isNew: false, filename: '100ml-sise-king.webp', finish: 'Şeffaf', neck: 'FEA 15', weightG: null, heightMm: null, widthMm: null, depthMm: null },
  { code: 'PN-PL-100ML-ORBIT', slug: '100ml-sise-orbit', name: 'Orbit', category: '100ml-sise', volumeMl: 100, isSet: false, isNew: false, filename: '100ml-sise-orbit.webp', finish: 'Şeffaf', neck: 'FEA 15', weightG: 110, heightMm: 85, widthMm: 70, depthMm: 55 },
  { code: 'PN-PL-100ML-ROYAL', slug: '100ml-sise-royal', name: 'Royal', category: '100ml-sise', volumeMl: 100, isSet: false, isNew: false, filename: '100ml-sise-royal.webp', finish: 'Şeffaf', neck: 'FEA 15', weightG: 112, heightMm: 95, widthMm: 60, depthMm: 40 },
  { code: 'PN-PL-100ML-MONE', slug: '100ml-sise-mone', name: 'Mone', category: '100ml-sise', volumeMl: 100, isSet: false, isNew: false, filename: '100ml-sise-mone.webp', finish: 'Şeffaf', neck: 'FEA 15', weightG: 108, heightMm: 100, widthMm: 50, depthMm: 50 },
  { code: 'PN-PL-100ML-MORI', slug: '100ml-sise-mori', name: 'Mori', category: '100ml-sise', volumeMl: 100, isSet: false, isNew: false, filename: '100ml-sise-mori.webp', finish: 'Şeffaf', neck: 'FEA 15', weightG: 110, heightMm: 105, widthMm: 60, depthMm: 60 },
  { code: 'PN-PL-100ML-ATLAS', slug: '100ml-sise-atlas', name: 'Atlas', category: '100ml-sise', volumeMl: 100, isSet: false, isNew: false, filename: '100ml-sise-atlas.webp', finish: 'Şeffaf', neck: 'FEA 15', weightG: 110, heightMm: 110, widthMm: 55, depthMm: 35 },
  { code: 'PN-PL-100ML-DIAMOND', slug: '100ml-sise-diamond', name: 'Diamond', category: '100ml-sise', volumeMl: 100, isSet: false, isNew: false, filename: '100ml-sise-diamond.webp', finish: 'Şeffaf', neck: 'FEA 15', weightG: 109, heightMm: 95, widthMm: 75, depthMm: 45 },
  { code: 'PN-PL-100ML-BODY', slug: '100ml-sise-body', name: 'Body', category: '100ml-sise', volumeMl: 100, isSet: false, isNew: false, filename: '100ml-sise-body.webp', finish: 'Şeffaf', neck: 'FEA 15', weightG: null, heightMm: null, widthMm: null, depthMm: null },
  { code: 'PN-PL-100ML-PEARL', slug: '100ml-sise-pearl', name: 'Pearl', category: '100ml-sise', volumeMl: 100, isSet: false, isNew: false, filename: '100ml-sise-pearl.webp', finish: 'Şeffaf', neck: 'FEA 15', weightG: null, heightMm: null, widthMm: null, depthMm: null },
  { code: 'PN-PL-100ML-FIRE', slug: '100ml-sise-fire', name: 'Fire', category: '100ml-sise', volumeMl: 100, isSet: false, isNew: false, filename: '100ml-sise-fire.webp', finish: 'Şeffaf', neck: 'FEA 15', weightG: null, heightMm: null, widthMm: null, depthMm: null },
  { code: 'PN-PL-100ML-BOIS', slug: '100ml-sise-bois', name: 'Bois', category: '100ml-sise', volumeMl: 100, isSet: false, isNew: false, filename: '100ml-sise-bois.webp', finish: 'Şeffaf', neck: 'FEA 15', weightG: null, heightMm: null, widthMm: null, depthMm: null },
  { code: 'PN-PL-100ML-VIP', slug: '100ml-sise-vip', name: 'VIP', category: '100ml-sise', volumeMl: 100, isSet: false, isNew: false, filename: '100ml-sise-vip.webp', finish: 'Şeffaf', neck: 'FEA 15', weightG: null, heightMm: null, widthMm: null, depthMm: null },
  { code: 'PN-PL-100ML-SET-JEER', slug: '100ml-set-jeer', name: 'Jeer Set', category: '100ml-set', volumeMl: 100, isSet: true, isNew: true, filename: '100ml-set-jeer.webp', finish: 'Şeffaf', neck: 'FEA 15', weightG: 109, heightMm: 115, widthMm: 55, depthMm: 40 },
  { code: 'PN-PL-100ML-SET-BOSPHORUS', slug: '100ml-set-bosphorus', name: 'Bosphorus Set', category: '100ml-set', volumeMl: 100, isSet: true, isNew: true, filename: '100ml-set-bosphorus.webp', finish: 'Renkli', neck: 'FEA 15', weightG: null, heightMm: null, widthMm: null, depthMm: null },
  { code: 'PN-PL-100ML-SET-NEO', slug: '100ml-set-neo', name: 'Neo Set', category: '100ml-set', volumeMl: 100, isSet: true, isNew: true, filename: '100ml-set-neo.webp', finish: 'Renkli', neck: 'FEA 15', weightG: 98, heightMm: 100, widthMm: 75, depthMm: 35 },
  { code: 'PN-PL-100ML-SET-NOIR', slug: '100ml-set-noir', name: 'Noir Set', category: '100ml-set', volumeMl: 100, isSet: true, isNew: true, filename: '100ml-set-noir.webp', finish: 'Renkli', neck: 'FEA 15', weightG: null, heightMm: null, widthMm: null, depthMm: null },
  { code: 'PN-PL-100ML-SET-TRITON', slug: '100ml-set-triton', name: 'Triton Set', category: '100ml-set', volumeMl: 100, isSet: true, isNew: true, filename: '100ml-set-triton.webp', finish: 'Renkli', neck: 'FEA 15', weightG: null, heightMm: null, widthMm: null, depthMm: null },
  { code: 'PN-PL-100ML-SET-EDGE', slug: '100ml-set-edge', name: 'Edge Set', category: '100ml-set', volumeMl: 100, isSet: true, isNew: true, filename: '100ml-set-edge.webp', finish: 'Renkli', neck: 'FEA 15', weightG: 108, heightMm: 75, widthMm: 65, depthMm: 65 },
  { code: 'PN-PL-100ML-SET-VEGA', slug: '100ml-set-vega', name: 'Vega Set', category: '100ml-set', volumeMl: 100, isSet: true, isNew: true, filename: '100ml-set-vega.webp', finish: 'Renkli', neck: 'FEA 15', weightG: null, heightMm: null, widthMm: null, depthMm: null },
  { code: 'PN-PL-100ML-SET-ZEYN', slug: '100ml-set-zeyn', name: 'Zeyn Set', category: '100ml-set', volumeMl: 100, isSet: true, isNew: false, filename: '100ml-set-zeyn.webp', finish: 'Renkli', neck: 'FEA 15', weightG: 108, heightMm: 95, widthMm: 50, depthMm: 50 },
  { code: 'PN-PL-100ML-SET-MASTER', slug: '100ml-set-master', name: 'Master Set', category: '100ml-set', volumeMl: 100, isSet: true, isNew: true, filename: '100ml-set-master.webp', finish: 'Şeffaf', neck: 'FEA 15', weightG: 104, heightMm: 105, widthMm: 45, depthMm: 45 },
  { code: 'PN-PL-100ML-SET-DIVA', slug: '100ml-set-diva', name: 'Diva Set', category: '100ml-set', volumeMl: 100, isSet: true, isNew: false, filename: '100ml-set-diva.webp', finish: 'Renkli', neck: 'FEA 15', weightG: null, heightMm: null, widthMm: null, depthMm: null },
  { code: 'PN-PL-50ML-ORION', slug: '50ml-sise-orion', name: 'Orion', category: '50ml-sise', volumeMl: 50, isSet: false, isNew: true, filename: '50ml-sise-orion.webp', finish: 'Şeffaf & Renkli', neck: 'FEA 15', weightG: 56, heightMm: 100, widthMm: 45, depthMm: 45 },
  { code: 'PN-PL-50ML-NUB', slug: '50ml-sise-nub', name: 'Nub', category: '50ml-sise', volumeMl: 50, isSet: false, isNew: true, filename: '50ml-sise-nub.webp', finish: 'Şeffaf', neck: 'FEA 15', weightG: 56, heightMm: 65, widthMm: 55, depthMm: 55 },
  { code: 'PN-PL-50ML-TIE', slug: '50ml-sise-tie', name: 'Tie', category: '50ml-sise', volumeMl: 50, isSet: false, isNew: true, filename: '50ml-sise-tie.webp', finish: 'Şeffaf', neck: 'FEA 15', weightG: null, heightMm: null, widthMm: null, depthMm: null },
  { code: 'PN-PL-50ML-CHERY', slug: '50ml-sise-chery', name: 'Chery', category: '50ml-sise', volumeMl: 50, isSet: false, isNew: true, filename: '50ml-sise-chery.webp', finish: 'Şeffaf', neck: 'FEA 15', weightG: null, heightMm: null, widthMm: null, depthMm: null },
  { code: 'PN-PL-50ML-MAURO', slug: '50ml-sise-mauro', name: 'Mauro', category: '50ml-sise', volumeMl: 50, isSet: false, isNew: false, filename: '50ml-sise-mauro.webp', finish: 'Şeffaf', neck: 'FEA 15', weightG: 52, heightMm: 75, widthMm: 60, depthMm: 25 },
  { code: 'PN-PL-50ML-NOIRII', slug: '50ml-sise-noir-ii', name: 'Noir II', category: '50ml-sise', volumeMl: 50, isSet: false, isNew: true, filename: '50ml-sise-noir-ii.webp', finish: 'Şeffaf', neck: 'FEA 15', weightG: 57, heightMm: 90, widthMm: 45, depthMm: 45 },
  { code: 'PN-PL-50ML-POWER', slug: '50ml-sise-power', name: 'Power', category: '50ml-sise', volumeMl: 50, isSet: false, isNew: false, filename: '50ml-sise-power.webp', finish: 'Şeffaf', neck: 'FEA 15', weightG: null, heightMm: null, widthMm: null, depthMm: null },
  { code: 'PN-PL-50ML-LOFT', slug: '50ml-sise-loft', name: 'Loft', category: '50ml-sise', volumeMl: 50, isSet: false, isNew: false, filename: '50ml-sise-loft.webp', finish: 'Şeffaf', neck: 'FEA 15', weightG: 53, heightMm: 85, widthMm: 55, depthMm: 30 },
  { code: 'PN-PL-50ML-KINGII', slug: '50ml-sise-king-ii', name: 'King II', category: '50ml-sise', volumeMl: 50, isSet: false, isNew: false, filename: '50ml-sise-king-ii.webp', finish: 'Şeffaf', neck: 'FEA 15', weightG: null, heightMm: null, widthMm: null, depthMm: null },
  { code: 'PN-PL-50ML-PEARLII', slug: '50ml-sise-pearl-ii', name: 'Pearl II', category: '50ml-sise', volumeMl: 50, isSet: false, isNew: false, filename: '50ml-sise-pearl-ii.webp', finish: 'Şeffaf', neck: 'FEA 15', weightG: 52, heightMm: 135, widthMm: 30, depthMm: 30 },
  { code: 'PN-PL-50ML-LADY', slug: '50ml-sise-lady', name: 'Lady', category: '50ml-sise', volumeMl: 50, isSet: false, isNew: false, filename: '50ml-sise-lady.webp', finish: 'Şeffaf', neck: 'FEA 15', weightG: null, heightMm: null, widthMm: null, depthMm: null },
  { code: 'PN-PL-50ML-PARIS', slug: '50ml-sise-paris', name: 'Paris', category: '50ml-sise', volumeMl: 50, isSet: false, isNew: false, filename: '50ml-sise-paris.webp', finish: 'Şeffaf', neck: 'FEA 15', weightG: null, heightMm: null, widthMm: null, depthMm: null },
  { code: 'PN-PL-50ML-STURDYII', slug: '50ml-sise-sturdy-ii', name: 'Sturdy II', category: '50ml-sise', volumeMl: 50, isSet: false, isNew: false, filename: '50ml-sise-sturdy-ii.webp', finish: 'Şeffaf', neck: 'FEA 15', weightG: 55, heightMm: 65, widthMm: 65, depthMm: 30 },
  { code: 'PN-PL-50ML-COREII', slug: '50ml-sise-core-ii', name: 'Core II', category: '50ml-sise', volumeMl: 50, isSet: false, isNew: false, filename: '50ml-sise-core-ii.webp', finish: 'Şeffaf', neck: 'FEA 15', weightG: null, heightMm: null, widthMm: null, depthMm: null },
  { code: 'PN-PL-50ML-SET-ROMA', slug: '50ml-set-roma', name: 'Roma Set', category: '50ml-set', volumeMl: 50, isSet: true, isNew: false, filename: '50ml-set-roma.webp', finish: 'Şeffaf', neck: 'FEA 15', weightG: 60, heightMm: 70, widthMm: 50, depthMm: 50 },
  { code: 'PN-PL-50ML-SET-DACOSTA', slug: '50ml-set-da-costa', name: 'Da Costa Set', category: '50ml-set', volumeMl: 50, isSet: true, isNew: false, filename: '50ml-set-da-costa.webp', finish: 'Renkli', neck: 'FEA 15', weightG: 61, heightMm: 75, widthMm: 70, depthMm: 35 },
  { code: 'PN-PL-50ML-SET-ORION', slug: '50ml-set-orion', name: 'Orion Set', category: '50ml-set', volumeMl: 50, isSet: true, isNew: true, filename: '50ml-set-orion.webp', finish: 'Şeffaf', neck: 'FEA 15', weightG: null, heightMm: null, widthMm: null, depthMm: null },
  { code: 'PN-PL-50ML-SET-BUGGLE', slug: '50ml-set-buggle', name: 'Buggle Set', category: '50ml-set', volumeMl: 50, isSet: true, isNew: true, filename: '50ml-set-buggle.webp', finish: 'Şeffaf', neck: 'FEA 15', weightG: null, heightMm: null, widthMm: null, depthMm: null },
  { code: 'PN-PL-50ML-SET-LOVER', slug: '50ml-set-lover', name: 'Lover Set', category: '50ml-set', volumeMl: 50, isSet: true, isNew: false, filename: '50ml-set-lover.webp', finish: 'Renkli', neck: 'FEA 15', weightG: 59, heightMm: 95, widthMm: 60, depthMm: 35 },
  { code: 'PN-PL-50ML-SET-BLAZER', slug: '50ml-set-blazer', name: 'Blazer Set', category: '50ml-set', volumeMl: 50, isSet: true, isNew: false, filename: '50ml-set-blazer.webp', finish: 'Şeffaf', neck: 'FEA 15', weightG: 60, heightMm: 90, widthMm: 65, depthMm: 25 },
  { code: 'PN-PL-50ML-SET-COZY', slug: '50ml-set-cozy', name: 'Cozy Set', category: '50ml-set', volumeMl: 50, isSet: true, isNew: false, filename: '50ml-set-cozy.webp', finish: 'Renkli', neck: 'FEA 15', weightG: null, heightMm: null, widthMm: null, depthMm: null },
  { code: 'PN-PL-50ML-SET-TWIST', slug: '50ml-set-twist', name: 'Twist Set', category: '50ml-set', volumeMl: 50, isSet: true, isNew: false, filename: '50ml-set-twist.webp', finish: 'Şeffaf', neck: 'FEA 15', weightG: null, heightMm: null, widthMm: null, depthMm: null },
]
