import test from 'node:test'
import assert from 'node:assert/strict'
import { encryptSecret, decryptSecret } from './parasutCrypto'

test('şifrele → çöz aynı metni verir', () => {
  const enc = encryptSecret('refresh-token-123', 'anahtar-A')
  assert.notEqual(enc, 'refresh-token-123')
  assert.equal(decryptSecret(enc, 'anahtar-A'), 'refresh-token-123')
})

test('farklı anahtarla çözmek hata verir', () => {
  const enc = encryptSecret('gizli', 'anahtar-A')
  assert.throws(() => decryptSecret(enc, 'anahtar-B'))
})

test('aynı metin her seferinde farklı şifre metni üretir (rastgele IV)', () => {
  assert.notEqual(encryptSecret('x', 'k'), encryptSecret('x', 'k'))
})

test('bozulmuş veri hata verir', () => {
  const enc = encryptSecret('gizli', 'k')
  assert.throws(() => decryptSecret(enc.slice(0, -4) + 'AAAA', 'k'))
  assert.throws(() => decryptSecret('çöp', 'k'))
})

test('anahtar yoksa (env boş) hata verir, güvensiz varsayılan kullanılmaz', () => {
  const s = process.env.SESSION_SECRET, p = process.env.PAYTR_MERCHANT_SALT
  delete process.env.SESSION_SECRET
  delete process.env.PAYTR_MERCHANT_SALT
  try {
    assert.throws(() => encryptSecret('x'))
  } finally {
    if (s !== undefined) process.env.SESSION_SECRET = s
    if (p !== undefined) process.env.PAYTR_MERCHANT_SALT = p
  }
})
