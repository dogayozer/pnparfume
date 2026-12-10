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
      // N11 açıklamada marka adı istemiyor; serbest ilan metni yerine kendi notalarımız yazılır.
      `${p.volumeMl} ml ${extrait ? 'Extrait de Parfum' : 'Eau de Parfum'}, ${lower(p.gender)} parfümü.`
        + noteText('Üst notalar', p.notes.top) + noteText('Kalp notalar', p.notes.heart) + noteText('Dip notalar', p.notes.base),
      p.listPrice ? money(p.listPrice * o.fiyatCarpani) : price, price, p.stock ?? 0, '%20',
      ...N11_IMAGES.map((_, i) => p.images[i] ?? ''),
      o.hazirlik, o.teslimatSablonu, '', p.barcode ?? '', '',
      n11Scent(p.families), `${p.volumeMl} ML`, extrait ? 'Extrait De Parfum' : 'EDP', p.gender, 'Hayır',
    ]
    return Object.fromEntries(N11_COLUMNS.map((c, i) => [c, values[i]]))
  },
}

export const MARKETPLACES: Record<string, Marketplace> = { n11 }
