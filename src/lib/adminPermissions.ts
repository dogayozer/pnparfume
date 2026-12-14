import { prisma } from '@/lib/prisma'

export const ADMIN_TABS = [
  { key: 'orders', label: 'Sipariş Yönetimi', description: 'Tüm siparişler, kargo, fatura ve etiket basımı' },
  { key: 'trendyol', label: 'Pazaryeri', description: 'Trendyol ve pazaryeri siparişleri, eşitleme, işleme alma' },
  { key: 'customers', label: 'Müşteriler & Elçiler', description: 'Müşteri listesi, cüzdan ve bayi onayları' },
  { key: 'notifications', label: 'Bildirim & SMS', description: 'SMS ve bildirim geçmişi, özel SMS gönderimi' },
  { key: 'scenarios', label: 'Senaryo Kuralları', description: 'Ücretsiz kargo barajı, komisyon ve iskonto kuralları' },
  { key: 'growth-sim', label: 'Kârlılık Simülatörü', description: 'Büyüme ve günlük satış simülasyonu' },
  { key: 'cost-calc', label: 'Maliyet Hesaplama', description: 'Koleksiyon bazlı üretim maliyeti ve e-ticaret kâr analizi' },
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

const PERMS_KEY = 'ADMIN_USER_PERMISSIONS'

// Record<userId, string[] | null> — null veya ['*'] => tüm sekmelere tam yetki (Süper Admin)
export type PermissionsMap = Record<string, string[] | null>

export async function getAllUserPermissions(): Promise<PermissionsMap> {
  const row = await prisma.scenarioRule.findUnique({ where: { rule_key: PERMS_KEY } })
  if (!row?.description) return {}
  try {
    const parsed = JSON.parse(row.description)
    return parsed && typeof parsed === 'object' ? (parsed as PermissionsMap) : {}
  } catch {
    return {}
  }
}

export async function getUserAllowedTabs(userId: string): Promise<string[] | null> {
  const map = await getAllUserPermissions()
  if (!(userId in map)) return null // Kaydı olmayan mevcut adminler tam yetkili kalır
  const val = map[userId]
  if (!Array.isArray(val) || val.includes('*')) return null
  return val
}

export async function saveUserAllowedTabs(userId: string, allowedTabs: string[] | null): Promise<PermissionsMap> {
  const map = await getAllUserPermissions()
  map[userId] = allowedTabs
  await prisma.scenarioRule.upsert({
    where: { rule_key: PERMS_KEY },
    update: { description: JSON.stringify(map), is_active: true },
    create: { rule_key: PERMS_KEY, rule_value: 1, description: JSON.stringify(map), is_active: true },
  })
  return map
}

export async function deleteUserPermissions(userId: string): Promise<void> {
  const map = await getAllUserPermissions()
  if (userId in map) {
    delete map[userId]
    await prisma.scenarioRule.upsert({
      where: { rule_key: PERMS_KEY },
      update: { description: JSON.stringify(map) },
      create: { rule_key: PERMS_KEY, rule_value: 1, description: JSON.stringify(map), is_active: true },
    })
  }
}
