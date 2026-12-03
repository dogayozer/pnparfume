import { notFound } from 'next/navigation'
import LocaleSidebarLayout from '@/components/b2b/LocaleSidebarLayout'
import { SITE } from '@/lib/siteMode'

// Makedonya sitesi (mk modu): /mk/* ve /sq/* kurumsal sayfaları. Statik /en ve /ar klasörleri önceliklidir.
export const dynamicParams = false

export function generateStaticParams() {
  return [{ lang: 'mk' }, { lang: 'sq' }]
}

export default async function LangLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ lang: string }>
}) {
  const { lang } = await params
  if (SITE.mode !== 'mk' || (lang !== 'mk' && lang !== 'sq')) notFound()
  return <LocaleSidebarLayout locale={lang}>{children}</LocaleSidebarLayout>
}
