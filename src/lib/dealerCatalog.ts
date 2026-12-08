// Fiyatlı kataloğu sitede kim indirebilir: yalnız o anda bayi statüsü olan oturum.
export type DealerCatalogAccess = { status: 200; lang: 'tr' | 'en' } | { status: 400 | 401 | 403 }

export async function dealerCatalogAccess(
  auth: { id: string } | null,
  lang: string | null,
  isDealer: (customerId: string) => Promise<boolean>,
): Promise<DealerCatalogAccess> {
  if (!auth) return { status: 401 }
  if (!(await isDealer(auth.id))) return { status: 403 }
  if (lang !== 'tr' && lang !== 'en') return { status: 400 }
  return { status: 200, lang }
}
