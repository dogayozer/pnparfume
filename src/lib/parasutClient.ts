import type { InvoicePlan } from '@/lib/parasutInvoice'

// Paraşüt v4 (JSON:API) istemcisi. YALNIZ taslak satış faturası açar; onay / e-arşiv / ödeme çağrısı yoktur.
// NOT: Alan adları Paraşüt v4 şemasına göre yazıldı, canlı hesapla doğrulanması bekliyor (plan Task 3).

const API_BASE = 'https://api.parasut.com/v4'

export class ParasutError extends Error {
  status?: number
  constructor(message: string, status?: number) {
    super(message)
    this.status = status
  }
}

export type ParasutDeps = {
  fetch: typeof fetch
  env: Record<string, string | undefined>
  getToken: () => Promise<string>
  now: () => Date
}

async function defaultGetToken(): Promise<string> {
  return (await import('@/lib/parasutAuth')).getAccessToken()
}

type Json = Record<string, any>

async function makeCaller(deps?: Partial<ParasutDeps>) {
  const f = deps?.fetch ?? fetch
  const env = deps?.env ?? process.env
  const getToken = deps?.getToken ?? defaultGetToken
  const company = env.PARASUT_COMPANY_ID
  if (!company) throw new ParasutError('Paraşüt ayarı eksik (PARASUT_COMPANY_ID)')
  const base = `${API_BASE}/${company}`

  const token = await getToken()
  async function call(method: 'GET' | 'POST', path: string, body?: Json): Promise<Json> {
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 15_000)
    try {
      const res = await f(`${base}${path}`, {
        method,
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Accept: 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
        signal: ctrl.signal,
      })
      if (!res.ok) {
        // Paraşüt'ün kendi hata açıklaması teşhis için eklenir; token maskelenir, uzunluk sınırlanır.
        const body = (await res.json().catch(() => null)) as Json | null
        const first = body?.errors?.[0]
        const detail = [first?.title, first?.detail].filter((x) => typeof x === 'string' && x).join(': ').split(token).join('***').slice(0, 150)
        throw new ParasutError(`Paraşüt isteği başarısız (${method} ${path.split('?')[0]} → ${res.status})${detail ? ': ' + detail : ''}`, res.status)
      }
      return (await res.json()) as Json
    } catch (e) {
      if (e instanceof ParasutError) throw e
      throw new ParasutError('Paraşüt\'e ulaşılamadı')
    } finally {
      clearTimeout(timer)
    }
  }
  return { call, f }
}

export async function createDraftSalesInvoice(plan: InvoicePlan, deps?: Partial<ParasutDeps>): Promise<{ invoiceId: string }> {
  const { call } = await makeCaller(deps)

  // 1) Kişi: e-postayla ara, yoksa oluştur.
  let contactId: string | null = null
  if (plan.contact.email) {
    const found = await call('GET', `/contacts?filter[email]=${encodeURIComponent(plan.contact.email)}`)
    contactId = found?.data?.[0]?.id ?? null
  }
  if (!contactId) {
    const created = await call('POST', '/contacts', {
      data: {
        type: 'contacts',
        attributes: {
          name: plan.contact.name,
          email: plan.contact.email || undefined,
          phone: plan.contact.phone || undefined,
          address: plan.contact.address || undefined,
          tax_number: plan.contact.taxNumber,
          tax_office: plan.contact.taxOffice || undefined,
          contact_type: plan.contact.contactType ?? 'person',
          account_type: 'customer',
        },
      },
    })
    contactId = created?.data?.id ?? null
    if (!contactId) throw new ParasutError('Paraşüt kişi oluşturamadı')
  }

  // 2) Paraşüt her satırda ürün/hizmet kaydı ister ("Ürün/hizmet doldurulmalı"): iki genel kayıt kullanılır,
  //    satırın asıl adı detay açıklamasında kalır. Önce ada göre aranır, yoksa bir kez oluşturulur.
  const productIds = new Map<string, string>()
  // Ürün kodu varsa satılan ürün kodla bulunur/oluşturulur ("ne satıldıysa o"); kodsuz satırlar genel kayda ("PN", "Kargo") gider.
  async function productId(opts: { name: string; code?: string; vat: number }): Promise<string> {
    const key = opts.code ? `code:${opts.code}` : `name:${opts.name}`
    const known = productIds.get(key)
    if (known) return known
    const filter = opts.code ? `filter[code]=${encodeURIComponent(opts.code)}` : `filter[name]=${encodeURIComponent(opts.name)}`
    const found = await call('GET', `/products?${filter}`)
    let id: string | null = found?.data?.[0]?.id ?? null
    if (!id) {
      const attributes = opts.code ? { name: opts.name, code: opts.code, vat_rate: opts.vat } : { name: opts.name, vat_rate: 20 }
      const created = await call('POST', '/products', { data: { type: 'products', attributes } })
      id = created?.data?.id ?? null
    }
    if (!id) throw new ParasutError('Paraşüt ürün/hizmet kaydı oluşturamadı')
    productIds.set(key, String(id))
    return String(id)
  }
  const details = []
  for (const l of plan.lines) {
    const pid = l.kind === 'shipping'
      ? await productId({ name: 'Kargo', vat: l.vatRate })
      : l.productCode
        ? await productId({ name: l.description, code: l.productCode, vat: l.vatRate })
        : await productId({ name: 'PN', vat: l.vatRate })
    details.push({
      type: 'sales_invoice_details',
      attributes: { quantity: l.quantity, unit_price: l.unitPriceNet, vat_rate: l.vatRate, description: l.description },
      relationships: { product: { data: { id: pid, type: 'products' } } },
    })
  }

  // 3) Taslak satış faturası (resmîleştirme YOK).
  // Fatura günü İstanbul'a göre (UTC alınırsa gece 00:00–03:00 siparişleri bir önceki güne düşer).
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format((deps?.now ?? (() => new Date()))())
  const attributes: Json = { item_type: 'invoice', description: plan.description, issue_date: today, due_date: today, currency: 'TRL' }
  if (plan.invoiceDiscountNet > 0) {
    attributes.invoice_discount_type = 'amount'
    attributes.invoice_discount = plan.invoiceDiscountNet
  }
  const invoice = await call('POST', '/sales_invoices', {
    data: {
      type: 'sales_invoices',
      attributes,
      relationships: {
        details: { data: details },
        contact: { data: { id: contactId, type: 'contacts' } },
      },
    },
  })
  const invoiceId = invoice?.data?.id
  if (!invoiceId) throw new ParasutError('Paraşüt fatura oluşturamadı')
  return { invoiceId: String(invoiceId) }
}

// ---- Fatura okuma (YALNIZ GET): resmî belge (e-arşiv/e-fatura) kesildi mi, numarası, PDF'i ----
export type InvoiceDocument = { issued: boolean; invoiceNo: string | null; docType: 'e_archives' | 'e_invoices' | null; docId: string | null }

export async function getInvoiceDocument(invoiceId: string, deps?: Partial<ParasutDeps>): Promise<InvoiceDocument> {
  const { call } = await makeCaller(deps)
  const res = await call('GET', `/sales_invoices/${encodeURIComponent(invoiceId)}?include=active_e_document`)
  const doc = res?.data?.relationships?.active_e_document?.data
  if (!doc?.id || (doc.type !== 'e_archives' && doc.type !== 'e_invoices')) return { issued: false, invoiceNo: null, docType: null, docId: null }
  const included = (Array.isArray(res?.included) ? res.included : []).find((i: Json) => i?.id === doc.id && i?.type === doc.type)
  const attrs = res?.data?.attributes ?? {}
  const fromDoc = included?.attributes?.invoice_number
  const fromSeries = [attrs.invoice_series, attrs.invoice_id].filter((x) => x !== undefined && x !== null && x !== '').join('')
  const invoiceNo = (typeof fromDoc === 'string' && fromDoc) || fromSeries || null
  return { issued: true, invoiceNo, docType: doc.type, docId: String(doc.id) }
}

export async function fetchInvoicePdf(invoiceId: string, deps?: Partial<ParasutDeps>): Promise<Uint8Array | null> {
  const doc = await getInvoiceDocument(invoiceId, deps)
  if (!doc.issued || !doc.docType || !doc.docId) return null
  const { call, f } = await makeCaller(deps)
  const meta = await call('GET', `/${doc.docType}/${encodeURIComponent(doc.docId)}/pdf`)
  const url = meta?.data?.attributes?.url
  if (typeof url !== 'string' || !url.startsWith('https://')) throw new ParasutError('Paraşüt PDF adresi alınamadı')
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 20_000)
  try {
    // PDF adresi imzalı bir dosya bağlantısıdır; Paraşüt token'ı oraya gönderilmez.
    const res = await f(url, { signal: ctrl.signal })
    if (!res.ok) throw new ParasutError(`Paraşüt PDF indirilemedi (${res.status})`, res.status)
    return new Uint8Array(await res.arrayBuffer())
  } catch (e) {
    if (e instanceof ParasutError) throw e
    throw new ParasutError("Paraşüt PDF'ine ulaşılamadı")
  } finally {
    clearTimeout(timer)
  }
}
