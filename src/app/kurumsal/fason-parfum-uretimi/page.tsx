import Link from 'next/link'
import {
  Lightbulb, TestTube, Factory, PackageCheck, Truck, ShieldCheck, FileText, Palette,
} from 'lucide-react'
import CorporateForm from '../girisimcilere-ozel/CorporateForm'

const PATH = '/kurumsal/fason-parfum-uretimi'
const URL = `https://pnparfume.com${PATH}`

export const metadata = {
  title: 'Fason Parfüm Üretimi | Kendi Markanla Üretim | PN&Pien Parfume',
  description:
    '2002\'den beri üretimdeyiz. Kendi markanız için fason parfüm üretimi: koku seçimi, numune, şişe-kutu-etiket ve üretim tek elden. Teklif için formu doldurun.',
  alternates: { canonical: URL },
  openGraph: {
    title: 'Fason Parfüm Üretimi | PN&Pien Parfume',
    description: 'Kendi parfüm markanız için koku, numune, ambalaj ve üretim tek çatı altında.',
    url: URL,
    siteName: 'PN&Pien Parfume',
    locale: 'tr_TR',
    type: 'website',
  },
}

const adimlar = [
  { icon: Lightbulb, baslik: 'Koku briefi', aciklama: 'Hedef kitlenizi, koku ailesini ve marka tarzınızı birlikte netleştiriyoruz.' },
  { icon: TestTube, baslik: 'Numune', aciklama: 'Kütüphanemizdeki kokulardan veya özel briefinizden numune hazırlıyoruz; onayınıza kadar revize ediyoruz.' },
  { icon: PackageCheck, baslik: 'Şişe, kutu, etiket', aciklama: 'Şişe ve kutu seçimi, etiket tasarımı ve baskı için tedarikçilerimizle yönlendiriyoruz.' },
  { icon: Factory, baslik: 'Üretim', aciklama: 'Onaylanan formül, kendi tesisimizde GMP ilkelerine uygun olarak üretilir ve olgunlaştırılır.' },
  { icon: Truck, baslik: 'Sevkiyat', aciklama: 'Etiketli, satışa hazır ürünleriniz yurt içine veya yurt dışına gönderilir.' },
]

const neler = [
  { icon: Palette, baslik: 'Koku', aciklama: 'Yüzlerce kokuluk kütüphaneden seçim veya markanıza özel brief ile yeni bir karakter.' },
  { icon: FileText, baslik: 'Evrak ve mevzuat desteği', aciklama: 'ÜTS, etiket ve alerjen kuralları için teknik veri ve yönlendirme. Kapsam projeye göre belirlenir.' },
  { icon: ShieldCheck, baslik: 'Gizlilik', aciklama: 'Süreç gizlilik sözleşmesi (NDA) ile yürür; formülünüz ve marka bilgileriniz üçüncü taraflarla paylaşılmaz.' },
  { icon: PackageCheck, baslik: 'Tek muhatap', aciklama: 'Koku, ambalaj ve üretim koordinasyonu tek ekipten; her aşamada sizi bilgilendiririz.' },
]

const kimler = [
  'Sıfırdan kendi parfüm markasını kurmak isteyen girişimciler',
  'Mevcut kozmetik, giyim veya perakende markasına parfüm hattı eklemek isteyenler',
  'Kendi tesisini kurmadan üretim yaptırmak isteyen e-ticaret satıcıları',
  'Otel, mağaza ve kurumlar için özel markalı koku isteyen şirketler',
]

const rehberler = [
  { href: `${PATH}/gerekli-belgeler`, baslik: 'Parfüm üretimi için gerekli belgeler', aciklama: 'ÜTS, sorumlu teknik eleman ve teknik evrak kontrol listesi.' },
  { href: `${PATH}/imalat-sartlari`, baslik: 'Parfüm imalatı için gerekli şartlar', aciklama: 'Tesis, alkol, hammadde ve ambalaj şartları.' },
  { href: `${PATH}/maliyet`, baslik: 'Parfüm üretim maliyeti neye göre değişir?', aciklama: 'Maliyet kalemleri ve teklif için hazırlanacak bilgiler.' },
  { href: `${PATH}/firma-secimi`, baslik: 'Fason parfüm üreticisi nasıl seçilir?', aciklama: 'Karşılaştırma kriterleri ve görüşme soruları.' },
]

const faqs = [
  {
    q: 'Parfüm üretimi yapmak istiyorum, nereden başlamalıyım?',
    a: 'Önce hedef kitlenizi ve koku tarzınızı belirleyin, ardından bir üreticiyle koku briefi çıkarın. PN Parfüm\'de bu görüşme formu doldurmanızla başlar; size dönüp koku tarzı, tahmini adet ve lansman zamanınızı sorarız, sonra numune aşamasına geçilir.',
  },
  {
    q: 'Fason parfüm üretimi nedir?',
    a: 'Fason (private label) üretim, kendi tesisiniz olmadan ürünün sizin markanız adına bir üretici tarafından yapılmasıdır. Siz markayı, satışı ve pazarlamayı yönetirsiniz; koku formülü, karışım, olgunlaştırma, dolum ve paketleme üreticide yapılır.',
  },
  {
    q: 'Parfüm üretim maliyeti neye göre değişir?',
    a: 'Maliyeti başlıca koku (esans) yoğunluğu ve hammaddesi, şişe ile kapak tipi, kutu ve etiket, ayrıca sipariş adedi belirler. Sabit bir rakam vermek yerine, briefinize göre net bir teklif hazırlıyoruz; teklif için formu doldurmanız yeterli.',
  },
  {
    q: 'Kendi tesisim olmadan parfüm markası kurabilir miyim?',
    a: 'Evet. Fason üretim bunun içindir. Marka adı ve tescil, satış kanalı ve yasal kayıtlar (ör. ÜTS) sizin sorumluluğunuzdadır; bu adımlarda yönlendirme sağlıyoruz. Ayrıntılı mevzuat bilgisi için girişimcilere özel sayfamızdaki sıkça sorulan sorulara bakabilirsiniz.',
  },
  {
    q: 'Süreç ne kadar sürer?',
    a: 'Mevcut kütüphaneden bir koku seçilirse numune, onay ve üretim aşamaları genellikle birkaç hafta içinde tamamlanır. Özel formül, özel tasarım şişe veya marka tescili gibi adımlar eklendiğinde süre uzar; net takvimi teklifle birlikte paylaşırız.',
  },
  {
    q: 'Formülüm ve marka adım gizli kalır mı?',
    a: 'Süreç bir gizlilik sözleşmesi (NDA) ile yürütülür; formülünüz ve marka bilgileriniz üçüncü taraflarla paylaşılmaz. Formül mülkiyeti ve diğer koşullar sözleşmede yazılı olarak belirlenir.',
  },
]

const jsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  },
  {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: 'Fason Parfüm Üretimi',
    serviceType: 'Private label perfume manufacturing',
    inLanguage: 'tr',
    areaServed: 'TR',
    url: URL,
    provider: {
      '@type': 'Organization',
      name: 'PN Parfüm',
      alternateName: 'Pien Parfum',
      url: 'https://pnparfume.com',
      foundingDate: '2002',
    },
  },
]

export default function FasonParfumUretimiPage() {
  return (
    <div className="space-y-14">
      {jsonLd.map((d) => (
        <script
          key={d['@type']}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(d) }}
        />
      ))}

      {/* Hero */}
      <section className="max-w-3xl">
        <p className="text-xs font-medium uppercase tracking-widest text-accent-gold">Fason / Private Label</p>
        <h1 className="mt-4 text-3xl font-light leading-tight md:text-5xl">Fason Parfüm Üretimi</h1>
        <p className="mt-5 text-lg leading-relaxed text-foreground/70">
          Kendi parfüm markanızı kuruyorsunuz; koku, numune, ambalaj ve üretimi biz yönetiyoruz.
          PN Parfüm, 2002&apos;den beri Silivri/İstanbul&apos;daki tesisinde üretim yapıyor.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <a
            href="#basvuru"
            className="rounded-full bg-accent-gold px-7 py-3.5 text-sm font-medium text-background transition-colors hover:bg-accent-rose"
          >
            Teklif Al
          </a>
          <a
            href="#surec"
            className="rounded-full border border-accent-gold px-7 py-3.5 text-sm font-medium text-accent-gold transition-colors hover:bg-accent-gold hover:text-background"
          >
            Süreci Gör
          </a>
        </div>
      </section>

      {/* Kimler için */}
      <section aria-labelledby="kimler" className="space-y-4">
        <h2 id="kimler" className="text-2xl font-light">Kimler için?</h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {kimler.map((k) => (
            <li key={k} className="rounded-2xl border border-foreground/10 bg-background p-5 text-sm leading-relaxed text-foreground/70">
              {k}
            </li>
          ))}
        </ul>
      </section>

      {/* Neler sunuyoruz */}
      <section aria-labelledby="neler" className="space-y-4">
        <h2 id="neler" className="text-2xl font-light">Neler sunuyoruz?</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {neler.map((n) => (
            <div key={n.baslik} className="rounded-2xl border border-foreground/10 bg-background p-6">
              <n.icon className="mb-3 text-accent-gold" size={22} />
              <h3 className="mb-1.5 text-lg font-medium">{n.baslik}</h3>
              <p className="text-sm leading-relaxed text-foreground/60">{n.aciklama}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Süreç */}
      <section id="surec" aria-labelledby="surec-baslik" className="scroll-mt-24 space-y-6">
        <h2 id="surec-baslik" className="text-2xl font-light">5 adımda fason üretim süreci</h2>
        <ol className="space-y-5">
          {adimlar.map((a, i) => (
            <li key={a.baslik} className="flex items-start gap-5">
              <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-foreground/5">
                <a.icon className="text-accent-gold" size={20} />
              </div>
              <div>
                <h3 className="mb-1 text-lg font-medium">{i + 1}. {a.baslik}</h3>
                <p className="text-sm leading-relaxed text-foreground/60">{a.aciklama}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Teklif odaklı orta CTA */}
      <section className="rounded-3xl border border-accent-gold/30 bg-background p-8 text-center">
        <h2 className="text-2xl font-light">Fikrinizi birlikte netleştirelim</h2>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-foreground/65">
          Koku tarzınızı, tahmini adedinizi ve lansman zamanınızı yazın. Size ilgili birimimiz
          detaylı bilgiyle dönsün.
        </p>
        <a
          href="#basvuru"
          className="mt-5 inline-block rounded-full bg-accent-gold px-7 py-3.5 text-sm font-medium text-background transition-colors hover:bg-accent-rose"
        >
          Teklif Formuna Git
        </a>
      </section>

      {/* Rehberler */}
      <section aria-labelledby="rehberler" className="space-y-4">
        <h2 id="rehberler" className="text-2xl font-light">Fason üretim rehberleri</h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {rehberler.map((r) => (
            <li key={r.href}>
              <Link href={r.href} className="block rounded-2xl border border-foreground/10 bg-background p-5 transition-colors hover:border-accent-gold/50">
                <span className="font-medium">{r.baslik}</span>
                <span className="mt-1 block text-sm text-foreground/60">{r.aciklama}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* SSS */}
      <section aria-labelledby="sss-baslik" className="space-y-3">
        <h2 id="sss-baslik" className="text-2xl font-light">Sıkça sorulan sorular</h2>
        {faqs.map((f) => (
          <details key={f.q} className="rounded-2xl border border-foreground/10 p-5">
            <summary className="cursor-pointer font-medium">{f.q}</summary>
            <p className="mt-3 text-sm leading-relaxed text-foreground/65">{f.a}</p>
          </details>
        ))}
        <p className="pt-1 text-sm text-foreground/60">
          Belgeler, ÜTS ve etiket kuralları için{' '}
          <Link href="/kurumsal/girisimcilere-ozel#sss-baslik" className="text-accent-gold underline underline-offset-4">
            girişimcilere özel rehberimize
          </Link>{' '}
          bakabilirsiniz. Firmamız için{' '}
          <Link href="/kurumsal/kurumsal-kimlik" className="text-accent-gold underline underline-offset-4">
            kurumsal kimlik
          </Link>
          , hazır ürün serilerimiz için{' '}
          <Link href="/kurumsal/markalarimiz" className="text-accent-gold underline underline-offset-4">
            markalarımız
          </Link>{' '}
          sayfasına göz atın.
        </p>
      </section>

      <div id="basvuru" className="scroll-mt-24">
        <CorporateForm />
      </div>
    </div>
  )
}
