import MakaleSayfasi, { mevzuat, PILLAR, SITE } from '../MakaleSayfasi'

const SLUG = 'imalat-sartlari'
const BASLIK = 'Parfüm İmalatı İçin Gerekli Şartlar'

export const metadata = {
  title: 'Parfüm İmalatı İçin Gerekli Şartlar | PN&Pien Parfume',
  description:
    'Parfüm imalatında tesis (GMP), etil alkol, hammadde, ambalaj ve sorumlu teknik eleman şartları. Kendi tesisiniz olmadan fason üretimle nasıl ilerlenir?',
  alternates: { canonical: `${SITE}${PILLAR}/${SLUG}` },
  openGraph: {
    title: `${BASLIK} | PN&Pien Parfume`,
    description: 'Tesis, alkol, hammadde, ambalaj ve sorumlu teknik eleman şartlarına genel bakış.',
    url: `${SITE}${PILLAR}/${SLUG}`,
    siteName: 'PN&Pien Parfume',
    locale: 'tr_TR',
    type: 'article',
  },
}

const kriterler = mevzuat('Fason üretim ve tedarik sürecinde')
const ste = mevzuat('Sorumlu teknik eleman kim')

export default function Page() {
  return (
    <MakaleSayfasi
      slug={SLUG}
      baslik={BASLIK}
      mevzuatNotu
      kisaCevap="Parfüm imalatında temel şartlar şunlardır: GMP (TS EN ISO 22716) ilkelerine uygun bir üretim tesisi, mevzuata uygun etil alkol ve izlenebilir hammadde, formülle uyumlu ambalaj, her marka için bir Sorumlu Teknik Eleman ve ürünün piyasaya sunulmadan önce ÜTS'ye bildirilmesi. Kendi tesisini kurmak istemeyenler bu şartları sağlayan bir fason üreticiyle çalışır."
      bolumler={[
        { h: 'Tesis, hammadde, ambalaj ve sözleşme şartları', p: kriterler.intro, alt: kriterler.bolumler },
        { h: 'Sorumlu Teknik Eleman kim olabilir?', p: ste.intro, alt: ste.bolumler },
      ]}
      faqs={[
        {
          q: 'Parfüm imalatı için kendi tesisimi kurmam gerekir mi?',
          a: 'Hayır. Şartları sağlayan bir fason üreticiyle çalışarak kendi markanızla ürün çıkarabilirsiniz. Bu durumda tesis, GMP ve alkol mevzuatı üreticinin; marka, satış ve ÜTS kaydı ise sizin sorumluluğunuzdadır.',
        },
        {
          q: 'Evde yapılan parfüm satılabilir mi?',
          a: 'Satışa yönelik parfümler için yukarıdaki kayıt, GMP ve Sorumlu Teknik Eleman şartları geçerlidir. Bu yüzden satış yapmak isteyen markaların çoğu bu şartları karşılayan bir fason üreticiyle çalışır.',
        },
        {
          q: 'Parfümde etil alkol kullanımı için özel bir kural var mı?',
          a: 'Evet. Parfümler yüksek alkollü olduğundan alkolün dağıtım yetkisi olan yerlerden alınması, Alkol Transfer Belgesi ile sevk edilmesi ve mevzuata uygun denatüre edilmiş olması gerekir. Bu izlenebilirliği üreticinin kayıtlarından isteyebilirsiniz.',
        },
      ]}
      ilgili={[
        { href: `${PILLAR}/gerekli-belgeler`, label: 'Parfüm üretimi için gerekli belgeler' },
        { href: `${PILLAR}/firma-secimi`, label: 'Fason parfüm üreticisi nasıl seçilir?' },
        { href: `${PILLAR}/maliyet`, label: 'Parfüm üretim maliyeti neye göre değişir?' },
      ]}
    />
  )
}
