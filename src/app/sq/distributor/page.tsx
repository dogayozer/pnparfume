import { notFound } from 'next/navigation'
import DistributorContent from '@/components/b2b/DistributorContent'
import { SITE } from '@/lib/siteMode'
import { mkMetadata } from '@/lib/mkPages'

export function generateMetadata() {
  return mkMetadata('distributor', 'sq')
}

export default function Page() {
  if (SITE.mode !== 'mk') notFound()
  return (
    <div lang="sq">
      <DistributorContent locale="sq" />
    </div>
  )
}
