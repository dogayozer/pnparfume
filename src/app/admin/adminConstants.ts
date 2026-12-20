export const PAYTR_URL = 'https://www.paytr.com/magaza/kullanici-girisi'

export const CARGO_COMPANIES = [
  'Yurtiçi Kargo',
  'Aras Kargo',
  'MNG Kargo',
  'Sürat Kargo',
  'PTT Kargo',
  'HepsiJet',
  'Trendyol Express',
  'Kolay Gelsin',
  'Özel Kurye / Diğer',
]

// Sistem Versiyon ve Değişiklik Günlüğü (Changelog)
export const SYSTEM_VERSION = 'v2.9.0'
export const SYSTEM_BUILD_DATE = '2026.08.20'

export const CHANGELOG = [
  {
    version: 'v2.9.0',
    code: 'EXPANSION-20260820-A',
    date: '20.08.2026',
    type: 'Yeni Özellik & Büyüme (Major)',
    badgeColor: 'bg-amber-50 text-amber-700 border-amber-200',
    title: "5'li Discovery Set (Keşif Kutusu) & Fotoğraflı UGC Yorum Motoru",
    changes: [
      "5'li Discovery Set (Keşif Kutusu) Stüdyosu: Müşterinin 338 parfüm arasından 5 adet 10ml seçip avantajlı tek paket olarak alabileceği interaktif kutu seçici (/mix/discovery-set) yayına alındı.",
      "Hızlı Hazır Paketler: En Çok Satan 5 İmza, Karizmatik & Ofis, Gece Cazibesi ve Çiçeksi Zarafet paketleri tek tıkla sepete eklenebilir.",
      "%100 Cashback Garantisi: Keşif kutusu alan müşteriye tam boy parfümde geçerli kutu bedeli kadar VIP hediye çeki tanımlanır.",
      "UGC & Fotoğraflı Müşteri Yorumları: Ürün detay sayfalarında 1-5 yıldız puanlama, doğrulanmış alıcı yorumları ve deneyim paylaşım modülü.",
      "Admin Yorum Moderasyon Merkezi: Admin panelinde gelen yorumları tek tıkla onaylama, yayından kaldırma ve silme ekranı eklendi."
    ]
  },
  {
    version: 'v2.8.0',
    code: 'CRITICAL-AUDIT-20260820-A',
    date: '20.08.2026',
    type: 'Güvenlik & Bütünlük (Major)',
    badgeColor: 'bg-rose-50 text-rose-700 border-rose-200',
    title: 'Kritik Güvenlik, Idempotency, Stok & Performans Paketi',
    changes: [
      'PayTR Callback Idempotency: Mükerrer webhook bildirimlerinde çift SMS ve çift komisyon tetiklenmesi engellendi.',
      'Atomik Stok Düşümü: Ödeme onaylandığında DB transaction içinde yarış durumu (race condition) korumalı stok eksiltme eklendi.',
      'OrderItem Modeli & Senkronizasyon: Sipariş kalemleri ilişkisel modele bağlanarak iade ve stok takibi güçlendirildi.',
      'Admin Brute-Force Koruması: IP bazlı 5 hatalı deneme sonrası 15 dakikalık akıllı kilit mekanizması getirildi.',
      'Cart-Sync Debounce: Sepet senkronizasyonuna 1.5 sn gecikme eklenerek Neon DB compute kota tüketimi %80 düşürüldü.',
      'Aura AI İstismar & Maliyet Koruması: /api/chat endpointine rate limit, sunucu taraflı kupon tavanı ve 24 saatlik süre sınırı eklendi.',
      'Dinamik Komisyon: %15 affiliate komisyonu ScenarioRule (AFFILIATE_COMMISSION_RATE) üzerinden dinamik hale getirildi.',
      'İade/İptal Komisyon Geri Alımı: İptal veya iadelerde elçiye ödenen komisyonun cüzdandan güvenle düşülmesi sağlandı.'
    ]
  },
  {
    version: 'v2.7.0',
    code: 'MAJOR-20260820-E',
    date: '20.08.2026',
    type: 'Büyük Değişim (Major)',
    badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    title: 'Admin Tekil Ürün & Stok/Görsel Yönetim Paneli',
    changes: [
      'Admin panelinde tek tek yeni parfüm ekleme (SKU, isim, koku piramidi, kalıcılık/yayılım puanları, mood/tarz etiketleri, fiyat, stok ve görsel).',
      'Mevcut parfümleri tek tıkla düzenleme, aktif/pasif satış durumu değiştirme ve güvenli silme özelliği.',
      'Canlı ürün arama, cinsiyet ve yayın durumuna göre filtreleme kataloğu.',
      'Toplu Fiyat Güncelleme motoru ve Excel Toplu Aktarım araçlarının alt sekmeler halinde birleştirilmesi.'
    ]
  },
  {
    version: 'v2.6.0',
    code: 'MAJOR-20260820-D',
    date: '20.08.2026',
    type: 'Büyük Değişim (Major)',
    badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    title: 'Otomatik Kargo & Sipariş WhatsApp/SMS Bildirim Motoru & Elçi Hakedişi',
    changes: [
      'Netgsm ve SMS/WhatsApp Gateway entegrasyonu ile otomatik bildirim motoru (notificationEngine) kuruldu.',
      'Sipariş oluşturulduğunda / PayTR ile ödendiğinde otomatik "Sipariş Alındı" SMS bildirimi.',
      'Sipariş kargoya verildiğinde kargo firması ve takip linki içeren otomatik "Kargoya Verildi" SMS bildirimi.',
      'Sipariş teslim edildiğinde "Teslim Edildi" VIP kupon bildirimi ve Elçiye anında komisyon bakiye aktarımı bildirimi.',
      'Admin panelinde canlı SMS/WhatsApp logları, iletim durumu ve tek tıkla test SMS gönderim merkezi eklendi.',
      'Müşteri profilinde Marka Elçisi & Kazanç Paneli ve cüzdan bakiyesini alışveriş kuponuna dönüştürme özelliği eklendi.'
    ]
  },
  {
    version: 'v2.5.0',
    code: 'MAJOR-20260820-A',
    date: '20.08.2026',
    type: 'Büyük Değişim (Major)',
    badgeColor: 'bg-rose-50 text-rose-700 border-rose-200',
    title: 'Admin Güvenlik & Versiyon Takip Sistemi',
    changes: [
      'Admin girişinde şifre gizle/göster (göz ikonu) ve "Beni Hatırla" kalıcı oturum özelliği eklendi.',
      'Admin kendi kullanıcı adı ve şifresini yönetebilme / değiştirebilme paneli (AdminUser DB modeli) eklendi.',
      'Sistem sürüm ve küçük/büyük değişim kodlarının takip edildiği interaktif Versiyon Günlüğü (Changelog) oluşturuldu.'
    ]
  },
  {
    version: 'v2.4.2',
    code: 'MINOR-20260820-B',
    date: '20.08.2026',
    type: 'Özellik (Minor)',
    badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    title: 'Müşteriler & Marka Elçileri Yönetimi',
    changes: [
      'Hesap adı soyadı, telefon, e-posta, sisteme son giriş tarihi takibi.',
      'Canlı sepet doluluk ve terk edilmiş sepet tespiti (ürünler, adetler, sepet tutarı).',
      'Müşteriye tek tıkla sepet hatırlatması veya destek içeren doğrudan WhatsApp mesajı açma butonu.',
      'Influencer marka elçisi komisyon cüzdanı ve B2B tester hak ediş kotası düzenleme paneli.'
    ]
  },
  {
    version: 'v2.4.0',
    code: 'MAJOR-20260820-C',
    date: '20.08.2026',
    type: 'Büyük Değişim (Major)',
    badgeColor: 'bg-purple-50 text-purple-700 border-purple-200',
    title: 'Sipariş Yönetimi & Lojistik Takip Modülü',
    changes: [
      'Tüm siparişlerin listelendiği, filtrelendiği ve arandığı yeni Sipariş Yönetimi sekmesi.',
      'Kargo firması seçimi ve Kargo Takip Kodu tanımlama penceresi.',
      'Sipariş durumu akışı: İşleme Al (Hazırlanıyor), Kargoya Verildi, Teslim Edildi, İptal.',
      'Müşteri profilinde kargo firması ve takip numarasının anlık gösterimi.'
    ]
  },
  {
    version: 'v2.3.5',
    code: 'PATCH-20260819-A',
    date: '19.08.2026',
    type: 'Geliştirme / Düzeltme (Patch)',
    badgeColor: 'bg-blue-50 text-blue-700 border-blue-200',
    title: 'Görsel Dağıtım & Sepet Kampanya Optimizasyonu',
    changes: [
      'kasaptanetyiyelim.com/pnio görsel kaynağı için SSL uyumlu HTTPS Proxy API rotası geliştirildi.',
      'Çok satanlar ve katalog ürünleri yeni yüksek kaliteli parfüm görselleriyle dinamik eşleştirildi.',
      'Sepet VIP hoşgeldin indirim sayacı 10 dakikaya (600s) ayarlandı.'
    ]
  },
  {
    version: 'v2.3.0',
    code: 'MAJOR-20260818-A',
    date: '18.08.2026',
    type: 'Büyük Değişim (Major)',
    badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    title: 'PayTR Canlı Sanal POS & Müşteri Adres Yönetimi',
    changes: [
      'PayTR HMAC-SHA256 token imzalama algoritması canlı API standartlarına göre optimize edildi.',
      'Müşteri profil sayfasında teslimat adresi güncelleme ve aktif sipariş adresi düzenleme özelliği eklendi.',
      'Dinamik Navbar kullanıcı oturum durumu entegre edildi.'
    ]
  },
  {
    version: 'v2.2.0',
    code: 'MINOR-20260817-A',
    date: '17.08.2026',
    type: 'Özellik (Minor)',
    badgeColor: 'bg-amber-50 text-amber-700 border-amber-200',
    title: 'Excel Toplu Ürün Aktarımı & Toplu Fiyatlandırma',
    changes: [
      'Chunking algoritması ile binlerce ürünün Excel dosyalarından sisteme tek tıkla aktarımı.',
      'Pazaryerleri ve ana site için tek tıkla % Zam / % İndirim toplu fiyat güncelleme motoru.'
    ]
  },
  {
    version: 'v2.1.0',
    code: 'MINOR-20260816-A',
    date: '16.08.2026',
    type: 'Özellik (Minor)',
    badgeColor: 'bg-cyan-50 text-cyan-700 border-cyan-200',
    title: 'Pazaryeri & Bayi API Entegrasyonları',
    changes: [
      'Trendyol ve Hepsiburada mağaza satıcı API anahtarları yönetimi.',
      'Pazaryeri sipariş senkronizasyonu ve kargo takip numarası eşleme.'
    ]
  },
  {
    version: 'v2.0.0',
    code: 'MAJOR-20260815-A',
    date: '15.08.2026',
    type: 'Büyük Değişim (Major)',
    badgeColor: 'bg-slate-50 text-slate-700 border-slate-200',
    title: 'PN Parfüm Core Platformu & Nöropazarlama Mimarisi',
    changes: [
      'Next.js 16 App Router & PostgreSQL Neon DB tam entegrasyonu.',
      'Yapay Zeka Koku Asistanı (Aura) & Koku Piramidi algoritması.',
      'Dinamik Senaryo Kuralları ve arkadaş kargo birleştirme mimarisi.'
    ]
  }
]
