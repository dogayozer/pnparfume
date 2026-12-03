import { notFound } from 'next/navigation'
import AboutContent from '@/components/b2b/AboutContent'
import { SITE } from '@/lib/siteMode'
import { mkMetadata } from '@/lib/mkPages'

export function generateMetadata() {
  return mkMetadata('about', 'sq')
}

export default function Page() {
  if (SITE.mode !== 'mk') notFound()
  return (
    <div lang="sq">
      <AboutContent locale="sq" />
    </div>
  )
}
