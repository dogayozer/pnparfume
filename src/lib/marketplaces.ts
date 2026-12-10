// Pazaryeri profilleri: her pazaryerinin sütunları ve kuralları ayrı. Yeni pazaryeri = MARKETPLACES'e yeni kayıt.
import type { toApiProduct } from './apiV1'

export type MarketProduct = ReturnType<typeof toApiProduct>
export type MarketOptions = { teslimatSablonu: string; hazirlik: number; fiyatCarpani: number }
export type Marketplace = {
  genders: string[]
  sheetName: string
  columns: string[]
  row: (p: MarketProduct, o: MarketOptions) => Record<string, string | number>
}

// --- N11 (şablon: 1002581 Erkek Parfüm, 1002582 Kadın Parfüm) ---
// Sütun adları şablondakiyle birebir aynıdır (sondaki boşluklar dahil).
const N11_CATEGORY: Record<string, number> = { Erkek: 1002581, Kadın: 1002582 }
const N11_IMAGES = Array.from({ length: 12 }, (_, i) => `Görsel ${i + 1}`)
const N11_COLUMNS = [
  'Stok Kodu', 'Model Kodu ', 'Marka ', 'Kategori ', 'Para Birimi', 'Ürün Adı', 'Ürün Açıklaması',
  'Piyasa Satış Fiyatı (KDV Dahil)', 'N11 Satış Fiyatı (KDV Dahil)', 'Stok', 'KDV Oranı', ...N11_IMAGES,
  'Hazırlık Süresi ', 'Teslimat Şablonu İsmi', 'Katalog ID', 'Barkod (GTIN,EAN)', 'Maksimum Satış Adedi',
  'Koku Çeşidi', 'Ürün Miktarı', 'Ürün Özelliği', 'Cinsiyet', 'Refill',
]
// İki şablonda da bulunan "Koku Çeşidi" değerleri.
const N11_SCENTS = [
  'Ada Esintisi', 'Amber', 'Aromatik', 'Bahar', 'Baharat', 'Baharatlı', 'Çiçek', 'Çiçeksi', 'Egzotik', 'Ferah', 'Fresh',
  'Lavanta', 'Meyve', 'Meyveli', 'Narenciye', 'Odunsu', 'Oryantal', 'Şekerli', 'Tatlı', 'Turunçgil', 'Vanilya', 'Yasemin',
]

const lower = (s: string) => s.toLocaleLowerCase('tr-TR')
function n11Scent(families: string[]): string {
  for (const word of families.flatMap((f) => [f, ...f.split(/[^\p{L}]+/u)])) {
    const hit = N11_SCENTS.find((s) => lower(s) === lower(word))
    if (hit) return hit
  }
  return 'Diğer'
}

const money = (n: number) => Math.round(n * 100) / 100
const noteText = (label: string, v: string) => (v && v !== 'Gizli Formül' ? ` ${label}: ${v}.` : '')

// Pazaryerleri açıklamada marka adı istemiyor; serbest ilan metni yerine kendi notalarımız yazılır.
const description = (p: MarketProduct) =>
  `${p.volumeMl} ml ${p.type === 'EXTRAIT' ? 'Extrait de Parfum' : 'Eau de Parfum'}, ${lower(p.gender)} parfümü.`
  + noteText('Üst notalar', p.notes.top) + noteText('Kalp notalar', p.notes.heart) + noteText('Dip notalar', p.notes.base)

const n11: Marketplace = {
  genders: Object.keys(N11_CATEGORY),
  sheetName: 'Toplu Ürün Ekle',
  columns: N11_COLUMNS,
  row(p, o) {
    const extrait = p.type === 'EXTRAIT'
    const price = money((p.price ?? 0) * o.fiyatCarpani)
    const values: (string | number)[] = [
      p.sku, p.sku, p.brand === 'Pien Parfum' ? 'Pien' : p.brand, N11_CATEGORY[p.gender], 'TRY',
      `${p.name} ${p.category} ${extrait ? 'Extrait de Parfum' : 'EDP'} ${p.volumeMl} ml`,
      description(p),
      // Pazaryerleri liste fiyatının satış fiyatından düşük olmasını kabul etmiyor.
      Math.max(price, money((p.listPrice ?? 0) * o.fiyatCarpani)), price, p.stock ?? 0, '%20',
      ...N11_IMAGES.map((_, i) => p.images[i] ?? ''),
      o.hazirlik, o.teslimatSablonu, '', p.barcode ?? '', '',
      n11Scent(p.families), `${p.volumeMl} ML`, extrait ? 'Extrait De Parfum' : 'EDP', p.gender, 'Hayır',
    ]
    return Object.fromEntries(N11_COLUMNS.map((c, i) => [c, values[i]]))
  },
}

// --- Hepsiburada (şablon: "Parfüm" sayfası; başlıklar 3. satırda, veri 4. satırdan) ---
const HB_IMAGES = Array.from({ length: 10 }, (_, i) => `Görsel${i + 1}`)
const HB_COLUMNS = [
  'Ürün Adı', 'Satıcı Stok Kodu', 'Barkod', 'Model Kodu', 'Ürün Açıklaması', 'Marka', 'Desi', 'KDV', 'Garanti Süresi (Ay)',
  ...HB_IMAGES, 'Fiyat', 'Stok', 'Video', 'Hacim', 'Renk', 'Parfüm Türü', 'Parfüm Mililitre', 'Cinsiyet', 'Koku Tipi',
  'Kalıcılık', 'Yoğunluk', 'Şişe Tasarımı', 'Kombin ID', 'Parça Sayısı', 'İthalatçı/ Yetkili Temsilci/ İfa Hizmet Sağlayıcı',
  'Kullanım Talimatı/Uyarıları', 'Paket Görseli (arka)', 'Menşei', 'CE Uygunluk Sembolu', 'Üretici Bilgisi', 'Paket Görseli (ön)',
]
// Şablonun "Koku Tipi" listesinden, koku ailelerimizle ve notalarımızla eşleşebilen değerler.
const HB_SCENTS = [
  'Amber', 'Aromatik', 'Aromatik Odunsu', 'Aromatik Temiz', 'Badem', 'Baharatlı', 'Baharatlı Odunsu', 'Bergamot',
  'Deniz Esintisi', 'Deri', 'Doğal', 'Egzotik', 'Ferah', 'Gül', 'Lavanta', 'Limon', 'Meyveli', 'Meyveli Oryantal',
  'Meyveli Tatlı', 'Meyveli Taze', 'Meyveli Çiçeksi', 'Narenciye', 'Odunsu', 'Odunsu Aromatik', 'Odunsu Baharatlı',
  'Odunsu Çiçeksi', 'Oryantal', 'Oryantal Baharatlı', 'Oryantal Odunsu', 'Ozonik', 'Pudralı Temiz', 'Tatlı', 'Taze',
  'Tropikal', 'Turunçgil', 'Vanilya', 'Çikolata', 'Çiçek', 'Çiçeksi', 'Çiçeksi Ferah', 'Çiçeksi Oryantal', 'Şipre',
]

// Önce aileler (ilk ikisi birlikte, sonra tek tek), yoksa notalar; hiçbiri uymazsa boş bırakılır.
function hbScent(p: MarketProduct): string {
  const words = p.families.flatMap((f) => [f, ...f.split(/[^\p{L}]+/u)])
  const notes = [p.notes.top, p.notes.heart, p.notes.base].flatMap((n) => (n ?? '').split(',')).map((n) => n.trim())
  for (const word of [p.families.slice(0, 2).join(' '), ...words, ...notes]) {
    const hit = HB_SCENTS.find((s) => lower(s) === lower(word))
    if (hit) return hit
  }
  return ''
}

const hepsiburada: Marketplace = {
  genders: ['Erkek', 'Kadın', 'Unisex'],
  sheetName: 'Parfüm',
  columns: HB_COLUMNS,
  row(p, o) {
    const brand = p.brand === 'Pien Parfum' ? 'Pien' : p.brand
    const title = `${p.name} ${p.category} ${p.type === 'EXTRAIT' ? 'Extrait de Parfum' : 'EDP'} ${p.volumeMl} ml`
    const values: Record<string, string | number> = {
      // Hepsiburada ürün adının markayla başlamasını istiyor.
      'Ürün Adı': brand === 'PN Parfüm' ? title.replace(/^PN /, 'PN Parfüm ') : title,
      'Satıcı Stok Kodu': p.sku, 'Barkod': p.barcode ?? '', 'Model Kodu': p.sku,
      'Ürün Açıklaması': description(p),
      'Marka': brand, 'Desi': 1, 'KDV': 20, 'Garanti Süresi (Ay)': 0,
      ...Object.fromEntries(HB_IMAGES.map((c, i) => [c, p.images[i] ?? ''])),
      'Fiyat': money((p.price ?? 0) * o.fiyatCarpani), 'Stok': p.stock ?? 0,
      'Hacim': `${p.volumeMl} ml`, 'Parfüm Mililitre': `${p.volumeMl} ml`,
      'Parfüm Türü': p.type === 'EXTRAIT' ? 'Parfüm Esansı' : 'EDP',
      'Cinsiyet': p.gender, 'Koku Tipi': hbScent(p), 'Menşei': 'TR - Türkiye',
    }
    return Object.fromEntries(HB_COLUMNS.map((c) => [c, values[c] ?? '']))
  },
}

export const MARKETPLACES: Record<string, Marketplace> = { n11, hepsiburada }
