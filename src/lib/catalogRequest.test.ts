import test from 'node:test'
import assert from 'node:assert/strict'
import bcrypt from 'bcryptjs'
import { signToken } from './sessionAuth'
import {
  parseApplication, mailLang, submitApplication, activationInfo, activate, requestReset, resetPassword,
  type Deps, type CustomerRow, type ApplicationRow, type Mail,
} from './catalogRequest'

const form = {
  name: 'Ayşe Yılmaz', phone: '0532 111 22 33', email: ' Ayse@Example.com ', address: 'Kadıköy, İstanbul',
  country: 'TR', sector: 'Kozmetik', type: 'bayi', about: 'İki mağazamız var.', consent: true, website: '',
}

function fake(opts: { failCustomerMail?: boolean } = {}) {
  const apps: ApplicationRow[] = []
  const customers: CustomerRow[] = []
  const mails: Mail[] = []
  const deps: Deps = {
    siteUrl: 'https://pnparfume.com',
    adminEmails: ['admin@example.com'],
    db: {
      countRecent: async (email) => apps.filter((a) => a.email === email).length,
      createApplication: async (d) => {
        const row = { ...d, id: `a${apps.length + 1}`, activatedAt: null }
        apps.push(row)
        return row
      },
      getApplication: async (id) => apps.find((a) => a.id === id) ?? null,
      markActivated: async (id) => { apps.find((a) => a.id === id)!.activatedAt = new Date() },
      findCustomerByEmail: async (email) => customers.find((c) => c.email.toLowerCase() === email.toLowerCase()) ?? null,
      findCustomerById: async (id) => customers.find((c) => c.id === id) ?? null,
      phoneInUse: async () => false,
      createCustomer: async (d) => {
        const row = { id: `c${customers.length + 1}`, ...d } as CustomerRow
        customers.push(row)
        return row
      },
      updateCustomer: async (id, d) => Object.assign(customers.find((c) => c.id === id)!, d),
    },
    mail: async (m) => {
      if (opts.failCustomerMail && m.to.includes('ayse@example.com')) throw new Error('smtp')
      mails.push(m)
    },
    catalog: async (lang) => Buffer.from(`pdf-${lang}`),
    notify: async () => {},
  }
  return { deps, apps, customers, mails }
}

const data = () => {
  const p = parseApplication(form)
  assert.ok(p.ok)
  return p.data
}
const tokenFrom = (m: Mail) => decodeURIComponent(m.text.match(/token=([^&\s]+)/)![1])

test('form: e-posta küçük harfe çevrilir, boş alan ve onaysızlık reddedilir', () => {
  assert.equal(data().email, 'ayse@example.com')
  for (const bad of [{ name: ' ' }, { email: 'x' }, { type: 'toptanci' }, { country: 'Turkiye' }, { consent: false }, { about: '' }, { phone: '12' }]) {
    assert.equal(parseApplication({ ...form, ...bad }).ok, false, JSON.stringify(bad))
  }
  assert.equal(parseApplication(null).ok, false)
})

test('ülke TR ise Türkçe, değilse İngilizce', () => {
  assert.equal(mailLang('TR'), 'tr')
  assert.equal(mailLang('DE'), 'en')
})

test('başvuru: katalog ekli mail + aktivasyon linki gider, hesap açılmaz, yönetici haberdar olur', async () => {
  const f = fake()
  assert.deepEqual(await submitApplication(f.deps, data()), { ok: true })
  assert.equal(f.customers.length, 0)
  const [toApplicant, toAdmin] = f.mails
  assert.deepEqual(toApplicant.to, ['ayse@example.com'])
  assert.equal(toApplicant.attachment!.content.toString(), 'pdf-tr')
  assert.match(toApplicant.text, /https:\/\/pnparfume\.com\/hesap\/aktivasyon\?token=/)
  assert.deepEqual(toAdmin.to, ['admin@example.com'])
})

test('yurt dışı başvurusu İngilizce katalog alır', async () => {
  const f = fake()
  await submitApplication(f.deps, { ...data(), country: 'DE' })
  assert.equal(f.mails[0].attachment!.content.toString(), 'pdf-en')
  assert.match(f.mails[0].text, /lang=en/)
})

test('tuzak alan doluysa hiçbir şey yapılmaz', async () => {
  const f = fake()
  assert.deepEqual(await submitApplication(f.deps, { ...data(), website: 'http://spam' }), { ok: true })
  assert.equal(f.apps.length + f.mails.length, 0)
})

test('aynı adrese 24 saatte en çok 3 mail', async () => {
  const f = fake()
  for (let i = 0; i < 3; i++) assert.equal((await submitApplication(f.deps, data())).ok, true)
  assert.deepEqual(await submitApplication(f.deps, data()), { ok: false, code: 'limit' })
})

test('mail gidemezse hata döner, yönetici yine haberdar olur', async () => {
  const f = fake({ failCustomerMail: true })
  assert.deepEqual(await submitApplication(f.deps, data()), { ok: false, code: 'send_failed' })
  assert.equal(f.mails.length, 1)
  assert.match(f.mails[0].subject, /GÖNDERİLEMEDİ/)
})

test('yönetici mailinde form metni kaçışlanır', async () => {
  const f = fake()
  await submitApplication(f.deps, { ...data(), about: '<img src=x onerror=1>' })
  assert.doesNotMatch(f.mails[1].html, /<img/)
})

test('linke bakmak aktifleştirmez; şifreyle aktivasyon bayi hesabı açar; link tek kullanımlık', async () => {
  const f = fake()
  await submitApplication(f.deps, data())
  const token = tokenFrom(f.mails[0])
  assert.deepEqual(await activationInfo(f.deps, token), { ok: true, name: 'Ayşe Yılmaz', email: 'ayse@example.com', needsPassword: true })
  assert.equal(f.customers.length, 0)
  assert.deepEqual(await activate(f.deps, token, '123'), { ok: false, code: 'weak' })
  assert.deepEqual(await activate(f.deps, token, 'gizli123'), { ok: true, loginCustomerId: 'c1' })
  const c = f.customers[0]
  assert.equal(c.is_dealer, true)
  assert.equal(await bcrypt.compare('gizli123', c.password!), true)
  assert.deepEqual(await activate(f.deps, token, 'baska123'), { ok: false, code: 'invalid' })
})

test('zaten üye (farklı harf büyüklüğü): yeni hesap açılmaz, şifre değişmez, otomatik giriş yok', async () => {
  const f = fake()
  f.customers.push({ id: 'c9', email: 'AYSE@example.com', password: 'eski-hash', name: 'Ayşe', phone: null, address: null, is_dealer: false })
  await submitApplication(f.deps, data())
  const token = tokenFrom(f.mails[0])
  assert.equal((await activationInfo(f.deps, token) as { needsPassword: boolean }).needsPassword, false)
  assert.deepEqual(await activate(f.deps, token), { ok: true })
  assert.equal(f.customers.length, 1)
  assert.equal(f.customers[0].password, 'eski-hash')
  assert.equal(f.customers[0].is_dealer, true)
})

test('süresi geçmiş ya da başka türden token reddedilir', async () => {
  const f = fake()
  await submitApplication(f.deps, data())
  for (const t of [signToken({ type: 'dealer_activate', id: 'a1' }, -1000), signToken({ type: 'customer', id: 'a1' }, 60000), 'bozuk']) {
    assert.deepEqual(await activate(f.deps, t, 'gizli123'), { ok: false, code: 'invalid' })
  }
})

test('şifre sıfırlama: kayıtsız adrese mail yok; link tek kullanımlık', async () => {
  const f = fake()
  await requestReset(f.deps, 'yok@example.com', 'tr')
  assert.equal(f.mails.length, 0)
  f.customers.push({ id: 'c1', email: 'ayse@example.com', password: 'eski-hash', name: 'Ayşe', phone: null, address: null, is_dealer: false })
  await requestReset(f.deps, ' AYSE@example.com ', 'tr')
  const token = tokenFrom(f.mails[0])
  assert.deepEqual(await resetPassword(f.deps, token, '12'), { ok: false, code: 'weak' })
  assert.deepEqual(await resetPassword(f.deps, token, 'yeni123'), { ok: true })
  assert.equal(await bcrypt.compare('yeni123', f.customers[0].password!), true)
  assert.deepEqual(await resetPassword(f.deps, token, 'tekrar123'), { ok: false, code: 'invalid' })
})

test('yer tutucu e-postaya sıfırlama maili gönderilmez', async () => {
  const f = fake()
  f.customers.push({ id: 'c1', email: '905321112233@tel.invalid', password: null, name: null, phone: null, address: null, is_dealer: false })
  await requestReset(f.deps, '905321112233@tel.invalid', 'tr')
  assert.equal(f.mails.length, 0)
})
