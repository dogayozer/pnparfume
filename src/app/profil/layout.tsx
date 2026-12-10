import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Hesabım | PN&Pien Parfume',
  description: 'PN Parfüm hesap sayfası.',
  alternates: { canonical: 'https://pnparfume.com/profil' },
  robots: { index: false },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
