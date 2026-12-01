import crypto from 'crypto'

// Paraşüt token'larını veritabanında şifreli tutmak için AES-256-GCM.
// Anahtar: SESSION_SECRET (yoksa oturum altyapısının kullandığı PAYTR_MERCHANT_SALT) → SHA-256.
// İkisi de yoksa güvensiz bir varsayılana düşmez, hata verir.

function deriveKey(secret?: string): Buffer {
  const seed = secret ?? process.env.SESSION_SECRET ?? process.env.PAYTR_MERCHANT_SALT
  if (!seed) throw new Error('Şifreleme anahtarı tanımlı değil (SESSION_SECRET)')
  return crypto.createHash('sha256').update('pn-parasut-v1:' + seed).digest()
}

// Biçim: base64url(iv[12] | tag[16] | şifreli veri)
export function encryptSecret(plain: string, secret?: string): string {
  const iv = crypto.randomBytes(12)
  const cipher = crypto.createCipheriv('aes-256-gcm', deriveKey(secret), iv)
  const data = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString('base64url')
}

export function decryptSecret(enc: string, secret?: string): string {
  const buf = Buffer.from(enc, 'base64url')
  if (buf.length < 29) throw new Error('Şifreli veri geçersiz')
  const decipher = crypto.createDecipheriv('aes-256-gcm', deriveKey(secret), buf.subarray(0, 12))
  decipher.setAuthTag(buf.subarray(12, 28))
  return Buffer.concat([decipher.update(buf.subarray(28)), decipher.final()]).toString('utf8')
}
