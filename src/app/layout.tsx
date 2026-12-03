import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import Script from 'next/script'
import { SITE } from '@/lib/siteMode'
import { Analytics } from '@vercel/analytics/next'
import './globals.css'

// Google Analytics (GA4) ölçüm kimliği — tüm sayfalarda ziyaretçi/etkinlik
// takibi için. Gizli bir değer değil, istemci tarafında herkese açık çalışır.
const GA_MEASUREMENT_ID = 'G-XZC7243TVP'

// Google Tag Manager konteyner kimliği.
const GTM_CONTAINER_ID = 'GTM-K3Z7KQT5'

// SEO: Google'a markanın/sitenin kim olduğunu anlatan yapılandırılmış veri —
// önceden hiçbir sayfada schema.org işaretlemesi yoktu, bu da Google'ın siteyi
// güvenilir bir e-ticaret markası olarak tanımasını zorlaştırıyordu.
const organizationJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'PN Parfüm',
  url: 'https://pnparfume.com',
  alternateName: ['Pien Parfum', 'PN Parfume'],
  logo: 'https://pnparfume.com/icon.png',
  description: "PN Parfüm (Pien Parfum), 2002'den beri İstanbul Silivri'de parfüm üreten, 400 farklı koku seçeneği sunan, kendi marka ve private label parfüm üretimi yapan Türk parfüm üreticisidir.",
  foundingDate: '2002',
  email: 'info@pnparfume.com',
  telephone: '+902127360990',
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Yeni Sanayi Sit. E-Blok 9. Cad. No:8',
    addressLocality: 'Silivri',
    addressRegion: 'İstanbul',
    addressCountry: 'TR'
  },
  contactPoint: [{
    '@type': 'ContactPoint',
    telephone: '+902127360990',
    email: 'info@pnparfume.com',
    contactType: 'customer service',
    areaServed: ['TR', 'Worldwide'],
    availableLanguage: ['Turkish', 'English', 'Arabic']
  }],
  knowsAbout: ['parfüm üretimi', 'private label parfüm', 'fason parfüm üretimi', 'niş parfüm', 'esans parfüm'],
  sameAs: [] as string[]
}
// Not: SearchAction (sitelinks arama kutusu) eklenmedi — /katalog şu an URL
// parametresiyle sunucu tarafında arama desteklemiyor (arama SearchModal
// bileşeniyle istemci tarafında çalışıyor), Google'a çalışmayan bir hedef
// vermemek için bu özellik atlandı.
const websiteJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'PN Parfüm',
  alternateName: 'Pien Parfum',
  url: 'https://pnparfume.com',
  inLanguage: ['tr', 'en', 'ar'],
  publisher: { '@type': 'Organization', name: 'PN Parfüm', url: 'https://pnparfume.com' }
}
// mk sitesi: Makedonya'ya hizmet veren aynı kuruluşun yapılandırılmış verisi (yalnızca doğrulanmış bilgiler).
const mkOrganizationJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'PN Parfüm',
  alternateName: ['Pien Parfum', 'PN Parfume'],
  url: 'https://mk.pnparfume.com',
  logo: 'https://mk.pnparfume.com/icon.png',
  foundingDate: '2002',
  email: 'europe@pnparfume.com',
  address: { '@type': 'PostalAddress', addressLocality: 'Silivri', addressRegion: 'İstanbul', addressCountry: 'TR' },
  areaServed: 'MK',
  availableLanguage: ['Macedonian', 'Albanian', 'English'],
}
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import { CartProvider } from '@/contexts/CartContext'
import { LocaleProvider } from '@/lib/i18n'
import { DealerProvider } from '@/contexts/DealerContext'
import CartModal from '@/components/cart/CartModal'
import ChatWidget from '@/components/layout/ChatWidget'
import { WhatsAppButton } from '@/components/layout/WhatsAppButton'
import LocalizedTitle from '@/components/layout/LocalizedTitle'
import OpeningAd from '@/components/OpeningAd'

const inter = Inter({ subsets: ['latin'] })

const IS_MK = SITE.mode === 'mk'
const SITE_TITLE = IS_MK ? 'PN Parfüm | Парфеми и дистрибуција во Македонија' : 'PN Parfüm | Özel ve Niş Koku Deneyimi'
const SITE_DESC = IS_MK
  ? 'PN Parfüm парфеми во Македонија: нарачка со плаќање при достава и пријава за дилерство и дистрибуција.'
  : 'Yapay zeka analiz ilkeleriyle teninize en uygun imza kokuyu keşfedin. Açık parfümde lüks ve kalıcılığın yeni adresi PN Parfüm.'

export const metadata: Metadata = {
  metadataBase: new URL(SITE.baseUrl),
  title: SITE_TITLE,
  description: SITE_DESC,
  keywords: IS_MK ? ['PN Parfüm', 'парфеми', 'parfume', 'Македонија', 'дилерство', 'дистрибуција'] : [
    'açık parfüm', 'niş parfüm', 'kişiye özel parfüm', 'kalıcı parfüm',
    'erkek parfüm', 'parfüm erkek', 'kadın parfüm', 'unisex parfüm',
    'en iyi erkek parfümleri', 'kendi parfümünü yap', 'imza parfüm', 'imza koku',
    'Pien parfüm', 'indirimli parfüm', 'öğrenci parfüm', 'gece parfümü',
    'date parfümü', 'spor parfüm', 'günlük parfüm', 'ofis parfümü',
    'yaz parfümü', 'kış parfümü', 'odunsu parfüm', 'çiçeksi parfüm', 'tatlı parfüm',
    'kendi parfüm markanı yarat', 'parfüm markası kurma', 'private label parfüm üretici',
    'muadil parfüm', 'parfüm muadili', 'esans parfüm', 'yağlı parfüm',
    'toptan parfüm', 'parfüm bayiliği', 'mix parfüm tasarımı', '5li keşif kutusu',
    'parfüm hediye seti', 'sevgiliye hediye parfüm', 'doğum günü hediyesi parfüm',
    'hangi parfüm bana uygun', 'parfüm testi', 'ucuz kaliteli parfüm', 'parfüm önerisi',
    'silivri parfüm üretim', 'silivri parfüm üreticisi', 'silivri koku fabrikası', 'istanbul parfüm üretimi',
    'ucuz parfüm', 'uygun fiyatlı parfüm', 'muadil parfümler', 'en iyi muadil parfüm',
    'kendi markan ile parfüm', 'kendi markanla parfüm üret', 'kendi marka parfüm', 'markalı parfüm üretimi',
    'koku fabrikası', 'parfüm fabrikası', 'parfüm imalatı', 'toptan parfüm üretici',
    'oda kokusu', 'oda parfümü', 'ev kokusu', 'toptan oda kokusu', 'fason oda kokusu',
    'difüzer', 'difüzör', 'oda difüzörü', 'çubuklu oda kokusu', 'ev parfümü',
    'kolonya', 'ucuz kolonya', 'toptan kolonya', 'fason kolonya', 'kolonya üretimi',
    'hediyelik kolonya', 'şişe kolonya', 'limon kolonyası', 'düğün kolonyası', 'nikah kolonyası'
  ],
  openGraph: {
    title: SITE_TITLE,
    description: IS_MK ? SITE_DESC : 'Yapay zeka analiz ilkeleriyle teninize en uygun imza kokuyu keşfedin.',
    url: SITE.baseUrl,
    siteName: 'PN Parfüm',
    locale: IS_MK ? 'mk_MK' : 'tr_TR',
    type: 'website',
    // Sitede hiçbir sayfada og:image tanımlı değildi — WhatsApp/sosyal medyada
    // paylaşılan linkler görselsiz görünüyordu. Marka logosu varsayılan olarak eklendi.
    images: [{ url: '/icon.png', width: 512, height: 512, alt: 'PN Parfüm' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_TITLE,
    description: IS_MK ? SITE_DESC : 'Yapay zeka analiz ilkeleriyle teninize en uygun imza kokuyu keşfedin.',
    images: ['/icon.png'],
  },
  alternates: {
    canonical: SITE.baseUrl,
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang={SITE.defaultLang} className="scroll-smooth" suppressHydrationWarning>
      <body className={`${inter.className} bg-background text-foreground antialiased selection:bg-accent-gold/30 selection:text-accent-gold overflow-x-hidden w-full`} suppressHydrationWarning>
        {SITE.mode === 'mk' && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(mkOrganizationJsonLd) }}
          />
        )}
        {SITE.mode === 'tr' && (
          <>
            <script
              type="application/ld+json"
              dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
            />
            <script
              type="application/ld+json"
              dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
            />
          </>
        )}
        {/* Google Tag Manager — strategy="beforeInteractive" Next.js'e bunu
            sunucudan gelen ilk HTML'in <head>'ine, sayfadaki başka hiçbir
            script'ten önce enjekte etmesini söyler (JSX'te nereye yazılırsa
            yazılsın Next.js otomatik olarak <head>'e taşır — GTM'in "mümkün
            olan en üst konum" talimatının Next.js App Router karşılığı). */}
        {SITE.mode === 'tr' && (
          <>
        <Script id="gtm-init" strategy="beforeInteractive">
          {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
          new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
          j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
          'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
          })(window,document,'script','dataLayer','${GTM_CONTAINER_ID}');`}
        </Script>
        {/* Google Tag Manager (noscript) — body açılışının hemen ardından */}
        <noscript>
          <iframe
            src={`https://www.googletagmanager.com/ns.html?id=${GTM_CONTAINER_ID}`}
            height="0"
            width="0"
            style={{ display: 'none', visibility: 'hidden' }}
          />
        </noscript>
        <Script
          src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
          strategy="afterInteractive"
        />
        <Script id="ga4-init" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', '${GA_MEASUREMENT_ID}');
          `}
        </Script>
          </>
        )}
        <LocaleProvider>
        <DealerProvider>
        <CartProvider>
          <LocalizedTitle />
          <Navbar />
          {/* pt-[88px]: Navbar'ın sabit nav satırı (h-20 = 80px) + alt çizgi. Kampanya duyuru barı
              yeniden eklenirse (≈28px) bu değer 116px olmalı ki içerik altında kalmasın. */}
          <main className="min-h-screen pt-[116px]">
            {children}
          </main>
          <Footer />
          <CartModal />
          <ChatWidget />
          <WhatsAppButton />
          <OpeningAd />
        </CartProvider>
        </DealerProvider>
        </LocaleProvider>
        {/* Vercel Web Analytics: çerezsiz ziyaretçi/sayfa görüntüleme ölçümü (Vercel panelinde Analytics etkinleşince veri akar) */}
        <Analytics />
      </body>
    </html>
  )
}
