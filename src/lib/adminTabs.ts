export const ADMIN_TABS = [
  { key: 'orders', label: 'Sipariş Yönetimi', description: 'Tüm siparişler, kargo, fatura ve etiket basımı' },
  { key: 'trendyol', label: 'Pazaryeri', description: 'Trendyol, Hepsiburada ve diğer pazaryeri siparişleri, eşitleme' },
  { key: 'customers', label: 'Müşteriler & Elçiler', description: 'Müşteri listesi, cüzdan ve bayi onayları' },
  { key: 'dealer', label: 'Bayi Yönetimi', description: 'Bayi sınıfları, iskontolar, kargo baremleri, kampanyalar ve KDV dahil maliyetler' },
  { key: 'notifications', label: 'Bildirim & SMS', description: 'SMS ve bildirim geçmişi, özel SMS gönderimi' },
  { key: 'scenarios', label: 'Senaryo Kuralları', description: 'Ücretsiz kargo barajı, komisyon ve iskonto kuralları' },
  { key: 'growth-sim', label: 'Kârlılık Simülatörü', description: 'Büyüme ve günlük satış simülasyonu' },
  { key: 'cost-calc', label: 'Maliyet Hesaplama', description: 'Koleksiyon maliyeti, fason teklifler ve B2B şişe kataloğu' },
  { key: 'coupons', label: 'Kuponlar', description: 'İndirim kuponları oluşturma ve yönetimi' },
  { key: 'bank-accounts', label: 'Banka Hesapları', description: 'Havale / EFT IBAN tanımları' },
  { key: 'integrations', label: 'Entegrasyonlar', description: 'NetGSM, SMTP ve Paraşüt bağlantıları' },
  { key: 'products', label: 'Toplu Fiyat & Ürün', description: 'Ürün kataloğu, stok, fiyat ve Excel aktarımı' },
  { key: 'ai', label: 'Yapay Zeka (AI)', description: 'Aura AI asistan ayarları ve kampanya metni' },
  { key: 'brand-advisor', label: 'Marka Danışmanı', description: 'Mevzuat, SMK ve TİTCK denetim aracı' },
  { key: 'reports', label: 'Raporlar', description: 'Ciro, satış ve performans raporları' },
  { key: 'reviews', label: 'Yorumlar & UGC', description: 'Müşteri yorum onayları' },
  { key: 'api', label: 'Pazaryeri & Bayi API', description: 'Trendyol/pazaryeri API anahtarları ve B2B API' },
  { key: 'users', label: 'Kullanıcılar & Yetkiler', description: 'Admin kullanıcı tanımlama ve sekme yetkilendirme' },
] as const

export type AdminTabKey = (typeof ADMIN_TABS)[number]['key']
