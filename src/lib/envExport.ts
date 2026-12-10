// Sahibin kendi uygulaması için .env metni. Yalnız aşağıdaki adlar yazılır; diğer ortam değişkenleri asla.
const PARASUT_KEYS = ['PARASUT_CLIENT_ID', 'PARASUT_CLIENT_SECRET', 'PARASUT_COMPANY_ID', 'PARASUT_USERNAME', 'PARASUT_PASSWORD']

// Tek tırnak içinde değer olduğu gibi okunur; değerde tek tırnak varsa çift tırnak kullanılır.
const quote = (v: string) => (!v ? '' : v.includes("'") ? `"${v}"` : `'${v}'`)

export function buildAppEnv(env: Record<string, string | undefined>, baseUrl: string): string {
  return [
    '# Gizli dosya: paylaşmayın, git’e eklemeyin.',
    ...PARASUT_KEYS.map((k) => `${k}=${quote(env[k] ?? '')}`),
    '',
    `PN_API_BASE_URL=${quote(baseUrl)}`,
    '# Anahtar yalnız oluşturulurken gösterilir; panelden oluşturup buraya yapıştırın.',
    'PN_API_KEY=',
    '',
  ].join('\n')
}
