import { notFound } from 'next/navigation'
import LocaleSidebarLayout from '@/components/b2b/LocaleSidebarLayout'
import { SITE } from '@/lib/siteMode'

// Makedonya sitesi (mk modu): /mk/* kurumsal sayfaları. Statik klasör, [keyword] rotasından önceliklidir.
export default function Layout({ children }: { children: React.ReactNode }) {
  if (SITE.mode !== 'mk') notFound()
  return <LocaleSidebarLayout locale="mk">{children}</LocaleSidebarLayout>
}
