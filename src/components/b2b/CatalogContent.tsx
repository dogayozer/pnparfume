'use client'

import { useMemo, useState, useSyncExternalStore } from 'react'
import { AlertCircle, CheckCircle2, Download, Loader2 } from 'lucide-react'

type Locale = 'tr' | 'en'

const input =
  'w-full bg-background border border-foreground/10 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-accent-gold transition-colors'
const label = 'block text-xs font-medium uppercase tracking-widest text-foreground/50 mb-2'

// ISO 3166-1 alpha-2; ülke adları tarayıcının kendi dil verisinden gelir.
const CODES = 'AD AE AF AG AL AM AO AR AT AU AZ BA BB BD BE BF BG BH BI BJ BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CL CM CN CO CR CU CV CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FM FR GA GB GD GE GH GM GN GQ GR GT GW GY HK HN HR HT HU ID IE IL IN IQ IR IS IT JM JO JP KE KG KH KI KM KN KP KR KW KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN MR MT MU MV MW MX MY MZ NA NE NG NI NL NO NP NR NZ OM PA PE PG PH PK PL PS PT PW PY QA RO RS RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SY SZ TD TG TH TJ TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VN VU WS XK YE ZA ZM ZW'.split(' ')

const T = {
  tr: {
    title: 'Bayi Kataloğu',
    intro: 'Koleksiyonlarımızı ve sipariş koşullarını içeren kataloğu indirin. Fiyatlı kataloğu ise aşağıdaki formu doldurduğunuzda e-posta ile gönderiyoruz.',
    download: 'Kataloğu indir (PDF, 4 MB)', file: '/kataloglar/pn-parfum-katalog-tr.pdf',
    formTitle: 'Fiyatlı kataloğu e-posta ile alın',
    formNote: 'Maildeki bağlantıdan şifrenizi belirlediğinizde üyeliğiniz ve bayi fiyatlarınız açılır. Tüm alanlar zorunludur.',
    name: 'Ad Soyad', phone: 'Telefon', email: 'E-posta', country: 'Ülke', address: 'Adres', sector: 'Sektör',
    type: 'Başvuru türü', types: { satis_noktasi: 'Satış Noktası', bayi: 'Bayi', distributor: 'Distribütör' },
    about: 'Firmanızdan kısaca bahsedin', select: 'Seçiniz',
    consent: 'Bilgilerimin başvurumun değerlendirilmesi ve benimle iletişim kurulması amacıyla işlenmesini kabul ediyorum.',
    privacy: 'Gizlilik ve güvenlik metni', submit: 'Kayıt Ol',
    ok: 'Başvurunuz alındı. Fiyatlı katalog ve aktivasyon bağlantısı e-posta adresinize gönderildi. Gelmediyse gereksiz (spam) klasörüne bakın.',
    errors: {
      invalid: 'Lütfen alanları kontrol edin.',
      limit: 'Çok fazla deneme yapıldı. Lütfen daha sonra tekrar deneyin.',
      send_failed: 'Başvurunuz alındı ancak e-posta gönderilemedi. Biraz sonra tekrar deneyin ya da info@pnparfume.com adresine yazın.',
      server: 'Bir hata oluştu. Lütfen tekrar deneyin.',
    },
  },
  en: {
    title: 'Catalogue',
    intro: 'Download the catalogue with our collections and order terms. To receive the catalogue with prices by email, fill in the form below.',
    download: 'Download catalogue (PDF, 4 MB)', file: '/kataloglar/pn-parfume-catalogue-en.pdf',
    formTitle: 'Get the price catalogue by email',
    formNote: 'Set your password using the link in the email to activate your membership and dealer prices. All fields are required.',
    name: 'Full name', phone: 'Phone', email: 'Email', country: 'Country', address: 'Address', sector: 'Sector',
    type: 'I want to apply as', types: { satis_noktasi: 'Point of sale', bayi: 'Dealer', distributor: 'Distributor' },
    about: 'Tell us briefly about your company', select: 'Select',
    consent: 'I agree that my details are processed to evaluate my application and to contact me.',
    privacy: 'Privacy notice (Turkish)', submit: 'Register',
    ok: 'We received your application. The price catalogue and the activation link have been sent to your email. Check your spam folder if you cannot see it.',
    errors: {
      invalid: 'Please check the fields.',
      limit: 'Too many attempts. Please try again later.',
      send_failed: 'We received your application but could not send the email. Try again shortly or write to info@pnparfume.com.',
      server: 'Something went wrong. Please try again.',
    },
  },
} as const

const EMPTY = { name: '', phone: '', email: '', country: '', address: '', sector: '', type: '', about: '', website: '', consent: false }

export default function CatalogContent({ locale }: { locale: Locale }) {
  const t = T[locale]
  const [f, setF] = useState({ ...EMPTY, country: locale === 'tr' ? 'TR' : '' })
  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null)

  // Sunucu ve tarayıcının ülke adları farklı olabilir; liste yalnızca tarayıcıda kurulur.
  const inBrowser = useSyncExternalStore(() => () => {}, () => true, () => false)
  const countries = useMemo(() => {
    if (!inBrowser) return []
    const names = new Intl.DisplayNames([locale], { type: 'region' })
    return CODES.map((code) => ({ code, name: names.of(code) || code })).sort((a, b) => a.name.localeCompare(b.name, locale))
  }, [locale, inBrowser])

  const set =
    (k: keyof typeof EMPTY) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setF({ ...f, [k]: e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value })

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setStatus(null)
    try {
      const res = await fetch('/api/catalog-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(f),
      })
      const data = await res.json()
      if (data.ok) {
        setStatus({ ok: true, message: t.ok })
        setF({ ...EMPTY, country: locale === 'tr' ? 'TR' : '' })
      } else {
        setStatus({ ok: false, message: t.errors[data.code as keyof typeof t.errors] || t.errors.server })
      }
    } catch {
      setStatus({ ok: false, message: t.errors.server })
    } finally {
      setLoading(false)
    }
  }

  const field = (k: 'name' | 'phone' | 'email' | 'address' | 'sector', type = 'text', max = 100, auto?: string) => (
    <div>
      <label className={label} htmlFor={`cat-${k}`}>{t[k]}</label>
      <input id={`cat-${k}`} type={type} required maxLength={max} autoComplete={auto} className={input} value={f[k]} onChange={set(k)} />
    </div>
  )

  return (
    <div className="space-y-10">
      <section>
        <h2 className="text-2xl md:text-3xl font-light mb-3">{t.title}</h2>
        <p className="text-sm text-foreground/65 max-w-2xl mb-5">{t.intro}</p>
        <a href={t.file} download className="inline-flex items-center gap-2 rounded-full bg-foreground px-7 py-3 text-sm font-medium text-background transition-colors hover:bg-accent-gold">
          <Download size={18} aria-hidden="true" />
          {t.download}
        </a>
      </section>

      <section className="border-t border-foreground/10 pt-8">
        <h3 className="text-xl font-light mb-2">{t.formTitle}</h3>
        <p className="text-sm text-foreground/55 mb-6">{t.formNote}</p>
        <form onSubmit={submit} className="space-y-5">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {field('name', 'text', 100, 'name')}
            {field('phone', 'tel', 30, 'tel')}
            {field('email', 'email', 150, 'email')}
            <div>
              <label className={label} htmlFor="cat-country">{t.country}</label>
              <select id="cat-country" required className={input} value={f.country} onChange={set('country')}>
                <option value="">{t.select}</option>
                {countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
              </select>
            </div>
            {field('address', 'text', 400, 'street-address')}
            {field('sector')}
            <div>
              <label className={label} htmlFor="cat-type">{t.type}</label>
              <select id="cat-type" required className={input} value={f.type} onChange={set('type')}>
                <option value="">{t.select}</option>
                {Object.entries(t.types).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className={label} htmlFor="cat-about">{t.about}</label>
            <textarea id="cat-about" required rows={4} maxLength={1000} className={`${input} resize-none`} value={f.about} onChange={set('about')} />
          </div>
          <input className="hidden" aria-hidden="true" tabIndex={-1} autoComplete="off" name="website" value={f.website} onChange={set('website')} />
          <label className="flex items-start gap-3 text-xs text-foreground/60">
            <input type="checkbox" required checked={f.consent} onChange={set('consent')} className="mt-0.5" />
            <span>
              {t.consent}{' '}
              <a href="/yasal/gizlilik-ve-guvenlik.txt" target="_blank" rel="noopener noreferrer" className="text-accent-gold underline">{t.privacy}</a>
            </span>
          </label>
          {status && (
            <div role="status" className={`flex items-start gap-3 rounded-xl border p-4 text-sm font-medium ${status.ok ? 'border-green-200 bg-green-50 text-green-800' : 'border-red-200 bg-red-50 text-red-800'}`}>
              {status.ok ? <CheckCircle2 className="mt-0.5 shrink-0" size={20} /> : <AlertCircle className="mt-0.5 shrink-0" size={20} />}
              <p>{status.message}</p>
            </div>
          )}
          <button type="submit" disabled={loading} className="flex min-w-[200px] items-center justify-center rounded-full bg-foreground px-8 py-3 text-sm font-medium text-background transition-colors hover:bg-accent-gold disabled:opacity-50">
            {loading ? <Loader2 size={18} className="animate-spin" /> : t.submit}
          </button>
        </form>
      </section>
    </div>
  )
}
