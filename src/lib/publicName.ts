// Eski seo_name kayıtlarının bir kısmı "For Man 001 <orijinal parfüm adı>" biçiminde.
// Marka güvenliği: bu adlar müşteriye de arama motoruna da gösterilmez, yerine PN kodu kullanılır.
export function publicName(seoName: string | null | undefined): string | null {
  return !seoName || /^\s*for\s+(man|men|women|woman|unisex)\b/i.test(seoName) ? null : seoName
}
