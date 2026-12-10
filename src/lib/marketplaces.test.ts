import { test } from 'node:test'
import assert from 'node:assert/strict'
import { MARKETPLACES } from './marketplaces'
import { toApiProduct } from './apiV1'

const row = {
  sku: 'Pien M 1', barcode: '2900000000018', gender: 'Erkek', publish_status: 'ACTIVE', updatedAt: new Date(0), base_cost: 0,
  top_notes: 'Limon', heart_notes: 'Gizli Formül', base_notes: 'Misk', fragrance_family: ['Bilinmeyen', 'Odunsu & Baharatlı'],
  marketplaceListings: [{ price: 599, marketPrice: 999, stock: 7, images: ['/a.jpg', '/b.jpg'], description: 'serbest metin' }],
}
const product = (over: Partial<typeof row> = {}) => toApiProduct({ ...row, ...over }, 'https://x.test')
const n11 = MARKETPLACES.n11
const opts = { teslimatSablonu: 'Standart', hazirlik: 1, fiyatCarpani: 1 }

test('n11: satır şablonun sütun adlarıyla ve n11 değerleriyle dolar', () => {
  const r = n11.row(product(), opts)
  assert.deepEqual(Object.keys(r), n11.columns)
  assert.equal(n11.columns.length, 33)
  assert.equal(r['Stok Kodu'], 'Pien M 1')
  assert.equal(r['Marka '], 'Pien')
  assert.equal(r['Kategori '], 1002581)
  assert.equal(r['Ürün Adı'], 'Pien M 1 Erkek Parfüm EDP 50 ml')
  assert.equal(r['Ürün Açıklaması'], '50 ml Eau de Parfum, erkek parfümü. Üst notalar: Limon. Dip notalar: Misk.')
  assert.equal(r['N11 Satış Fiyatı (KDV Dahil)'], 599)
  assert.equal(r['Piyasa Satış Fiyatı (KDV Dahil)'], 999)
  assert.equal(r['Stok'], 7)
  assert.equal(r['Görsel 2'], 'https://x.test/b.jpg')
  assert.equal(r['Görsel 3'], '')
  assert.equal(r['Koku Çeşidi'], 'Odunsu')
  assert.equal(r['Ürün Miktarı'], '50 ML')
  assert.equal(r['Ürün Özelliği'], 'EDP')
  assert.equal(r['Teslimat Şablonu İsmi'], 'Standart')
})

test('n11: kadın kategorisi, PN markası, extrait, fiyat çarpanı ve eşleşmeyen koku', () => {
  const r = n11.row(product({ sku: 'W3', gender: 'Kadın', fragrance_family: [] }), { ...opts, fiyatCarpani: 1.1 })
  assert.equal(r['Marka '], 'PN Parfüm')
  assert.equal(r['Kategori '], 1002582)
  assert.equal(r['N11 Satış Fiyatı (KDV Dahil)'], 658.9)
  assert.equal(r['Piyasa Satış Fiyatı (KDV Dahil)'], 1098.9)
  assert.equal(r['Koku Çeşidi'], 'Diğer')
  assert.equal(n11.row(product({ sku: 'Pien LUX 1' }), opts)['Ürün Özelliği'], 'Extrait De Parfum')
})

test('hepsiburada: satır şablonun sütun adlarıyla dolar, ad markayla başlar', () => {
  const hb = MARKETPLACES.hepsiburada
  const r = hb.row(product(), opts)
  assert.deepEqual(Object.keys(r), hb.columns)
  assert.equal(hb.columns.length, 40)
  assert.equal(hb.sheetName, 'Parfüm')
  assert.deepEqual(hb.genders, ['Erkek', 'Kadın', 'Unisex'])
  assert.equal(r['Ürün Adı'], 'Pien M 1 Erkek Parfüm EDP 50 ml')
  assert.equal(r['Marka'], 'Pien')
  assert.equal(r['Barkod'], '2900000000018')
  assert.equal(r['KDV'], 20)
  assert.equal(r['Fiyat'], 599)
  assert.equal(r['Görsel2'], 'https://x.test/b.jpg')
  assert.equal(r['Parfüm Türü'], 'EDP')
  assert.equal(r['Parfüm Mililitre'], '50 ml')
  assert.equal(r['Koku Tipi'], 'Odunsu')
  assert.equal(r['Menşei'], 'TR - Türkiye')
})

test('hepsiburada: PN markası ada eklenir, extrait, çift aile ve notadan koku tipi', () => {
  const hb = MARKETPLACES.hepsiburada
  const pn = hb.row(product({ sku: 'W3', gender: 'Kadın', fragrance_family: ['Oryantal', 'Odunsu'] }), opts)
  assert.equal(pn['Ürün Adı'], 'PN Parfüm W3 Kadın Parfüm EDP 50 ml')
  assert.equal(pn['Koku Tipi'], 'Oryantal Odunsu')
  assert.equal(hb.row(product({ sku: 'Pien LUX 1' }), opts)['Parfüm Türü'], 'Parfüm Esansı')
  assert.equal(hb.row(product({ fragrance_family: [], top_notes: 'Karabiber, Lavanta' }), opts)['Koku Tipi'], 'Lavanta')
  assert.equal(hb.row(product({ fragrance_family: [], top_notes: 'Nar', base_notes: 'Misk' }), opts)['Koku Tipi'], '')
})

test('n11: liste fiyatı satış fiyatından düşükse satış fiyatı yazılır', () => {
  const r = n11.row(product({ marketplaceListings: [{ ...row.marketplaceListings[0], price: 699, marketPrice: 599 }] }), opts)
  assert.equal(r['Piyasa Satış Fiyatı (KDV Dahil)'], 699)
})

test('n11: piyasa fiyatı yoksa satış fiyatı yazılır; yalnız Erkek ve Kadın', () => {
  const r = n11.row(product({ marketplaceListings: [{ ...row.marketplaceListings[0], marketPrice: null as unknown as number }] }), opts)
  assert.equal(r['Piyasa Satış Fiyatı (KDV Dahil)'], 599)
  assert.deepEqual(n11.genders, ['Erkek', 'Kadın'])
})
