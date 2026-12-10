import MakaleSayfasi, { PILLAR, SITE } from '../MakaleSayfasi'

const SLUG = 'maliyet'
const BASLIK = 'Parfüm Üretim Maliyeti Neye Göre Değişir?'

export const metadata = {
  title: 'Parfüm Üretim Maliyeti Neye Göre Değişir? | PN&Pien Parfume',
  description:
    'Kendi markanızla parfüm üretmenin maliyetini belirleyen kalemler: esans, alkol, şişe, kutu, etiket, testler ve adet. Teklif için üreticiye vermeniz gereken bilgiler.',
  alternates: { canonical: `${SITE}${PILLAR}/${SLUG}` },
  openGraph: {
    title: `${BASLIK} | PN&Pien Parfume`,
    description: 'Maliyeti belirleyen kalemler, maliyeti düşürme yolları ve teklif için hazırlanacak bilgiler.',
    url: `${SITE}${PILLAR}/${SLUG}`,
    siteName: 'PN&Pien Parfume',
    locale: 'tr_TR',
    type: 'article',
  },
}

export default function Page() {
  return (
    <MakaleSayfasi
      slug={SLUG}
      baslik={BASLIK}
      kisaCevap="Parfüm üretim maliyetini başlıca koku (esans) yoğunluğu ve hammaddesi, şişe ile kapak tipi, kutu ve etiket, test ve evrak giderleri ve sipariş adedi belirler. Herkese uyan tek bir rakam yoktur; net maliyet, briefinize göre hazırlanan teklifle ortaya çıkar."
      bolumler={[
        {
          h: 'Maliyeti belirleyen kalemler',
          items: [
            'Koku (esans): Konsantrasyon oranı ve kullanılan hammaddenin cinsi birim maliyeti doğrudan etkiler.',
            'Alkol ve karışım: Kozmetik kalitede, mevzuata uygun etil alkol kullanılır; maserasyon (dinlendirme) süresi üretim planını etkiler.',
            'Şişe ve kapak: Hazır (stok) şişe ile özel tasarım şişe arasında hem birim fiyat hem minimum adet farkı büyüktür.',
            'Kutu ve etiket: Matbaa baskısı, kâğıt ve işçilik seçimine göre değişir; zorunlu bilgilerin etikete sığması tasarımı etkiler.',
            'Sipariş adedi: Adet arttıkça birim maliyet genellikle düşer; küçük seriler daha yüksek birim maliyetle çalışır.',
          ],
        },
        {
          h: 'Üretimin dışında kalan, bütçeye eklenecek giderler',
          items: [
            'Güvenlik değerlendirmesi (CPSR) ve Ürün Bilgi Dosyası hazırlığı.',
            'Stabilite ve ambalaj uyumluluk testleri.',
            'ÜTS kayıt ve ürün bildirim ücretleri ile GS1 barkod giderleri (güncel tutarlar için ilgili kurumların tarifesine bakılmalıdır).',
            'Sorumlu Teknik Eleman giderleri.',
            'Marka tescili, tasarım ve ürün fotoğrafı gibi marka kurulum giderleri.',
            'Nakliye ve, ihracatta, gümrük giderleri.',
          ],
        },
        {
          h: 'Maliyeti düşürmenin yolları',
          items: [
            'Mevcut koku kütüphanesinden seçim yapmak, sıfırdan özel formül geliştirmeye göre hem süreyi hem maliyeti azaltır.',
            'Hazır (stok) şişe seçmek, özel tasarım şişeye göre daha düşük adetlerle başlamayı mümkün kılar.',
            'Vidalı ağızlı şişe, krimp kapamalı şişeye göre küçük seriler için daha ekonomiktir; krimp kapama ise daha yüksek sızdırmazlık ve lüks görünüm sunar.',
            'Kutu için birden fazla matbaadan teklif almak ve tasarımı baskıdan önce kesinleştirmek, düzeltme baskısı gideri çıkmasını önler.',
          ],
        },
        {
          h: 'Net teklif için üreticiye vereceğiniz bilgiler',
          items: [
            'İstediğiniz koku tarzı veya referans karakter (nota ve konsept olarak anlatmanız yeterlidir).',
            'Parfüm türü ve hacim (ör. EDP, 50 ml) ile tahmini ilk sipariş adedi.',
            'Şişe ve kutu beklentiniz: hazır mı, özel tasarım mı?',
            'Hedef lansman tarihi ve satış kanalı (yurt içi, yurt dışı, e-ticaret).',
          ],
        },
      ]}
      faqs={[
        {
          q: 'Kendi parfüm markası kurmak için ne kadar sermaye gerekir?',
          a: 'Sermaye; seçeceğiniz koku, şişe, kutu ve ilk sipariş adedine göre değişir. Sabit bir rakam yerine briefinize göre net bir teklif hazırlıyoruz; teklif için formu doldurmanız yeterli.',
        },
        {
          q: 'Düşük adetle başlayabilir miyim?',
          a: 'Hazır (stok) şişe seçeneklerinde daha düşük adetlerle başlamak mümkündür; özel tasarım şişede minimum adet daha yüksektir. Kesin rakam şişe, kutu ve formüle göre belirlenir.',
        },
        {
          q: 'Parfüm üretim maliyeti hesaplanırken en çok neye dikkat edilmeli?',
          a: 'Yalnızca birim üretim fiyatına değil, test, evrak, ambalaj ve kayıt giderlerine de bakılmalıdır. Teklif karşılaştırırken her teklifin hangi kalemleri kapsadığını yazılı olarak sorun.',
        },
      ]}
      ilgili={[
        { href: `${PILLAR}/gerekli-belgeler`, label: 'Parfüm üretimi için gerekli belgeler' },
        { href: `${PILLAR}/imalat-sartlari`, label: 'Parfüm imalatı için gerekli şartlar' },
        { href: `${PILLAR}/firma-secimi`, label: 'Fason parfüm üreticisi nasıl seçilir?' },
      ]}
    />
  )
}
