// Code 128 (küme B) barkod kodlayıcı — kargo etiketi için. Dış kütüphane/servis kullanılmaz.

// Standart Code 128 desenleri: değer 0–102 veri/kontrol, 103–105 başlangıç A/B/C, 106 bitiş.
// Her desen çubuk/boşluk genişliklerinin dizisidir (çubukla başlar); bitiş deseni 7 elemanlıdır.
export const CODE128_PATTERNS: readonly string[] = [
  '212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213',
  '221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132',
  '221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211',
  '212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313',
  '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331',
  '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111',
  '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214',
  '112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111',
  '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141',
  '214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141',
  '114131', '311141', '411131', '211412', '211214', '211232', '2331112',
]

const START_B = 104
const STOP = 106

// Metni sembol değerlerine çevirir: [başlangıç B, veri..., sağlama, bitiş]. Yalnız ASCII 32–126 desteklenir.
export function code128BValues(text: string): number[] {
  if (!text) throw new Error('Barkod metni boş')
  const values: number[] = [START_B]
  for (const ch of text) {
    const code = ch.charCodeAt(0)
    if (ch.length !== 1 || code < 32 || code > 126) throw new Error('Barkod yalnız ASCII 32–126 karakterleri destekler')
    values.push(code - 32)
  }
  let sum = START_B
  for (let i = 1; i < values.length; i++) sum += values[i] * i
  values.push(sum % 103, STOP)
  return values
}

// Çubuk/boşluk genişlikleri (modül cinsinden), çubukla başlayıp çubukla biter.
export function code128BWidths(text: string): number[] {
  return code128BValues(text).flatMap((v) => [...CODE128_PATTERNS[v]].map(Number))
}

// Yazdırılabilir SVG (iki yanda 10 modül sessiz bölge). Okunabilir metin eklenmez.
export function code128Svg(text: string, opts?: { moduleWidth?: number; height?: number }): string {
  const mw = opts?.moduleWidth ?? 2
  const height = opts?.height ?? 60
  const widths = code128BWidths(text)
  const total = widths.reduce((s, w) => s + w, 0)
  let x = 10 * mw
  const bars: string[] = []
  widths.forEach((w, i) => {
    if (i % 2 === 0) bars.push(`<rect x="${x}" y="0" width="${w * mw}" height="${height}" fill="#000"/>`)
    x += w * mw
  })
  const width = (total + 20) * mw
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges">${bars.join('')}</svg>`
}
