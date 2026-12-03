import { notFound } from 'next/navigation'
import DealershipContent from '@/components/b2b/DealershipContent'
import { SITE } from '@/lib/siteMode'
import { mkMetadata } from '@/lib/mkPages'

export const dynamicParams = false

export function generateStaticParams() {
  return [{ lang: 'mk' }, { lang: 'sq' }]
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  if (lang !== 'mk' && lang !== 'sq') return {}
  return mkMetadata('dealership', lang)
}

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  if (SITE.mode !== 'mk' || (lang !== 'mk' && lang !== 'sq')) notFound()
  return (
    <div lang={lang}>
      <DealershipContent locale={lang} />
    </div>
  )
}
