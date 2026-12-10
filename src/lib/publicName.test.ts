import test from 'node:test'
import assert from 'node:assert/strict'
import { publicName } from './publicName'

test('publicName: ilham alınan orijinal adı taşıyan eski adlar gizlenir', () => {
  assert.equal(publicName('For Man 001 ACQUA GIO Çiçeksi Ferah'), null)
  assert.equal(publicName('For Women 176 THRILL FOR WOMEN Çiçeksi'), null)
  assert.equal(publicName('FOR MAN 138 KOKU ERKEK'), null)
})

test('publicName: kendi adlarımız olduğu gibi kalır', () => {
  assert.equal(publicName('Pien Creative CS-E-ARO-01'), 'Pien Creative CS-E-ARO-01')
  assert.equal(publicName('PN W 181'), 'PN W 181')
  assert.equal(publicName(null), null)
})
