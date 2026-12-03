import { allArticles } from '@/data/articlesMk'
import { ArticleView } from '@/components/kesfet/ArticleView'
import { localizeArticle } from '@/data/articlesI18n'
import { SITE } from '@/lib/siteMode'
import { notFound } from 'next/navigation'

// Generate static params for the articles
export function generateStaticParams() {
  return allArticles().map((article) => ({
    slug: article.slug,
  }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await params
  const article = allArticles().find((a) => a.slug === resolvedParams.slug)
  if (!article) return { title: 'Makale Bulunamadı' }
  
  // mk sitesinde başlık/özet Makedoncaya çevrilmiş sürümden gelir.
  const shown = SITE.mode === 'mk' ? localizeArticle(article, 'mk') : article
  return {
    title: `${shown.title} | PN Parfüm`,
    description: shown.excerpt,
  }
}

export default async function ArticleDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await params
  const article = allArticles().find((a) => a.slug === resolvedParams.slug)

  if (!article) {
    notFound()
  }

  // GEO/AEO: Article yapılandırılmış verisi (mk sitesinde mk metinden). Yayıncı ve yazar kuruluş olarak PN Parfüm.
  const shown = SITE.mode === 'mk' ? localizeArticle(article, 'mk') : article
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: shown.title,
    description: shown.excerpt,
    inLanguage: SITE.mode === 'mk' ? 'mk' : 'tr',
    image: `${SITE.baseUrl}${article.coverImage}`,
    mainEntityOfPage: `${SITE.baseUrl}/kesfet/${article.slug}`,
    author: { '@type': 'Organization', name: 'PN Parfüm' },
    publisher: { '@type': 'Organization', name: 'PN Parfüm', logo: { '@type': 'ImageObject', url: `${SITE.baseUrl}/icon.png` } },
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <ArticleView article={article} />
    </>
  )
}
