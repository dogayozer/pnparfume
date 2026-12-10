import MakaleSayfasi, { mevzuat, PILLAR, SITE } from '../MakaleSayfasi'

const SLUG = 'gerekli-belgeler'
const BASLIK = 'Parfüm Üretimi İçin Gerekli Belgeler'

export const metadata = {
  title: 'Parfüm Üretimi İçin Gerekli Belgeler | PN&Pien Parfume',
  description:
    'Parfüm üretip kendi markanızla satmak için hangi belgeler gerekir? ÜTS kaydı, sorumlu teknik eleman, ürün bildirimi ve fason üreticiden isteyeceğiniz teknik evraklar.',
  alternates: { canonical: `${SITE}${PILLAR}/${SLUG}` },
  openGraph: {
    title: `${BASLIK} | PN&Pien Parfume`,
    description: 'Marka sahibi ve fason üretici tarafında gereken kayıtlar ile teknik evrakların kontrol listesi.',
    url: `${SITE}${PILLAR}/${SLUG}`,
    siteName: 'PN&Pien Parfume',
    locale: 'tr_TR',
    type: 'article',
  },
}

const teknik = mevzuat('Fason üreticide hangi teknik evraklar')
const uts = mevzuat('ÜTS bildirim süreci')
const bildirimOncesi = uts.bolumler.find((b) => b.h.startsWith('Bildirimden önce'))!
const hatalar = uts.bolumler.find((b) => b.h.startsWith('En sık'))!

export default function Page() {
  return (
    <MakaleSayfasi
      slug={SLUG}
      baslik={BASLIK}
      mevzuatNotu
      kisaCevap="Kendi markanızla parfüm satmak için iki grup belge gerekir: sizin (marka sahibi) tarafınızdaki firma ve ürün kayıtları ile fason üreticinin sağlaması gereken teknik evraklar. Türkiye'de kozmetik ürünler önceden onaylanıp ruhsatlandırılmaz; piyasaya sunmadan önce TİTCK'nın ÜTS sistemine bildirim yapılır."
      bolumler={[
        {
          h: 'Marka sahibi olarak sizden istenen kayıtlar',
          items: [
            'Ticaret sicilinde (şahıs işletmelerinde esnaf odası kaydında) faaliyet alanları arasında "kozmetik" ibaresi bulunmalıdır.',
            'ÜTS firma kaydı ve TİTCK EBS başvurusu e-imza ile yapılır.',
            'Her marka için Sorumlu Teknik Eleman atanır; diploma, SGK bildirgesi ve sözleşme sisteme yüklenir.',
            'Her ürün/hacim için GS1 Türkiye onaylı benzersiz barkod (GTIN) tanımlanır.',
            'Ürün bildirimi ÜTS\'de yapılır: tam formül (INCI), etiket ve ambalaj görselleri, teknik beyanlar.',
            'Güvenlik değerlendirmesi (CPSR) ve Ürün Bilgi Dosyası (ÜBD/PIF) hazırlanıp saklanır.',
          ],
        },
        {
          h: 'Fason üreticide bulunması gereken teknik evraklar',
          p: teknik.intro,
          alt: teknik.bolumler,
        },
        { h: 'ÜTS bildirimi öncesinde hazır olması gerekenler', items: bildirimOncesi.items },
        { h: 'En sık yapılan hatalar', items: hatalar.items },
      ]}
      faqs={[
        {
          q: 'Parfüm satmak için Sağlık Bakanlığı onayı gerekir mi?',
          a: 'Hayır. Türkiye\'de kozmetik ürünler önceden onaylanmaz; piyasaya arzdan önce ÜTS\'ye bildirim yapılır. Bu nedenle ambalajda veya tanıtımda "Sağlık Bakanlığı Onaylı", "TİTCK Onaylı" gibi ifadeler kullanılamaz.',
        },
        {
          q: 'Parfüm için sorumlu teknik eleman zorunlu mu?',
          a: 'Evet. Her marka bir Sorumlu Teknik Eleman istihdam etmek zorundadır. Bu görev mevzuatta sayılan meslek gruplarından biri tarafından üstlenilebilir; güncel unvan ve koşullar için TİTCK kılavuzuna bakılmalıdır.',
        },
        {
          q: 'Bu belgeleri fason üretici hazırlar mı?',
          a: 'Teknik evrakların (formül dökümü, güvenlik bilgi formları, parti analiz sertifikaları gibi) önemli bölümü üreticiden gelir; ÜTS kaydı, Sorumlu Teknik Eleman ve ürün bildirimi marka sahibinin sorumluluğundadır. PN Parfüm\'de belge ve destek kapsamı proje başında netleştirilir.',
        },
      ]}
      ilgili={[
        { href: `${PILLAR}/imalat-sartlari`, label: 'Parfüm imalatı için gerekli şartlar' },
        { href: `${PILLAR}/maliyet`, label: 'Parfüm üretim maliyeti neye göre değişir?' },
        { href: '/kurumsal/girisimcilere-ozel#sss-baslik', label: 'Girişimcilere özel mevzuat rehberi' },
      ]}
    />
  )
}
