import test from 'node:test'
import assert from 'node:assert/strict'
import { dealerCatalogAccess } from './dealerCatalog'

const dealer = async (id: string) => id === 'bayi'

test('oturumsuz istek reddedilir', async () => {
  assert.deepEqual(await dealerCatalogAccess(null, 'tr', dealer), { status: 401 })
})

test('bayi olmayan (ya da bayiliği kaldırılan) indiremez', async () => {
  assert.deepEqual(await dealerCatalogAccess({ id: 'uye' }, 'tr', dealer), { status: 403 })
})

test('dil yalnız tr ya da en olabilir; başka değer dosya yoluna giremez', async () => {
  for (const lang of [null, 'de', '../x']) {
    assert.deepEqual(await dealerCatalogAccess({ id: 'bayi' }, lang, dealer), { status: 400 })
  }
})

test('bayi istediği dildeki kataloğu alır', async () => {
  assert.deepEqual(await dealerCatalogAccess({ id: 'bayi' }, 'en', dealer), { status: 200, lang: 'en' })
})
