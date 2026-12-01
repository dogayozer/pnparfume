import test from 'node:test'
import assert from 'node:assert/strict'
import { createDraftSalesInvoice, ParasutError } from './parasutClient'
import type { InvoicePlan } from './parasutInvoice'

const ENV = { PARASUT_COMPANY_ID: '520170' }

const plan: InvoicePlan = {
  contact: { name: 'Ayşe Yılmaz', email: 'a@b.com', phone: '05551112233', address: 'Silivri / İstanbul', taxNumber: '11111111111' },
  lines: [
    { description: 'Pien M 1', quantity: 2, unitPriceNet: 499.17, vatRate: 20, kind: 'product' },
    { description: 'Kargo', quantity: 1, unitPriceNet: 40.83, vatRate: 20, kind: 'shipping' },
  ],
  invoiceDiscountNet: 0,
  description: 'Sipariş PN-1001',
}

type Call = { url: string; method: string; headers: Record<string, string>; body: any }
function makeFetch(handler: (c: Call) => { status: number; json: unknown }, calls: Call[]) {
  return (async (url: string, init?: RequestInit) => {
    const c: Call = { url: String(url), method: init?.method ?? 'GET', headers: (init?.headers ?? {}) as Record<string, string>, body: init?.body ? JSON.parse(String(init.body)) : undefined }
    calls.push(c)
    const r = handler(c)
    return { ok: r.status >= 200 && r.status < 300, status: r.status, json: async () => r.json } as Response
  }) as unknown as typeof fetch
}
const getToken = async () => 'TOK123'

test('mevcut kişi e-postayla bulunursa yeni kişi oluşturulmaz', async () => {
  const calls: Call[] = []
  const f = makeFetch((c) => {
    if (c.method === 'GET' && c.url.includes('/contacts')) return { status: 200, json: { data: [{ id: '77', type: 'contacts' }] } }
    if (c.method === 'GET' && c.url.includes('/products')) return { status: 200, json: { data: [{ id: 'P1' }] } }
    if (c.url.endsWith('/sales_invoices')) return { status: 201, json: { data: { id: '9001' } } }
    return { status: 500, json: {} }
  }, calls)
  const r = await createDraftSalesInvoice(plan, { fetch: f, env: ENV, getToken })
  assert.equal(r.invoiceId, '9001')
  assert.ok(calls.every((c) => !(c.method === 'POST' && c.url.endsWith('/contacts'))))
  const inv = calls.find((c) => c.url.endsWith('/sales_invoices'))!
  assert.equal(inv.body.data.relationships.contact.data.id, '77')
})

test('kişi bulunamazsa oluşturulur (TC 11111111111, bireysel müşteri)', async () => {
  const calls: Call[] = []
  const f = makeFetch((c) => {
    if (c.method === 'GET') return { status: 200, json: { data: [] } }
    if (c.url.endsWith('/contacts')) return { status: 201, json: { data: { id: '78' } } }
    return { status: 201, json: { data: { id: '9002' } } }
  }, calls)
  await createDraftSalesInvoice(plan, { fetch: f, env: ENV, getToken })
  const created = calls.find((c) => c.method === 'POST' && c.url.endsWith('/contacts'))!
  assert.equal(created.body.data.attributes.tax_number, '11111111111')
  assert.equal(created.body.data.attributes.name, 'Ayşe Yılmaz')
  assert.equal(created.body.data.attributes.contact_type, 'person')
  assert.equal(created.body.data.attributes.account_type, 'customer')
})

test('e-posta boşsa kişi araması yapılmaz, doğrudan oluşturulur', async () => {
  const calls: Call[] = []
  const f = makeFetch((c) => (c.url.endsWith('/contacts') ? { status: 201, json: { data: { id: '79' } } } : { status: 201, json: { data: { id: '9003' } } }), calls)
  await createDraftSalesInvoice({ ...plan, contact: { ...plan.contact, email: '' } }, { fetch: f, env: ENV, getToken })
  assert.ok(calls.every((c) => !(c.method === 'GET' && c.url.includes('/contacts'))))
})

test('her satır bir ürün/hizmet kaydına bağlanır: bulunmazsa oluşturulur, ürün ve kargo ayrı kayıt', async () => {
  const calls: Call[] = []
  const f = makeFetch((c) => {
    if (c.method === 'GET' && c.url.includes('/contacts')) return { status: 200, json: { data: [{ id: '77' }] } }
    if (c.method === 'GET' && c.url.includes('/products')) return { status: 200, json: { data: [] } }
    if (c.method === 'POST' && c.url.endsWith('/products')) return { status: 201, json: { data: { id: c.body.data.attributes.name === 'Kargo' ? 'P-SHIP' : 'P-PERF' } } }
    return { status: 201, json: { data: { id: '9007' } } }
  }, calls)
  await createDraftSalesInvoice(plan, { fetch: f, env: ENV, getToken })
  const createdNames = calls.filter((c) => c.method === 'POST' && c.url.endsWith('/products')).map((c) => c.body.data.attributes.name).sort()
  assert.deepEqual(createdNames, ['Kargo', 'PN'])
  const created = calls.find((c) => c.method === 'POST' && c.url.endsWith('/products'))!
  assert.equal(created.body.data.attributes.vat_rate, 20)
  const details = calls.find((c) => c.url.endsWith('/sales_invoices'))!.body.data.relationships.details.data
  assert.equal(details[0].relationships.product.data.id, 'P-PERF')
  assert.equal(details[0].relationships.product.data.type, 'products')
  assert.equal(details[1].relationships.product.data.id, 'P-SHIP')
})

test('mevcut ürün kaydı bulunursa yeni ürün oluşturulmaz', async () => {
  const calls: Call[] = []
  const f = makeFetch((c) => {
    if (c.method === 'GET') return { status: 200, json: { data: [{ id: 'EXIST-1' }] } }
    return { status: 201, json: { data: { id: '9008' } } }
  }, calls)
  await createDraftSalesInvoice(plan, { fetch: f, env: ENV, getToken })
  assert.ok(calls.every((c) => !(c.method === 'POST' && c.url.endsWith('/products'))))
  const details = calls.find((c) => c.url.endsWith('/sales_invoices'))!.body.data.relationships.details.data
  assert.equal(details[0].relationships.product.data.id, 'EXIST-1')
})

test('fatura gövdesi: kalem sayısı kadar detay, indirim alanı; onay/e-arşiv çağrısı yok', async () => {
  const calls: Call[] = []
  const f = makeFetch((c) => (c.method === 'GET' ? { status: 200, json: { data: [{ id: '77' }] } } : { status: 201, json: { data: { id: '9004' } } }), calls)
  await createDraftSalesInvoice({ ...plan, invoiceDiscountNet: 83.33 }, { fetch: f, env: ENV, getToken })
  const inv = calls.find((c) => c.url.endsWith('/sales_invoices'))!
  const details = inv.body.data.relationships.details.data
  assert.equal(details.length, 2)
  assert.equal(details[0].attributes.quantity, 2)
  assert.equal(details[0].attributes.unit_price, 499.17)
  assert.equal(details[0].attributes.vat_rate, 20)
  assert.equal(inv.body.data.attributes.invoice_discount, 83.33)
  assert.equal(inv.body.data.attributes.item_type, 'invoice')
  assert.ok(calls.every((c) => !/e_archives|e_invoices|pay|formalize/i.test(c.url)))
})

test('fatura tarihi İstanbul gününe göre yazılır (gece 00:30 TR = önceki gün UTC olmamalı)', async () => {
  const calls: Call[] = []
  const f = makeFetch((c) => (c.method === 'GET' ? { status: 200, json: { data: [{ id: '77' }] } } : { status: 201, json: { data: { id: '9006' } } }), calls)
  // 2026-03-11 00:30 İstanbul (UTC+3) = 2026-03-10 21:30 UTC
  await createDraftSalesInvoice(plan, { fetch: f, env: ENV, getToken, now: () => new Date('2026-03-10T21:30:00Z') })
  const inv = calls.find((c) => c.url.endsWith('/sales_invoices'))!
  assert.equal(inv.body.data.attributes.issue_date, '2026-03-11')
  assert.equal(inv.body.data.attributes.due_date, '2026-03-11')
})

test('istekler Bearer token ve şirket numarasıyla gider', async () => {
  const calls: Call[] = []
  const f = makeFetch((c) => (c.method === 'GET' ? { status: 200, json: { data: [{ id: '77' }] } } : { status: 201, json: { data: { id: '9005' } } }), calls)
  await createDraftSalesInvoice(plan, { fetch: f, env: ENV, getToken })
  for (const c of calls) {
    assert.equal(c.headers.Authorization, 'Bearer TOK123')
    assert.ok(c.url.startsWith('https://api.parasut.com/v4/520170/'))
  }
})

test('401/500 → ParasutError ve mesajda token yok', async () => {
  for (const status of [401, 500]) {
    const f = makeFetch(() => ({ status, json: { errors: [{ detail: 'TOK123 geçersiz' }] } }), [])
    await assert.rejects(createDraftSalesInvoice(plan, { fetch: f, env: ENV, getToken }), (e: Error) => e instanceof ParasutError && !e.message.includes('TOK123'))
  }
})

test('Paraşüt hata açıklaması mesaja eklenir, token ise maskelenir ve kısaltılır', async () => {
  const f = makeFetch(() => ({ status: 403, json: { errors: [{ title: 'Forbidden', detail: 'Bu şirkete erişim yetkiniz yok TOK123 ' + 'x'.repeat(400) }] } }), [])
  await assert.rejects(createDraftSalesInvoice(plan, { fetch: f, env: ENV, getToken }), (e: Error) =>
    e instanceof ParasutError && e.message.includes('403') && e.message.includes('Bu şirkete erişim yetkiniz yok') && !e.message.includes('TOK123') && e.message.length < 300)
})

test('şirket numarası eksikse ParasutError', async () => {
  await assert.rejects(createDraftSalesInvoice(plan, { fetch: makeFetch(() => ({ status: 200, json: {} }), []), env: {}, getToken }), /Paraşüt ayarı eksik/)
})

// ---- Fatura okuma (kesildi mi, PDF) — yalnız GET ----
import { getInvoiceDocument, fetchInvoicePdf } from './parasutClient'

const invoiceBody = (doc: unknown, included: unknown[] = [], attrs: Record<string, unknown> = { invoice_series: 'PN', invoice_id: 12 }) => ({
  data: { id: 'INV1', type: 'sales_invoices', attributes: attrs, relationships: { active_e_document: { data: doc } } },
  included,
})

test('belge yoksa fatura henüz kesilmemiştir (taslak)', async () => {
  const calls: Call[] = []
  const f = makeFetch(() => ({ status: 200, json: invoiceBody(null) }), calls)
  const r = await getInvoiceDocument('INV1', { fetch: f, env: ENV, getToken })
  assert.deepEqual(r, { issued: false, invoiceNo: null, docType: null, docId: null })
  assert.ok(calls.every((c) => c.method === 'GET'))
  assert.ok(calls[0].url.includes('/sales_invoices/INV1'))
})

test('e-arşiv belgesi varsa kesilmiştir, numara belgeden okunur', async () => {
  const f = makeFetch(() => ({ status: 200, json: invoiceBody({ id: 'E1', type: 'e_archives' }, [{ id: 'E1', type: 'e_archives', attributes: { invoice_number: 'PNA2026000000012' } }]) }), [])
  const r = await getInvoiceDocument('INV1', { fetch: f, env: ENV, getToken })
  assert.deepEqual(r, { issued: true, invoiceNo: 'PNA2026000000012', docType: 'e_archives', docId: 'E1' })
})

test('belge numarası yoksa seri+sıra no, o da yoksa null', async () => {
  const doc = { id: 'E1', type: 'e_archives' }
  const f1 = makeFetch(() => ({ status: 200, json: invoiceBody(doc, [], { invoice_series: 'PN', invoice_id: 12 }) }), [])
  assert.equal((await getInvoiceDocument('INV1', { fetch: f1, env: ENV, getToken })).invoiceNo, 'PN12')
  const f2 = makeFetch(() => ({ status: 200, json: invoiceBody(doc, [], {}) }), [])
  const r2 = await getInvoiceDocument('INV1', { fetch: f2, env: ENV, getToken })
  assert.equal(r2.issued, true)
  assert.equal(r2.invoiceNo, null)
})

test('PDF: belge yoksa null; varsa PDF adresinden baytlar (Paraşüt token'+"'"+'ı PDF adresine gönderilmez)', async () => {
  const none = makeFetch(() => ({ status: 200, json: invoiceBody(null) }), [])
  assert.equal(await fetchInvoicePdf('INV1', { fetch: none, env: ENV, getToken }), null)

  const seen: { url: string; auth?: string; method: string }[] = []
  const f = (async (url: string, init?: RequestInit) => {
    const u = String(url)
    seen.push({ url: u, auth: (init?.headers as Record<string, string> | undefined)?.Authorization, method: init?.method ?? 'GET' })
    if (u.includes('/sales_invoices/')) return { ok: true, status: 200, json: async () => invoiceBody({ id: 'E1', type: 'e_archives' }) } as Response
    if (u.endsWith('/e_archives/E1/pdf')) return { ok: true, status: 200, json: async () => ({ data: { attributes: { url: 'https://files.example/x.pdf' } } }) } as Response
    return { ok: true, status: 200, arrayBuffer: async () => new Uint8Array([37, 80, 68, 70]).buffer } as Response
  }) as unknown as typeof fetch
  const bytes = await fetchInvoicePdf('INV1', { fetch: f, env: ENV, getToken })
  assert.deepEqual(Array.from(bytes!), [37, 80, 68, 70])
  const pdfCall = seen.find((s) => s.url === 'https://files.example/x.pdf')!
  assert.equal(pdfCall.auth, undefined)
  assert.ok(seen.every((s) => s.method === 'GET'))
})


test('satırda ürün kodu varsa ürün kodla aranır/oluşturulur (ad + kod + satırın KDV oranı), kodsuz satır genel kayda gider', async () => {
  const calls: Call[] = []
  const f = makeFetch((c) => {
    if (c.method === 'GET' && c.url.includes('/contacts')) return { status: 200, json: { data: [{ id: '77' }] } }
    if (c.method === 'GET' && c.url.includes('/products')) return { status: 200, json: { data: [] } }
    if (c.method === 'POST' && c.url.endsWith('/products')) return { status: 201, json: { data: { id: 'P-' + (c.body.data.attributes.code || c.body.data.attributes.name) } } }
    return { status: 201, json: { data: { id: '9100' } } }
  }, calls)
  const p2: InvoicePlan = { ...plan, lines: [
    { description: 'PN M 1', quantity: 1, unitPriceNet: 100, vatRate: 20, kind: 'product', productCode: '868001' },
    { description: 'Kutu', quantity: 1, unitPriceNet: 50, vatRate: 10, kind: 'product', productCode: 'KUTU-1' },
    { description: 'Genel', quantity: 1, unitPriceNet: 10, vatRate: 20, kind: 'product' },
  ] }
  await createDraftSalesInvoice(p2, { fetch: f, env: ENV, getToken })
  const searches = calls.filter((c) => c.method === 'GET' && c.url.includes('/products')).map((c) => decodeURIComponent(c.url))
  assert.ok(searches.some((u) => u.includes('filter[code]=868001')))
  assert.ok(searches.some((u) => u.includes('filter[name]=PN')))
  const created = calls.filter((c) => c.method === 'POST' && c.url.endsWith('/products')).map((c) => c.body.data.attributes)
  assert.deepEqual(created.find((a) => a.code === '868001'), { name: 'PN M 1', code: '868001', vat_rate: 20 })
  assert.deepEqual(created.find((a) => a.code === 'KUTU-1'), { name: 'Kutu', code: 'KUTU-1', vat_rate: 10 })
  const details = calls.find((c) => c.url.endsWith('/sales_invoices'))!.body.data.relationships.details.data
  assert.equal(details[0].relationships.product.data.id, 'P-868001')
  assert.equal(details[1].relationships.product.data.id, 'P-KUTU-1')
  assert.equal(details[2].relationships.product.data.id, 'P-PN')
})

test('kişi: kurumsalda vergi dairesi ve company tipi, varsayılan person', async () => {
  const calls: Call[] = []
  const f = makeFetch((c) => {
    if (c.method === 'GET') return { status: 200, json: { data: [] } }
    return { status: 201, json: { data: { id: 'X1' } } }
  }, calls)
  const p3: InvoicePlan = { ...plan, contact: { ...plan.contact, email: '', name: 'Yılmaz Ltd.', taxNumber: '1234567890', taxOffice: 'Çankaya VD', contactType: 'company' } }
  await createDraftSalesInvoice(p3, { fetch: f, env: ENV, getToken })
  const attrs = calls.find((c) => c.method === 'POST' && c.url.endsWith('/contacts'))!.body.data.attributes
  assert.equal(attrs.contact_type, 'company')
  assert.equal(attrs.tax_office, 'Çankaya VD')
  assert.equal(attrs.tax_number, '1234567890')
})
