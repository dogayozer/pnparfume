import MakaleSayfasi, { mevzuat, PILLAR, SITE } from '../MakaleSayfasi'

const SLUG = 'firma-secimi'
const BASLIK = 'Fason Parfüm Üreticisi Nasıl Seçilir?'

export const metadata = {
  title: 'Fason Parfüm Üreticisi Nasıl Seçilir? | PN&Pien Parfume',
  description:
    'Fason parfüm üretimi yapan firmaları karşılaştırırken bakılacak kriterler: GMP, Ar-Ge, minimum adet, teknik evrak ve sözleşme. Görüşmede sorulacak sorular.',
  alternates: { canonical: `${SITE}${PILLAR}/${SLUG}` },
  openGraph: {
    title: `${BASLIK} | PN&Pien Parfume`,
    description: 'Fason üretici seçerken kontrol listesi ve görüşmede sorulacak sorular.',
    url: `${SITE}${PILLAR}/${SLUG}`,
    siteName: 'PN&Pien Parfume',
    locale: 'tr_TR',
    type: 'article',
  },
}

const kriterler = mevzuat('Fason üretim ve tedarik sürecinde')
const tesis = kriterler.bolumler.find((b) => b.h.startsWith('1.'))!
const sozlesme = kriterler.bolumler.find((b) => b.h.startsWith('4.'))!

export default function Page() {
  return (
    <MakaleSayfasi
      slug={SLUG}
      baslik={BASLIK}
      mevzuatNotu
      kisaCevap="Fason parfüm üreticisi seçerken dört şeye bakın: tesisin GMP uygunluğunu yerinde doğrulanabilir olması, formülasyon ve Ar-Ge desteği, bütçenizi kilitlemeyen gerçekçi minimum adet ve görüşme aşamasında teknik evrakları sunabilmesi. Sözleşmede formül mülkiyeti ve gizlilik açıkça yazılmalıdır."
      bolumler={[
        { h: 'Üretici ve tesis seçiminde kriterler', items: tesis.items },
        { h: 'Sözleşme ve hukuki güvenceler', items: sozlesme.items },
        {
          h: 'Görüşmede sorulacak sorular',
          items: [
            'Tesisi yerinde görebilir miyim? Hangi kayıtları (temizlik, parti, tank) inceleyebilirim?',
            'Hazır koku kütüphanesinden mi çalışıyorsunuz, yoksa markaya özel formül de geliştiriyor musunuz?',
            'Minimum sipariş adediniz şişe ve formüle göre nasıl değişiyor?',
            'Numune süreci nasıl işliyor ve kaç revizyon hakkı var?',
            'Teklif hangi kalemleri kapsıyor, hangileri dışarıda kalıyor?',
            'Formülün mülkiyeti kimde? Başka bir üreticiye geçersem formülü alabilir miyim?',
          ],
        },
        {
          h: 'PN Parfüm nasıl çalışıyor?',
          items: [
            '2002\'den beri parfüm üretiyoruz; üretim Silivri/İstanbul\'daki tesisimizde yapılıyor.',
            'Koku seçimi, numune, şişe-kutu-etiket yönlendirmesi ve üretim tek ekipten yürüyor.',
            'Süreç gizlilik sözleşmesi (NDA) ile başlıyor; formülünüz ve marka bilgileriniz üçüncü taraflarla paylaşılmıyor.',
          ],
        },
      ]}
      faqs={[
        {
          q: 'İyi bir fason parfüm üreticisi nasıl anlaşılır?',
          a: 'Tesisini ve kayıtlarını yerinde göstermesinden, görüşme aşamasında teknik evrakları sunabilmesinden, minimum adedi ve teklif kalemlerini açıkça söylemesinden ve sözleşmede formül mülkiyetini yazılı vermesinden.',
        },
        {
          q: 'Üreticiyi yerinde görmek gerekir mi?',
          a: 'Önerilir. Sertifika beyanına güvenmek yerine tesis adresi, tank kapasiteleri, hijyen ve temizlik kayıtları ile parti serbest bırakma süreçlerinin yerinde doğrulanması tavsiye edilir.',
        },
        {
          q: 'Formülümü başka bir üreticiye taşıyabilir miyim?',
          a: 'Bu, sözleşmeye bağlıdır. Formül mülkiyeti ve başka tesise taşıma hakkı sözleşmede açıkça yazılmalıdır; PN Parfüm\'de bu koşullar projeye göre yazılı olarak belirlenir.',
        },
      ]}
      ilgili={[
        { href: `${PILLAR}/imalat-sartlari`, label: 'Parfüm imalatı için gerekli şartlar' },
        { href: `${PILLAR}/gerekli-belgeler`, label: 'Parfüm üretimi için gerekli belgeler' },
        { href: `${PILLAR}/maliyet`, label: 'Parfüm üretim maliyeti neye göre değişir?' },
      ]}
    />
  )
}
