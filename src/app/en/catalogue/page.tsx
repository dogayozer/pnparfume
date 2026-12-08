import CatalogContent from '@/components/b2b/CatalogContent'

export const metadata = {
  title: 'Perfume Catalogue for Dealers and Distributors | PN Parfüm (Pien Parfum)',
  description: 'Download the PN Parfüm product catalogue and request the price catalogue for points of sale, dealers and distributors.',
  alternates: {
    canonical: 'https://pnparfume.com/en/catalogue',
    languages: { tr: 'https://pnparfume.com/kurumsal/bayi-katalogu', en: 'https://pnparfume.com/en/catalogue' },
  },
}

export default function EnCataloguePage() {
  return <CatalogContent locale="en" />
}
