import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Parfüm Testi: Hangi Koku Bana Uygun? | PN&Pien Parfume',
  description: 'Birkaç soruda ruh halinize ve tarzınıza uyan parfümü bulun: PN Parfüm koku testi, erkek, kadın ve unisex seçeneklerle size öneri sunar.',
  alternates: { canonical: 'https://pnparfume.com/quiz' },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
