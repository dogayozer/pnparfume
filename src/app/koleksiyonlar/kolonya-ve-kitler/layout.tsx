import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Kolonya ve Hediye Kitleri | PN&Pien Parfume',
  description: 'PN Parfüm kolonya çeşitleri ve hediye kitleri: kendinize ya da sevdiklerinize ferah kokular ve set seçenekleri, güvenli ödeme ile online sipariş.',
  alternates: { canonical: 'https://pnparfume.com/koleksiyonlar/kolonya-ve-kitler' },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
