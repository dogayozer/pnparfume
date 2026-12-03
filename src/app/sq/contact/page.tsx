import { notFound } from 'next/navigation'
import ContactContent from '@/components/b2b/ContactContent'
import { SITE } from '@/lib/siteMode'
import { mkMetadata } from '@/lib/mkPages'

export function generateMetadata() {
  return mkMetadata('contact', 'sq')
}

export default function Page() {
  if (SITE.mode !== 'mk') notFound()
  return (
    <div lang="sq">
      <ContactContent locale="sq" />
    </div>
  )
}
