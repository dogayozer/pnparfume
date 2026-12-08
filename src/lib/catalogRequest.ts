// Fiyatlı katalog başvurusu, bayi aktivasyonu ve şifre sıfırlama akışları.
// Veritabanı, mail ve dosya erişimi dışarıdan verilir (bkz. catalogDeps.ts).
import crypto from 'crypto'
import bcrypt from 'bcryptjs'
import { signToken, verifyToken } from './sessionAuth'
// İçe aktarılan müşterilerin yer tutucu adresleri .invalid ile biter.
const isPlaceholderEmail = (email: string) => email.endsWith('.invalid')

export type Lang = 'tr' | 'en'
export const APPLICATION_TYPES = { satis_noktasi: 'Satış Noktası', bayi: 'Bayi', distributor: 'Distribütör' } as const
export type ApplicationType = keyof typeof APPLICATION_TYPES
export const MIN_PASSWORD = 6
const MAILS_PER_DAY = 3
const ACTIVATION_TTL_MS = 7 * 24 * 60 * 60 * 1000
const RESET_TTL_MS = 60 * 60 * 1000

export interface ApplicationData {
  name: string; phone: string; email: string; address: string; country: string
  sector: string; type: ApplicationType; about: string
}
export type ApplicationRow = ApplicationData & { id: string; activatedAt: Date | null }
export interface CustomerRow {
  id: string; email: string; password: string | null; name: string | null; phone: string | null
  address: string | null; is_dealer: boolean
}
export interface Mail {
  to: string[]; subject: string; text: string; html: string; replyTo?: string
  attachment?: { filename: string; content: Buffer }
}
export interface Deps {
  siteUrl: string
  adminEmails: string[]
  db: {
    countRecent(email: string, since: Date): Promise<number>
    createApplication(data: ApplicationData): Promise<ApplicationRow>
    getApplication(id: string): Promise<ApplicationRow | null>
    markActivated(id: string, customerId: string): Promise<void>
    findCustomerByEmail(email: string): Promise<CustomerRow | null>
    findCustomerById(id: string): Promise<CustomerRow | null>
    phoneInUse(phone: string, exceptEmail: string): Promise<boolean>
    createCustomer(data: Omit<CustomerRow, 'id'>): Promise<CustomerRow>
    updateCustomer(id: string, data: Partial<CustomerRow>): Promise<CustomerRow>
  }
  mail(message: Mail): Promise<void>
  catalog(lang: Lang): Promise<Buffer>
  notify(event: string, data: Record<string, unknown>): Promise<void>
}

type Fail<C extends string> = { ok: false; code: C }

export const mailLang = (country: string): Lang => (country === 'TR' ? 'tr' : 'en')

const LIMITS = { name: 100, phone: 30, email: 150, address: 400, sector: 100, about: 1000 } as const

export function parseApplication(body: unknown): { ok: true; data: ApplicationData & { website: string } } | { ok: false; code: 'invalid'; field: string } {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>
  const text = (k: string) => (typeof b[k] === 'string' ? (b[k] as string).trim() : '')
  const bad = (field: string) => ({ ok: false as const, code: 'invalid' as const, field })
  for (const [k, max] of Object.entries(LIMITS)) {
    if (!text(k) || text(k).length > max) return bad(k)
  }
  const email = text('email').toLowerCase()
  if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]{2,}$/.test(email)) return bad('email')
  if (text('phone').replace(/\D/g, '').length < 7) return bad('phone')
  if (!/^[A-Z]{2}$/.test(text('country'))) return bad('country')
  if (!Object.prototype.hasOwnProperty.call(APPLICATION_TYPES, text('type'))) return bad('type')
  if (b.consent !== true) return bad('consent')
  return {
    ok: true,
    data: {
      name: text('name').replace(/\s+/g, ' '), phone: text('phone'), email, address: text('address'),
      country: text('country'), sector: text('sector'), type: text('type') as ApplicationType,
      about: text('about'), website: text('website'),
    },
  }
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

// Tek düğmeli sade mail gövdesi; metin ve HTML aynı içerikten üretilir.
function body(lines: string[], link: string, button: string, after: string[]): { text: string; html: string } {
  const p = (l: string) => `<p>${esc(l)}</p>`
  return {
    text: [...lines, '', `${button}: ${link}`, '', ...after, '', 'PN Parfüm', 'pnparfume.com'].join('\n'),
    html: `<div style="font-family:Arial,sans-serif;max-width:560px;color:#222">${lines.map(p).join('')}<p style="margin:24px 0"><a href="${esc(link)}" style="background:#3d3a1c;color:#fff;padding:12px 22px;border-radius:6px;text-decoration:none">${esc(button)}</a></p>${after.map(p).join('')}<p>PN Parfüm<br>pnparfume.com</p></div>`,
  }
}

export async function submitApplication(deps: Deps, input: ApplicationData & { website?: string }): Promise<{ ok: true } | Fail<'limit' | 'send_failed'>> {
  const { website, ...data } = input
  if (website) return { ok: true } // bot: sessizce yut

  if ((await deps.db.countRecent(data.email, new Date(Date.now() - 24 * 60 * 60 * 1000))) >= MAILS_PER_DAY) {
    return { ok: false, code: 'limit' }
  }
  const app = await deps.db.createApplication(data)
  const lang = mailLang(data.country)
  const link = `${deps.siteUrl}/hesap/aktivasyon?token=${encodeURIComponent(signToken({ type: 'dealer_activate', id: app.id }, ACTIVATION_TTL_MS))}&lang=${lang}`

  let sent = true
  try {
    const content = lang === 'tr'
      ? body([`Merhaba ${data.name},`, 'Başvurunuz için teşekkürler. Fiyatlı kataloğumuz ektedir.', 'Üyeliğinizi ve bayi fiyatlarını açmak için aşağıdaki bağlantıdan şifrenizi belirleyin.'], link, 'Üyeliğimi aktifleştir', ['Bağlantı 7 gün geçerlidir ve bir kez kullanılır.', 'Bu başvuruyu siz yapmadıysanız bu maili dikkate almayın.'])
      : body([`Hello ${data.name},`, 'Thank you for your application. Our catalogue with prices is attached.', 'To activate your membership and dealer prices, set your password using the link below.'], link, 'Activate my membership', ['The link is valid for 7 days and can be used once.', 'If you did not apply, please ignore this email.'])
    await deps.mail({
      to: [data.email],
      subject: lang === 'tr' ? 'PN Parfüm fiyatlı katalog ve üyelik aktivasyonu' : 'PN Parfüm price catalogue and account activation',
      ...content,
      attachment: { filename: lang === 'tr' ? 'PN-Parfum-Fiyatli-Katalog.pdf' : 'PN-Parfume-Price-Catalogue.pdf', content: await deps.catalog(lang) },
    })
  } catch (err) {
    console.error('Katalog maili gönderilemedi:', err)
    sent = false
  }

  // Yönetici bildirimi başvuruyu asla düşürmez.
  try {
    const rows: [string, string][] = [
      ['Ad Soyad', data.name], ['E-posta', data.email], ['Telefon', data.phone], ['Adres', data.address],
      ['Ülke', data.country], ['Sektör', data.sector], ['Başvuru türü', APPLICATION_TYPES[data.type]], ['Firma', data.about],
    ]
    if (await deps.db.phoneInUse(data.phone, data.email)) rows.push(['Not', 'Bu telefon başka bir müşteri kaydında da var.'])
    if (!sent) rows.push(['Uyarı', 'Katalog maili başvurana gönderilemedi.'])
    await deps.mail({
      to: deps.adminEmails,
      replyTo: data.email,
      subject: `${sent ? 'Fiyatlı katalog başvurusu' : 'Katalog maili GÖNDERİLEMEDİ'}: ${APPLICATION_TYPES[data.type]} (${data.country})`,
      text: rows.map(([k, v]) => `${k}: ${v}`).join('\n'),
      html: rows.map(([k, v]) => `<p><b>${esc(k)}:</b> ${esc(v)}</p>`).join(''),
    })
    await deps.notify('catalog_request', { ...data, mailSent: sent })
  } catch (err) {
    console.error('Katalog başvurusu bildirimi gönderilemedi:', err)
  }

  return sent ? { ok: true } : { ok: false, code: 'send_failed' }
}

async function openApplication(deps: Deps, token: string): Promise<ApplicationRow | null> {
  const payload = verifyToken<{ type: string; id: string }>(token)
  if (!payload || payload.type !== 'dealer_activate') return null
  const app = await deps.db.getApplication(payload.id)
  return app && !app.activatedAt ? app : null
}

// Yalnız okur: mail tarayıcıları bağlantıyı açsa da üyelik aktifleşmez.
export async function activationInfo(deps: Deps, token: string): Promise<{ ok: true; name: string; email: string; needsPassword: boolean } | Fail<'invalid'>> {
  const app = await openApplication(deps, token)
  if (!app) return { ok: false, code: 'invalid' }
  const customer = await deps.db.findCustomerByEmail(app.email)
  return { ok: true, name: app.name, email: app.email, needsPassword: !customer?.password }
}

// loginCustomerId yalnız şifre bu adımda belirlendiyse döner (otomatik giriş).
export async function activate(deps: Deps, token: string, password?: string): Promise<{ ok: true; loginCustomerId?: string } | Fail<'invalid' | 'weak'>> {
  const app = await openApplication(deps, token)
  if (!app) return { ok: false, code: 'invalid' }
  const existing = await deps.db.findCustomerByEmail(app.email)
  const needsPassword = !existing?.password
  if (needsPassword && (typeof password !== 'string' || password.length < MIN_PASSWORD)) return { ok: false, code: 'weak' }
  const hash = needsPassword ? await bcrypt.hash(password!, 10) : null

  const customer = existing
    ? await deps.db.updateCustomer(existing.id, {
        is_dealer: true,
        ...(hash ? { password: hash } : {}),
        name: existing.name || app.name,
        phone: existing.phone || app.phone,
        address: existing.address || app.address,
      })
    : await deps.db.createCustomer({
        is_dealer: true, email: app.email, password: hash, name: app.name, phone: app.phone, address: app.address,
      })
  await deps.db.markActivated(app.id, customer.id)
  return needsPassword ? { ok: true, loginCustomerId: customer.id } : { ok: true }
}

// Şifre değişince parmak izi değişir; böylece sıfırlama bağlantısı tek kullanımlık olur.
const fingerprint = (hash: string | null) => crypto.createHash('sha256').update(hash || '').digest('hex').slice(0, 16)

export async function requestReset(deps: Deps, email: string, lang: Lang): Promise<void> {
  const address = email.trim().toLowerCase()
  if (!address || isPlaceholderEmail(address)) return
  const customer = await deps.db.findCustomerByEmail(address)
  if (!customer) return
  const token = signToken({ type: 'pwreset', id: customer.id, pv: fingerprint(customer.password) }, RESET_TTL_MS)
  const link = `${deps.siteUrl}/hesap/sifre?token=${encodeURIComponent(token)}&lang=${lang}`
  const content = lang === 'tr'
    ? body(['Merhaba,', 'Şifrenizi yenilemek için aşağıdaki bağlantıyı kullanın.'], link, 'Yeni şifre belirle', ['Bağlantı 1 saat geçerlidir.', 'Bu isteği siz yapmadıysanız bir şey yapmanız gerekmez.'])
    : body(['Hello,', 'Use the link below to set a new password.'], link, 'Set a new password', ['The link is valid for 1 hour.', 'If you did not ask for this, you do not need to do anything.'])
  await deps.mail({ to: [customer.email], subject: lang === 'tr' ? 'PN Parfüm şifre yenileme' : 'PN Parfüm password reset', ...content })
}

export async function resetPassword(deps: Deps, token: string, password: string): Promise<{ ok: true } | Fail<'invalid' | 'weak'>> {
  const payload = verifyToken<{ type: string; id: string; pv: string }>(token)
  if (!payload || payload.type !== 'pwreset') return { ok: false, code: 'invalid' }
  const customer = await deps.db.findCustomerById(payload.id)
  if (!customer || fingerprint(customer.password) !== payload.pv) return { ok: false, code: 'invalid' }
  if (typeof password !== 'string' || password.length < MIN_PASSWORD) return { ok: false, code: 'weak' }
  await deps.db.updateCustomer(customer.id, { password: await bcrypt.hash(password, 10) })
  return { ok: true }
}
