import { test } from 'node:test'
import assert from 'node:assert/strict'
import { orderWhere, pageParams, toApiOrder, toApiProduct } from './apiV1'

const order = {
  orderNumber: 'PN1',
  status: 'paid',
  paymentMethod: 'card',
  totalAmount: 1150,
  discountApplied: 100,
  customerName: 'Test Kişi',
  customerEmail: 't@example.test',
  customerPhone: '5000000000',
  customerAddress: 'Test Mah. İstanbul',
  items: [{ sku: 'M12', quantity: 9, price: 1 }],
  orderItems: [{ sku: 'M12', name: 'serbest metin', quantity: 2, price: 600, size: '50ml' }],
  cargoCompany: null,
  trackingCode: null,
  parasutStatus: 'draft',
  parasutInvoiceNo: null,
  createdAt: new Date('2026-12-10T10:00:00Z'),
  updatedAt: new Date('2026-12-10T11:00:00Z'),
  ip_address: '1.2.3.4',
}

test('sipariş yanıtı: kalemler kod adıyla, kargo tutardan hesaplanır, iç alanlar sızmaz', () => {
  const o = toApiOrder(order)
  assert.deepEqual(o.items, [{ sku: 'M12', name: 'PN M12', quantity: 2, unitPrice: 600, size: '50ml' }])
  assert.equal(o.shippingCost, 50)
  assert.equal(o.currency, 'TRY')
  assert.equal(o.vatIncluded, true)
  assert.deepEqual(o.parasut, { status: 'draft', invoiceNo: null })
  assert.ok(!JSON.stringify(o).includes('1.2.3.4'))
  assert.ok(!JSON.stringify(o).includes('serbest metin'))
})

test('orderItems yoksa items alanı kullanılır', () => {
  const o = toApiOrder({ ...order, orderItems: [], totalAmount: 100, discountApplied: 0, items: [{ sku: 'M12', quantity: 1, price: 100 }] })
  assert.equal(o.items.length, 1)
  assert.equal(o.shippingCost, 0)
})

const product = {
  sku: 'M12', barcode: '869', gender: 'Erkek', publish_status: 'ACTIVE', updatedAt: new Date(0), base_cost: 300,
  top_notes: 'Limon', heart_notes: 'Lavanta', base_notes: 'Misk', fragrance_family: ['Odunsu'],
  marketplaceListings: [{ price: 450, marketPrice: 600, stock: 7, images: ['http://parfumtasarla.com/a.jpg', '/b.jpg', 'https://cdn.dsmcdn.com/c.jpg'], description: 'Açıklama' }],
  original_name: 'GIZLI', seo_name: 'GIZLI',
}

test('ürün yanıtı: sitedeki fiyat, stok, mutlak görsel adresleri; orijinal ad yok', () => {
  const p = toApiProduct(product, 'https://x.test')
  assert.equal(p.name, 'PN M12')
  assert.equal(p.price, 450)
  assert.equal(p.listPrice, 600)
  assert.equal(p.currency, 'TRY')
  assert.equal(p.stock, 7)
  assert.equal(p.inStock, true)
  assert.deepEqual(p.images, [
    'https://x.test/api/media-proxy?url=http%3A%2F%2Fparfumtasarla.com%2Fa.jpg',
    'https://x.test/b.jpg',
    'https://cdn.dsmcdn.com/c.jpg',
  ])
  assert.equal(p.description, 'Açıklama')
  assert.deepEqual(p.notes, { top: 'Limon', heart: 'Lavanta', base: 'Misk' })
  assert.deepEqual(p.families, ['Odunsu'])
  assert.ok(!JSON.stringify(p).includes('GIZLI'))
})

test('pazaryeri kaydı olmayan ürün: site gibi taban fiyat, görsel ve stok yok', () => {
  const p = toApiProduct({ ...product, marketplaceListings: [], publish_status: 'OUT_OF_STOCK' }, 'https://x.test')
  assert.equal(p.price, 300)
  assert.equal(p.listPrice, null)
  assert.equal(p.stock, null)
  assert.equal(p.inStock, false)
  assert.deepEqual(p.images, [])
  assert.equal(p.description, null)
  assert.equal(toApiProduct({ ...product, marketplaceListings: [], base_cost: 0 }, 'https://x.test').price, null)
})

test('ürün yanıtı: marka, hacim ve tür koleksiyona göre', () => {
  const info = (sku: string) => {
    const { brand, volumeMl, type } = toApiProduct({ ...product, sku }, 'https://x.test')
    return [brand, volumeMl, type]
  }
  assert.deepEqual(info('M12'), ['PN Parfüm', 50, 'EDP'])
  assert.deepEqual(info('Pien M 1'), ['Pien Parfum', 50, 'EDP'])
  assert.deepEqual(info('CS-E-ARO-01'), ['Pien Parfum', 50, 'EDP'])
  assert.deepEqual(info('Pien Intense 558'), ['Pien Parfum', 60, 'EDP'])
  assert.deepEqual(info('Pien LUX 1'), ['Pien Parfum', 100, 'EXTRAIT'])
})

test('ürün yanıtı: pazaryeri kategorisi cinsiyetten, koku ailesi ilk aileden; tanımsızsa null', () => {
  const info = (gender: string, fragrance_family: string[] = ['Odunsu', 'Baharatlı']) => {
    const p = toApiProduct({ ...product, gender, fragrance_family }, 'https://x.test')
    return [p.gender, p.category, p.categorySlug, p.fragranceFamily]
  }
  assert.deepEqual(info('Erkek'), ['Erkek', 'Erkek Parfüm', 'erkek-parfum', 'Odunsu'])
  assert.deepEqual(info('Kadın'), ['Kadın', 'Kadın Parfüm', 'kadin-parfum', 'Odunsu'])
  assert.deepEqual(info('Unisex', []), ['Unisex', 'Unisex Parfüm', 'unisex-parfum', null])
  assert.deepEqual(info(''), ['', null, null, 'Odunsu'])
})

test('sayfalama sınırlanır, geçersiz tarih hata verir', () => {
  assert.deepEqual(pageParams(new URLSearchParams('page=0&pageSize=9999')), { page: 1, pageSize: 100 })
  assert.deepEqual(pageParams(new URLSearchParams('')), { page: 1, pageSize: 50 })
  assert.deepEqual(orderWhere(new URLSearchParams('status=paid&updatedSince=2026-12-01T00:00:00Z')), {
    where: { status: 'paid', updatedAt: { gte: new Date('2026-12-01T00:00:00Z') } },
  })
  assert.ok('error' in orderWhere(new URLSearchParams('updatedSince=dun')))
})
