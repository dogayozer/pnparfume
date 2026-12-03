import { notFound } from 'next/navigation'
import DistributorContent from '@/components/b2b/DistributorContent'
import { SITE } from '@/lib/siteMode'
import { mkMetadata } from '@/lib/mkPages'

export const dynamicParams = false

export function generateStaticParams() {
  return [{ lang: 'mk' }, { lang: 'sq' }]
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  if (lang !== 'mk' && lang !== 'sq') return {}
  return mkMetadata('distributor', lang)
}

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  if (SITE.mode !== 'mk' || (lang !== 'mk' && lang !== 'sq')) notFound()
  return (
    <div lang={lang}>
      <DistributorContent locale={lang} />
    </div>
  )
}
