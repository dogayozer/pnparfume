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
