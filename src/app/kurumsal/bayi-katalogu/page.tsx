import CatalogContent from '@/components/b2b/CatalogContent'

export const metadata = {
  title: 'Bayi Kataloğu: Parfüm Toptan ve Bayilik Kataloğu | PN Parfüm (Pien Parfum)',
  description: 'PN Parfüm ürün kataloğunu indirin; satış noktası, bayilik ve distribütörlük için fiyatlı kataloğu e-posta ile isteyin.',
  alternates: {
    canonical: 'https://pnparfume.com/kurumsal/bayi-katalogu',
    languages: { tr: 'https://pnparfume.com/kurumsal/bayi-katalogu', en: 'https://pnparfume.com/en/catalogue' },
  },
}

export default function BayiKataloguPage() {
  return <CatalogContent locale="tr" />
}
