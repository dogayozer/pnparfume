import { notFound } from 'next/navigation'
import { SITE } from '@/lib/siteMode'

// Mix / Blend Engine / keşif kutusu fiyatları TL sabitlidir: mk sitesinde kapalı.
export default function MixLayout({ children }: { children: React.ReactNode }) {
  if (SITE.mode === 'mk') notFound()
  return <>{children}</>
}
