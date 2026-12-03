import { prisma } from '@/lib/prisma'
import { unstable_cache } from 'next/cache'
import { T } from '@/lib/i18n'
import HomeHero from '@/components/home/HomeHero'
import HomeHighlights from '@/components/home/HomeHighlights'
import ProductCard from '@/components/ProductCard'
import Link from 'next/link'
import MobileFilterSort from '@/components/catalog/MobileFilterSort'
import PerksBanner from '@/components/PerksBanner'
import QrHashRedirect from '@/components/QrHashRedirect'
import SpecialDayBanner from '@/components/SpecialDayBanner'
import { COLLECTIONS, mixByCollection } from '@/lib/collections'
import { SITE } from '@/lib/siteMode'
import HomeFaq from '@/components/home/HomeFaq'
import { HOME_FAQ } from '@/lib/homeFaq'

// Ana sayfa `searchParams` okuduğu için her ziyarette (bot dahil) veritabanına gidiyor ve
// Neon'u uyanık tutuyordu. Katalogla aynı şekilde 1 saatlik önbellek (etiket: 'katalog',
// yönetici revalidateTag('katalog') ile anında temizleyebilir). Fiyat/stok değişimi en çok 1 saat gecikir.
const getCachedFeatured = unstable_cache(
  async () => prisma.product.findMany({
    where: { publish_status: { not: 'DRAFT' }, is_featured: true },
    orderBy: { sku: 'asc' },
    include: { marketplaceListings: true }
  }),
  ['home-featured-v3'],
  { revalidate: 3600, tags: ['katalog'] }
)

const getCachedHomeProducts = unstable_cache(
  async (whereClause: any) => prisma.product.findMany({
    take: 48,
    where: whereClause,
    orderBy: { sku: 'asc' },
    include: { marketplaceListings: true }
  }),
  ['home-products-v3'],
  { revalidate: 3600, tags: ['katalog'] }
)

// Koleksiyon sloganlarının çevirileri (kaynak: collections.ts; ar/en/mk/sq boşsa Türkçe kaynağa düşer).
const TAGLINE_I18N: Record<string, { en: string; ar?: string; mk: string; sq: string }> = {
  pn: { en: 'The main PN Parfüm collection', mk: 'Главната колекција на PN Parfüm', sq: 'Koleksioni kryesor i PN Parfüm' },
  'pien-creative': { en: 'New-generation character scents', mk: 'Мириси со карактер од новата генерација', sq: 'Aroma me karakter të brezit të ri' },
  pien: { en: 'The Pien-signed series of PN scents', mk: 'Серијата на PN мириси со потпис на Pien', sq: 'Seria e aromave PN me nënshkrimin Pien' },
  'pien-intense': { en: 'Pien scents with intense essence', mk: 'Pien мириси со интензивна есенција', sq: 'Aroma Pien me esencë intensive' },
  'pien-luxury': { en: 'Extrait de Parfum, up to 30% essence', mk: 'Extrait de Parfum, до 30% есенција', sq: 'Extrait de Parfum, deri në 30% esencë' },
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const params = await searchParams
  const sort = typeof params.sort === 'string' ? params.sort : 'best_sellers'

  // MobileFilterSort + FilterSidebar bileşenleri /katalog ile birebir aynı — bu
  // filtreler seçildiğinde URL'e gender/season/occasion/persona/family yazılıyor.
  // Önceden burada hiç okunmuyordu, kullanıcı filtre seçip "Sonuçları Göster"
  // dediğinde vitrin hiç değişmiyordu (seçim uygulanmıyormuş gibi görünüyordu).
  const season = typeof params.season === 'string' ? params.season : undefined
  const occasion = typeof params.occasion === 'string' ? params.occasion : undefined
  const gender = typeof params.gender === 'string' ? params.gender : undefined
  const persona = typeof params.persona === 'string' ? params.persona : undefined
  const family = typeof params.family === 'string' ? params.family : undefined
  const hasFilters = Boolean(season || occasion || gender || persona || family)

  // Admin panelinde "Vitrin Seçimi"nden elle işaretlenen ürünler varsa ("Çok Satanlar"
  // filtresi seçiliyken, hiçbir başka filtre aktif değilken) önce onlar gösterilir —
  // hiç seçim yapılmamışsa eskisi gibi otomatik (ilk 12, gerçek fotoğrafı olan)
  // davranışa düşülür. Herhangi bir filtre aktifse (gender/family/vb.) küratörlü
  // vitrin anlamsız kalır, /katalog'la aynı where koşuluyla gerçek filtreli sonuç çekilir.
  let allProducts
  if (sort === 'best_sellers' && !hasFilters) {
    const featured = await getCachedFeatured()
    allProducts = featured.length > 0 ? featured : null
  }
  if (!allProducts) {
    const whereClause: any = { publish_status: { not: 'DRAFT' } }
    if (season) whereClause.season_tag = season
    if (occasion) whereClause.occasion_tag = occasion
    if (gender) {
      whereClause.gender = gender === 'Unisex' ? { in: ['Unisex', 'UNISEX', 'unisex'] } : gender
    }
    if (persona) whereClause.persona_tag = persona
    if (family) whereClause.fragrance_family = { has: family }

    allProducts = await getCachedHomeProducts(whereClause)
  }

  let processedProducts = allProducts
    .map((product: any) => {
      const trendyolListing = product.marketplaceListings?.find((l: any) => l.platform === 'trendyol')
      return {
        ...product,
        trendyolListing,
        finalImageUrl: trendyolListing?.images?.[0] || null
      }
    })
    // Gerçek ürün fotoğrafı olmayan kalemleri "Çok Satanlar" vitrininden hariç tut.
    // Önceden burada gerçek fotoğraf yoksa rastgele, ürünle hiç alakası olmayan bir
    // görsel (eski "kasap" placeholder seti) gösteriliyordu — bu artık kullanılmıyor;
    // ProductCard, imageUrl boşsa zaten kendi zarif "fotoğraf yok" görünümünü gösteriyor,
    // ama vitrinde sadece gerçek fotoğrafı olan ürünleri öne çıkarmak daha doğru.
    .filter((p: any) => p.finalImageUrl)

  if (sort === 'price_asc') {
    processedProducts.sort((a: any, b: any) => (a.trendyolListing?.price || a.base_cost) - (b.trendyolListing?.price || b.base_cost))
  } else if (sort === 'newest') {
    processedProducts.sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  }
  
  // Çok Satanlar vitrininde koleksiyon ürünleri (örn. Pien Creative) klasik ürünlerle
  // sırayla karıştırılır; aksi halde SKU sıralamasında hep ilk 12'yi doldururlardı.
  if (sort === 'best_sellers' && !hasFilters) {
    // Klasik ürünler ve her koleksiyon dönüşümlü dizilir; vitrinde hepsinden örnek görünür.
    processedProducts = mixByCollection(processedProducts)
  }

  const productsWithImages = processedProducts.slice(0, 12) // Show top 12 best sellers

  const faqLang = (f: (typeof HOME_FAQ)[number]) => (SITE.mode === 'mk' ? f.mk : f.tr)

  return (
    <div className="flex flex-col min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: HOME_FAQ.map((f) => ({
              '@type': 'Question',
              name: faqLang(f).q,
              acceptedAnswer: { '@type': 'Answer', text: faqLang(f).a },
            })),
          }),
        }}
      />
      <QrHashRedirect />
      <SpecialDayBanner />

      <HomeHero />

      {/* Featured Perfume Collection */}
      <section className="pt-8 pb-20 px-4 md:px-12 max-w-7xl mx-auto w-full">
        <div className="flex justify-between items-end mb-4 md:mb-12">
          <div>
            <h2 className="text-lg md:text-4xl font-medium md:font-light mb-2 md:mb-4"><T tr="Çok Satanlar" en="Best Sellers" ar="الأكثر مبيعًا" mk="Најпродавани" sq="Më të shiturat" /></h2>
            <p className="text-foreground/60 max-w-xl hidden md:block">
              <T tr="Müşterilerimiz tarafından beğenilen, teninizle en iyi uyumu yakalayacak özel harmanlar." en="Signature blends loved by our customers, made to harmonize best with your skin." ar="مزيجات خاصة أحبها عملاؤنا، تنسجم تمامًا مع بشرتك." mk="Препознатливи мешавини сакани од нашите клиенти, создадени најдобро да се усогласат со вашата кожа." sq="Përzierje karakteristike të dashura nga klientët tanë, krijuar të harmonizohen më mirë me lëkurën tuaj." />
            </p>
          </div>
          <Link href="/katalog" className="text-[11px] md:text-sm font-medium hover:text-accent-rose transition-colors pb-2 md:pb-0 underline underline-offset-4">
            <T tr="Tüm Ürünler" en="All Products" ar="جميع المنتجات" mk="Сите производи" sq="Të gjitha produktet" /> &rarr;
          </Link>
        </div>

        <MobileFilterSort />
        
        {productsWithImages.length > 0 ? (
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2 md:gap-6">
            {productsWithImages.map(product => (
              <ProductCard
                key={product.sku}
                product={{
                  sku: product.sku,
                  families: product.fragrance_family,
                  gender: product.gender,
                  price: product.trendyolListing?.price || product.base_cost,
                  originalPrice: product.trendyolListing?.marketPrice,
                  longevity: String(product.longevity_score),
                  imageUrl: product.finalImageUrl,
                  seoName: product.seo_name,
                  publishStatus: product.publish_status
                }}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-16 bg-foreground/[0.02] rounded-2xl border border-foreground/5">
            <p className="text-foreground/50 mb-3"><T tr="Seçtiğin filtrelerle eşleşen ürün bulunamadı." en="No products match your filters." ar="لا توجد منتجات تطابق عوامل التصفية." mk="Нема производи што одговараат на вашите филтри." sq="Asnjë produkt nuk përputhet me filtrat tuaj." /></p>
            <Link href="/katalog" className="text-sm font-medium underline underline-offset-4 hover:text-accent-rose">
              <T tr="Tüm koleksiyonu incele" en="Browse the full collection" ar="تصفح المجموعة الكاملة" mk="Разгледајте ја целата колекција" sq="Shfletoni koleksionin e plotë" />
            </Link>
          </div>
        )}

        <div className="mt-12 text-center md:hidden">
           <Link href="/katalog" className="inline-block border border-foreground text-foreground px-8 py-3 rounded-full text-sm font-medium hover:bg-foreground hover:text-background transition-colors">
             <T tr="Tümünü Gör" en="View All" ar="عرض الكل" mk="Прикажи сè" sq="Shiko të gjitha" />
           </Link>
        </div>
      </section>

      {/* Koleksiyonlar */}
      <section className="pb-16 px-4 md:px-12 max-w-7xl mx-auto w-full">
        <h2 className="text-lg md:text-4xl font-medium md:font-light mb-4 md:mb-8"><T tr="Koleksiyonlar" en="Collections" ar="المجموعات" mk="Колекции" sq="Koleksionet" /></h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
          {COLLECTIONS.map((c) => (
            <Link
              key={c.slug}
              href={`/koleksiyonlar/${c.slug}`}
              className="group block rounded-2xl border border-foreground/10 p-6 md:p-8 hover:border-accent-gold transition-colors"
            >
              <span className="text-accent-gold text-[10px] uppercase tracking-[0.3em]"><T tr="Koleksiyon" en="Collection" ar="مجموعة" mk="Колекција" sq="Koleksion" /></span>
              <h3 className="text-2xl font-light mt-2 mb-2">{c.name}</h3>
              <p className="text-sm text-foreground/60 mb-4"><T tr={c.tagline} en={TAGLINE_I18N[c.slug]?.en} ar={TAGLINE_I18N[c.slug]?.ar} mk={TAGLINE_I18N[c.slug]?.mk} sq={TAGLINE_I18N[c.slug]?.sq} /></p>
              <span className="text-sm underline underline-offset-4 group-hover:text-accent-gold"><T tr="Koleksiyonu gör" en="View collection" ar="عرض المجموعة" mk="Погледни ја колекцијата" sq="Shiko koleksionin" /> &rarr;</span>
            </Link>
          ))}
        </div>
      </section>

      <div className="pb-16">
        <PerksBanner />
      </div>

      <HomeHighlights />

      <div className="pt-12">
        <HomeFaq />
      </div>

    </div>
  )
}
