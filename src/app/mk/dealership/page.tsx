import { notFound } from 'next/navigation'
import DealershipContent from '@/components/b2b/DealershipContent'
import { SITE } from '@/lib/siteMode'
import { mkMetadata } from '@/lib/mkPages'

export function generateMetadata() {
  return mkMetadata('dealership', 'mk')
}

export default function Page() {
  if (SITE.mode !== 'mk') notFound()
  return (
    <div lang="mk">
      <DealershipContent locale="mk" />
    </div>
  )
}
