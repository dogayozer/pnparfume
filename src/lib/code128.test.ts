import test from 'node:test'
import assert from 'node:assert/strict'
import { code128BValues, code128BWidths, code128Svg, CODE128_PATTERNS } from './code128'

test('desen tablosu: 107 desen, her biri 11 modül (stop 13), 6 çubuk/boşluk (stop 7), hepsi benzersiz', () => {
  assert.equal(CODE128_PATTERNS.length, 107)
  const seen = new Set<string>()
  CODE128_PATTERNS.forEach((p, i) => {
    const sum = [...p].reduce((s, d) => s + Number(d), 0)
    assert.equal(sum, i === 106 ? 13 : 11, `desen ${i}: ${p}`)
    assert.equal(p.length, i === 106 ? 7 : 6, `desen ${i} uzunluk`)
    assert.ok(!seen.has(p), `yinelenen desen ${p}`)
    seen.add(p)
  })
})

test('Wikipedia örneği PJJ123C: başlangıç B(104), değerler, sağlama 55, stop 106', () => {
  assert.deepEqual(code128BValues('PJJ123C'), [104, 48, 42, 42, 17, 18, 19, 35, 55, 106])
})

test('tek karakter: A → [104, 33, (104+33)%103=34, 106]', () => {
  assert.deepEqual(code128BValues('A'), [104, 33, 34, 106])
})

test('geçersiz karakter (Türkçe harf, satır sonu, boş metin) hata verir', () => {
  assert.throws(() => code128BValues('Şube'))
  assert.throws(() => code128BValues('a\nb'))
  assert.throws(() => code128BValues(''))
})

test('genişlikler: toplam modül = 11*(sembol sayısı-1) + 13, bir çubukla başlar ve biter', () => {
  const values = code128BValues('7770001112223')
  const widths = code128BWidths('7770001112223')
  const total = widths.reduce((s, w) => s + w, 0)
  assert.equal(total, 11 * (values.length - 1) + 13)
  assert.equal(widths.length % 2, 1, 'çubukla başlayıp çubukla bitmeli (tek sayıda eleman)')
})

test('svg: çubuklar rect, boyutlar ve sessiz bölge, metin içermez', () => {
  const svg = code128Svg('A1', { moduleWidth: 2, height: 40 })
  assert.ok(svg.startsWith('<svg'))
  assert.ok(svg.includes('<rect'))
  assert.ok(svg.includes('height="40"'))
  const w = Number(/width="(\d+)"/.exec(svg)![1])
  const total = code128BWidths('A1').reduce((s, x) => s + x, 0)
  assert.equal(w, (total + 20) * 2, 'iki yanda 10 modül sessiz bölge')
})
