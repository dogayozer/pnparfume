// Kapıda ödeme siparişi (mk sitesi): müşteri alanlarının temizlenmesi ve doğrulanması.
export interface CodCustomer {
  name: string
  email: string
  phone: string
  address: string
  city: string
  postalCode: string
}

const clean = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max)

export function parseCodCustomer(raw: unknown): { ok: true; customer: CodCustomer } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ok: false, error: 'Invalid customer data.' }
  const c = raw as Record<string, unknown>
  const customer: CodCustomer = {
    name: clean(c.name, 150),
    email: clean(c.email, 150),
    phone: clean(c.phone, 40),
    address: clean(c.address, 600),
    city: clean(c.city, 80),
    postalCode: clean(c.postalCode, 20),
  }
  if (!customer.name || !customer.phone || !customer.address || !customer.city) {
    return { ok: false, error: 'Please fill in all required fields.' }
  }
  if (customer.phone.replace(/\D/g, '').length < 7) return { ok: false, error: 'Please enter a valid phone number.' }
  if (customer.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email)) {
    return { ok: false, error: 'Please enter a valid email address.' }
  }
  return { ok: true, customer }
}

export const COD_MAX_QTY = 50
const NON_PLAIN_SKU = /-(EDP|EXTRAIT)-[a-z0-9]+$|^MIX-|^DISCOVERY-/

// mk sitesinde yalnız düz ürün SKU'ları satılır (TL sabitli Extrait/şişe/Mix/keşif kutusu kalemleri yok).
export function sanitizeCodCart(raw: unknown): { sku: string; quantity: number; [k: string]: unknown }[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null
  const out: { sku: string; quantity: number }[] = []
  for (const it of raw) {
    const sku = String(it?.sku ?? '')
    if (!sku || NON_PLAIN_SKU.test(sku)) return null
    const q = Math.max(1, Math.min(COD_MAX_QTY, Math.floor(Number(it?.quantity) || 1)))
    out.push({ ...it, sku, quantity: q })
  }
  return out
}
