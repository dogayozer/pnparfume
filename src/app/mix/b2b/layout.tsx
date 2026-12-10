import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'İşletmeler İçin Parfüm Numune ve Toptan | PN&Pien Parfume',
  description: 'Otel, mağaza ve markalar için PN Parfüm toptan çözümleri: müşterilerinize imzanızı bırakacak kokular için bizimle iletişime geçin.',
  alternates: { canonical: 'https://pnparfume.com/mix/b2b' },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
