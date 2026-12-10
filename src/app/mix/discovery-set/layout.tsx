import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: '5\'li Parfüm Keşif Seti | PN&Pien Parfume',
  description: 'Beğendiğiniz beş kokuyu seçip kendi keşif setinizi oluşturun. PN Parfüm keşif kutusu ile kokuları teninizde deneyerek imza kokunuzu bulun.',
  alternates: { canonical: 'https://pnparfume.com/mix/discovery-set' },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
