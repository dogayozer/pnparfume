import Link from 'next/link'
import { MEVZUAT_SSS, MEVZUAT_NOTU, type SssBolum } from '../girisimcilere-ozel/mevzuatSss'

export const SITE = 'https://pnparfume.com'
export const PILLAR = '/kurumsal/fason-parfum-uretimi'
export const YAYIN_TARIHI = '2026-12-04'

export type MakaleBolum = { h: string; p?: string; items?: string[]; alt?: SssBolum[] }
export type MakaleFaq = { q: string; a: string }
export type MakaleProps = {
  slug: string
  baslik: string
  kisaCevap: string
  bolumler: MakaleBolum[]
  faqs: MakaleFaq[]
  ilgili: { href: string; label: string }[]
  mevzuatNotu?: boolean
}

// Mevzuat SSS verisini (tek kaynak) soru başlangıcına göre bulur; bulunamazsa derleme/çalışma hatası verir.
export function mevzuat(soruBasi: string) {
  const m = MEVZUAT_SSS.find((s) => s.q.startsWith(soruBasi))
  if (!m) throw new Error(`Mevzuat SSS bulunamadı: ${soruBasi}`)
  return m
}

export default function MakaleSayfasi({ slug, baslik, kisaCevap, bolumler, faqs, ilgili, mevzuatNotu }: MakaleProps) {
  const url = `${SITE}${PILLAR}/${slug}`
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: baslik,
      inLanguage: 'tr',
      datePublished: YAYIN_TARIHI,
      dateModified: YAYIN_TARIHI,
      mainEntityOfPage: url,
      author: { '@type': 'Organization', name: 'PN Parfüm', url: SITE },
      publisher: { '@type': 'Organization', name: 'PN Parfüm', url: SITE },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Kurumsal', item: `${SITE}/kurumsal/kurumsal-kimlik` },
        { '@type': 'ListItem', position: 2, name: 'Fason Parfüm Üretimi', item: `${SITE}${PILLAR}` },
        { '@type': 'ListItem', position: 3, name: baslik, item: url },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    },
  ]

  return (
    <article className="space-y-10">
      {jsonLd.map((d) => (
        <script key={d['@type']} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(d) }} />
      ))}

      <nav aria-label="Sayfa yolu" className="text-xs text-foreground/50">
        <Link href={PILLAR} className="hover:text-accent-gold">Fason Parfüm Üretimi</Link>
        <span className="mx-2">/</span>
        <span>{baslik}</span>
      </nav>

      <header className="max-w-3xl">
        <h1 className="text-3xl font-light leading-tight md:text-4xl">{baslik}</h1>
        <p className="mt-5 rounded-2xl border border-accent-gold/30 bg-background p-5 text-base leading-relaxed text-foreground/75">
          {kisaCevap}
        </p>
      </header>

      {bolumler.map((b) => (
        <section key={b.h} className="space-y-3">
          <h2 className="text-2xl font-light">{b.h}</h2>
          {b.p && <p className="text-sm leading-relaxed text-foreground/70">{b.p}</p>}
          {b.items && (
            <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-foreground/70">
              {b.items.map((it) => <li key={it}>{it}</li>)}
            </ul>
          )}
          {b.alt?.map((a) => (
            <div key={a.h}>
              <h3 className="mb-1.5 mt-4 font-medium text-foreground/85">{a.h}</h3>
              <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-foreground/70">
                {a.items.map((it) => <li key={it}>{it}</li>)}
              </ul>
            </div>
          ))}
        </section>
      ))}

      <section className="rounded-3xl border border-accent-gold/30 bg-background p-8 text-center">
        <h2 className="text-2xl font-light">Kendi markanız için teklif alın</h2>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-foreground/65">
          Koku tarzınızı, tahmini adedinizi ve lansman zamanınızı yazın; ilgili birimimiz detaylı bilgiyle dönsün.
        </p>
        <Link
          href={`${PILLAR}#basvuru`}
          className="mt-5 inline-block rounded-full bg-accent-gold px-7 py-3.5 text-sm font-medium text-background transition-colors hover:bg-accent-rose"
        >
          Teklif Formuna Git
        </Link>
      </section>

      <section aria-labelledby="sss-baslik" className="space-y-3">
        <h2 id="sss-baslik" className="text-2xl font-light">Sıkça sorulan sorular</h2>
        {faqs.map((f) => (
          <details key={f.q} className="rounded-2xl border border-foreground/10 p-5">
            <summary className="cursor-pointer font-medium">{f.q}</summary>
            <p className="mt-3 text-sm leading-relaxed text-foreground/65">{f.a}</p>
          </details>
        ))}
      </section>

      <aside aria-label="İlgili rehberler" className="space-y-2">
        <h2 className="text-lg font-medium">İlgili rehberler</h2>
        <ul className="space-y-1.5 text-sm">
          <li>
            <Link href={PILLAR} className="text-accent-gold underline underline-offset-4">Fason parfüm üretimi: süreç ve teklif</Link>
          </li>
          {ilgili.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="text-accent-gold underline underline-offset-4">{l.label}</Link>
            </li>
          ))}
        </ul>
      </aside>

      {mevzuatNotu && <p className="text-xs leading-relaxed text-foreground/45">{MEVZUAT_NOTU}</p>}
    </article>
  )
}
