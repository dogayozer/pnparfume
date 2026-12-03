'use client'

import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { useLang, useT } from '@/lib/i18n'
import { localizeArticle } from '@/data/articlesI18n'

type ListArticle = { slug: string; title: string; excerpt: string; coverImage: string; content: string; date: string; readTime: string }

// Makale listesi: başlık, özet, tarih ve "Makaleyi Oku" sitenin diline göre (mk/sq/en; diğerleri Türkçe kaynağa düşer).
export function ArticleList({ articles }: { articles: ListArticle[] }) {
  const lang = useLang()
  const t = useT()
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
      {articles.map((raw) => {
        const article = localizeArticle(raw, lang)
        return (
          <Link href={`/kesfet/${article.slug}`} key={article.slug} className="group flex flex-col">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl mb-6 bg-foreground/5">
              <img
                src={article.coverImage}
                alt={article.title}
                className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-700"
              />
            </div>

            <div className="flex items-center space-x-3 text-xs text-foreground/50 mb-3 tracking-widest uppercase">
              <span>{article.date}</span>
              <span>•</span>
              <span>{article.readTime}</span>
            </div>

            <h2 className="text-xl font-medium mb-3 group-hover:text-accent-gold transition-colors">
              {article.title}
            </h2>

            <p className="text-foreground/70 text-sm mb-5 line-clamp-3 flex-grow">
              {article.excerpt}
            </p>

            <div className="mt-auto flex items-center text-sm font-medium text-accent-rose group-hover:text-accent-gold transition-colors">
              {t('Makaleyi Oku', 'Read the Article', 'اقرأ المقال', 'Прочитајте ја статијата', 'Lexoni artikullin')} <ArrowRight size={16} className="ml-2 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>
        )
      })}
    </div>
  )
}
