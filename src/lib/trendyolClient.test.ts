import test from 'node:test'
import assert from 'node:assert/strict'
import { fetchTrendyolPackages, packageToOrderData, TrendyolError, type TrendyolPackage } from './trendyolClient'

const creds = { sellerId: '123456', apiKey: 'KEY-ABC', apiSecret: 'SECRET-XYZ' }
const range = { start: new Date('2026-12-01T00:00:00+03:00'), end: new Date('2026-12-02T00:00:00+03:00') }

type Call = { url: string; headers: Record<string, string> }
function makeFetch(pages: { status: number; json: unknown }[], calls: Call[]) {
  let n = 0
  return (async (url: string, init?: RequestInit) => {
    calls.push({ url: String(url), headers: (init?.headers ?? {}) as Record<string, string> })
    const r = pages[Math.min(n++, pages.length - 1)]
    return { ok: r.status >= 200 && r.status < 300, status: r.status, json: async () => r.json } as Response
  }) as unknown as typeof fetch
}
const page = (totalPages: number, ids: number[]) => ({ status: 200, json: { totalElements: ids.length, totalPages, page: 0, size: 200, content: ids.map((id) => ({ shipmentPackageId: id })) } })

test('istek: v2 adresi, ms tarihleri, size=200, Basic yetki ve User-Agent', async () => {
  const calls: Call[] = []
  await fetchTrendyolPackages(creds, range, { fetch: makeFetch([page(1, [1])], calls) })
  const u = new URL(calls[0].url)
  assert.equal(u.origin + u.pathname, 'https://apigw.trendyol.com/integration/order/sellers/123456/v2/orders')
  assert.equal(u.searchParams.get('startDate'), String(range.start.getTime()))
  assert.equal(u.searchParams.get('endDate'), String(range.end.getTime()))
  assert.equal(u.searchParams.get('size'), '200')
  assert.equal(u.searchParams.get('page'), '0')
  assert.equal(calls[0].headers.Authorization, 'Basic ' + Buffer.from('KEY-ABC:SECRET-XYZ').toString('base64'))
  assert.equal(calls[0].headers['User-Agent'], '123456 - SelfIntegration')
})

test('sayfalama: totalPages kadar istek, paketler birleşir', async () => {
  const calls: Call[] = []
  const out = await fetchTrendyolPackages(creds, range, { fetch: makeFetch([page(3, [1, 2]), page(3, [3]), page(3, [4, 5])], calls) })
  assert.equal(calls.length, 3)
  assert.deepEqual(out.map((p) => p.shipmentPackageId), [1, 2, 3, 4, 5])
  assert.equal(new URL(calls[2].url).searchParams.get('page'), '2')
})

test('sayfalama en çok 10 sayfa ile sınırlıdır', async () => {
  const calls: Call[] = []
  await fetchTrendyolPackages(creds, range, { fetch: makeFetch([page(50, [1])], calls) })
  assert.equal(calls.length, 10)
})

test('401/500 → TrendyolError; mesajda anahtar/sır geçmez', async () => {
  for (const status of [401, 500]) {
    const f = makeFetch([{ status, json: { message: 'SECRET-XYZ KEY-ABC geçersiz' } }], [])
    await assert.rejects(fetchTrendyolPackages(creds, range, { fetch: f }), (e: Error) =>
      e instanceof TrendyolError && e.message.includes(String(status)) && !e.message.includes('SECRET-XYZ') && !e.message.includes('KEY-ABC'))
  }
})

test('ağ hatası → TrendyolError', async () => {
  const f = (async () => { throw new Error('ECONNRESET KEY-ABC') }) as unknown as typeof fetch
  await assert.rejects(fetchTrendyolPackages(creds, range, { fetch: f }), (e: Error) => e instanceof TrendyolError && !e.message.includes('KEY-ABC'))
})

const pkg: TrendyolPackage = {
  shipmentPackageId: 9876543210, orderNumber: '10101010', orderDate: 1796112000000, status: 'Picking',
  cargoTrackingNumber: 7770001112223, cargoProviderName: 'MNG Kargo Marketplace',
  customerFirstName: 'Ayşe', customerLastName: 'Yılmaz', customerEmail: 'a@b.com', commercial: false,
  packageTotalPrice: 1198,
  identityNumber: '12345678901',
  invoiceAddress: { fullName: 'Ayşe Yılmaz', fullAddress: 'Fatura Mah. 5. Sk. No:9', city: 'Ankara', district: 'Çankaya', taxOffice: 'Çankaya VD', taxNumber: '1234567890', company: 'Yılmaz Ltd.' },
  shipmentAddress: { fullName: 'Ayşe Yılmaz', fullAddress: 'Atatürk Mah. 1. Sk. No:3', city: 'İstanbul', district: 'Silivri', phone: '5551112233' },
  lines: [{ barcode: '868', productName: 'PN M 1', quantity: 2, lineUnitPrice: 599, vatRate: 20 }],
}

test('packageToOrderData: alanlar eşlenir, anahtar paket kimliğidir', () => {
  const d = packageToOrderData(pkg)
  assert.equal(d.trendyolOrderId, '9876543210')
  assert.equal(d.orderNumber, '10101010')
  assert.equal(d.orderDate?.getTime(), 1796112000000)
  assert.equal(d.status, 'Picking')
  assert.equal(d.packageStatus, 'Picking')
  assert.equal(d.totalPrice, 1198)
  assert.equal(d.shipmentTrackingNo, '7770001112223')
  assert.equal(d.cargoProviderName, 'MNG Kargo Marketplace')
  assert.equal(d.customerName, 'Ayşe Yılmaz')
  assert.equal(d.customerCity, 'İstanbul')
  assert.equal(d.customerEmail, 'a@b.com')
  assert.equal(d.customerPhone, '5551112233')
  assert.equal(d.isCommercial, false)
  assert.deepEqual(d.lines, pkg.lines)
  assert.deepEqual(d.shipmentAddress, pkg.shipmentAddress)
  assert.deepEqual(d.invoiceInfo, {
    identityNumber: '12345678901', taxNumber: '1234567890', taxOffice: 'Çankaya VD', company: 'Yılmaz Ltd.', fullName: 'Ayşe Yılmaz',
    address: { fullAddress: 'Fatura Mah. 5. Sk. No:9', city: 'Ankara', district: 'Çankaya' },
  })
})

test('packageToOrderData: eksik alanlar null/varsayılan, kurumsal işaret taşınır', () => {
  const d = packageToOrderData({ shipmentPackageId: 5, commercial: true })
  assert.equal(d.trendyolOrderId, '5')
  assert.equal(d.orderNumber, null)
  assert.equal(d.orderDate, null)
  assert.equal(d.shipmentTrackingNo, null)
  assert.equal(d.customerName, null)
  assert.equal(d.totalPrice, 0)
  assert.equal(d.isCommercial, true)
  assert.equal(d.status, 'Created')
})
