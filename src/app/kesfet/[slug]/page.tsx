import { articles } from '@/data/articles'
import { ArticleView } from '@/components/kesfet/ArticleView'
import { localizeArticle } from '@/data/articlesI18n'
import { SITE } from '@/lib/siteMode'
import { notFound } from 'next/navigation'

// Generate static params for the articles
export function generateStaticParams() {
  return articles.map((article) => ({
    slug: article.slug,
  }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await params
  const article = articles.find((a) => a.slug === resolvedParams.slug)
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
  const article = articles.find((a) => a.slug === resolvedParams.slug)

  if (!article) {
    notFound()
  }

  return <ArticleView article={article} />
}
