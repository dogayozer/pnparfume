import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAIModel } from '@/lib/ai-gateway'
import { generateObject } from 'ai'
import { z } from 'zod'
import { checkRateLimit, getClientIp } from '@/lib/rateLimit'

export const maxDuration = 30

// Maliyet kuralı: web araması YOK, en fazla 1 LLM çağrısı. Önce kendi kataloğumuzda
// (sıfır maliyetli metin eşleştirmesi) arıyoruz; eşleşme varsa müşteriye önce
// "PN {kod} bu mu?" diye onay soruyoruz (telif kuralı: marka adı asla müşteriye
// gösterilmez, sadece kendi kodumuz), eşleşme yoksa TEK bir generateObject çağrısıyla
// niyet/nota çıkarıp yine kendi kataloğumuza karşı skorluyoruz. Bu tek LLM çağrısı,
// yazım hatalarını/marka adını farklı dilde tanımayı da üstleniyor (aşağıya bakın) —
// ayrı bir "yazım kontrolü" adımı veya web araması YOK.

// Dile duyarlı şablonlar — SADECE bu LLM çağrısının kapsadığı cevaplar için (site
// geneli çeviri projesi ayrı/daha büyük bir iş, kapsam dışı). Fast-path (LLM'siz)
// yanıtlar şimdilik Türkçe kalıyor çünkü orada dil algılayacak bir LLM çağrısı yok.
const TEMPLATES: Record<string, { didYouMean: (sku: string) => string, notFound: string, results: (summary: string) => string, confirmed: string }> = {
  tr: {
    didYouMean: (sku) => `Bahsettiğiniz koku ${sku} olabilir mi?`,
    notFound: "Maalesef tarif ettiğiniz özelliklerde tam bir benzerlik bulamadım. Katalog sayfamızdan tüm ürünleri inceleyebilirsiniz.",
    results: (s) => `"${s}" arayanlar için kütüphanemizden önerdiklerimiz:`,
    confirmed: `Kütüphanemizdeki en yakın koku(lar):`
  },
  en: {
    didYouMean: (sku) => `Could you mean ${sku}?`,
    notFound: "We couldn't find a close match for that. Feel free to browse our full catalog.",
    results: (s) => `Our picks from the library for "${s}":`,
    confirmed: `Our closest match(es) from the library:`
  },
  ru: {
    didYouMean: (sku) => `Возможно, вы имеете в виду ${sku}?`,
    notFound: "К сожалению, точного совпадения не нашлось. Посмотрите весь каталог.",
    results: (s) => `Наши рекомендации из библиотеки для «${s}»:`,
    confirmed: `Наш самый близкий вариант из библиотеки:`
  },
  ar: {
    didYouMean: (sku) => `هل تقصد ${sku}؟`,
    notFound: "للأسف لم نجد تطابقًا دقيقًا. يمكنك تصفح الكتالوج الكامل.",
    results: (s) => `توصياتنا من مكتبتنا لـ "${s}":`,
    confirmed: `أقرب توصياتنا من المكتبة:`
  }
}
const getTemplate = (lang?: string) => TEMPLATES[lang || 'tr'] || TEMPLATES.tr

export async function POST(req: Request) {
  try {
    // Güvenlik: bu route LLM çağrısı yapabiliyor (maliyetli) — önceden hiç
    // limiti yoktu. IP başına dakikada 15 istek (chat/route.ts'teki limitle
    // aynı büyüklük mertebesi).
    if (!checkRateLimit(getClientIp(req), 15, 60 * 1000)) {
      return NextResponse.json({ error: 'Çok fazla istek gönderildi, lütfen biraz sonra tekrar deneyin.' }, { status: 429 })
    }

    const body = await req.json()
    const { messages, lang, confirmedSku } = body

    if (!messages || messages.length === 0) {
      return NextResponse.json({ text: "Mesaj bulunamadı." })
    }

    const lastUserMessage = messages[messages.length - 1].content

    const allProducts = await prisma.product.findMany({
      where: { publish_status: { not: 'DRAFT' } },
      select: {
        sku: true,
        original_name: true,
        gender: true,
        fragrance_family: true,
        top_notes: true,
        heart_notes: true,
        base_notes: true,
        mood_tag: true,
        persona_tag: true,
        season_tag: true,
        time_of_day_tag: true,
        occasion_tag: true,
        base_cost: true,
        marketplaceListings: { where: { platform: 'trendyol' }, select: { images: true, price: true } }
      }
    })

    // Müşteriye giden ürün nesnesinden original_name (gerçek marka adı) HER ZAMAN
    // çıkarılır — telif kuralı: bu alan sadece sunucu tarafı eşleştirme için var,
    // ağ isteğinde bile (devtools) müşteriye görünmemeli. Gerçek fotoğraf/fiyat
    // varsa o kullanılır; yoksa ürünle alakasız bir görsel/uydurma fiyat yerine
    // image: null (ChatWidget zarifçe gösterir) ve base_cost'a düşülür.
    const toClientProduct = (p: (typeof allProducts)[number]) => {
      const listing = p.marketplaceListings?.[0]
      return {
        sku: p.sku,
        gender: p.gender,
        fragrance_family: p.fragrance_family,
        top_notes: p.top_notes,
        heart_notes: p.heart_notes,
        base_notes: p.base_notes,
        mood_tag: p.mood_tag,
        price: listing?.price || p.base_cost || 850,
        image: listing?.images?.[0] || null
      }
    }

    // Kataloğumuzda gündelik İngilizce/Türkçe konuşmada sık geçen, tek kelimelik
    // isimler var (BLUE, BOSS, WISH, BLACK, ESCAPE, ADDICT, BELIEVE, ROMA, SOIR,
    // AURA...) — bunlar HAM METİN üzerinde substring eşleşmesinde sürekli yanlış
    // pozitif üretiyor (örn. "that popular blue bottle" -> "BLUE" ile eşleşir).
    // Bu yüzden serbest metin taramasında (fast path) hariç tutuluyorlar; ama LLM
    // zaten "brand" olarak bu ismi çıkardıysa (çok daha isabetli bir sinyal) yine
    // de eşleştirmeye izin veriliyor — allowAmbiguous parametresiyle. Kataloğa
    // yeni ürün eklendikçe bu liste gözden geçirilmeli.
    const AMBIGUOUS_NAMES = new Set(['BLUE', 'BOSS', 'WISH', 'BLACK', 'ESCAPE', 'ADDICT', 'BELIEVE', 'ROMA', 'SOIR', 'BRUT', 'ENVY', 'AURA', 'CHROME'])

    const findBrandMatches = (needle: string, allowAmbiguous = false) => {
      const needleLower = needle.toLowerCase()
      // original_name en az 4 karakter olmalı — yoksa "GO", "PI", "ZEN" gibi kısa
      // isimler her mesajda ("gourmand", "logo", "zen" içeren her cümle) yanlış
      // pozitif eşleşme üretiyor.
      return allProducts.filter(p => p.original_name && p.original_name.length >= 4 &&
        (allowAmbiguous || !AMBIGUOUS_NAMES.has(p.original_name.toUpperCase())) &&
        (needleLower.includes(p.original_name.toLowerCase()) || p.original_name.toLowerCase().includes(needleLower)))
    }

    // Bağlamı geniş tutmak için: kataloğumuzda erkek/kadın versiyonları FARKLI
    // isimlerle kayıtlı olabiliyor (örn. kadın "ARMANI YOU" iken erkek karşılığı
    // "STRONGER WITH YOU" — ikisi de gerçek dünyada aynı "you" hattına ait ama
    // original_name'de ortak kelime dışında bağ yok). Türkçe konuşan kullanıcılar
    // markayı/isimi genelde eksik/farklı ifade ediyor, bu yüzden tek taraflı
    // (sadece bulunan tam eşleşmeyi) varsaymak yerine — sorgudaki anlamlı bir
    // kelimeyi paylaşan BAŞKA ürünler varsa bunları da "bunlardan biri mi?"
    // seçeneği olarak sunuyoruz, tek taraflı Evet/Hayır'a zorlamıyoruz.
    const STOPWORDS = new Set(['for', 'with', 'and', 'the', 'de', 'da', 've', 'ile', 'bir', 'pour', 'du', 'la', 'le', 'of', 'by', 'pas'])
    const tokenize = (s: string) => Array.from(new Set((s.toLowerCase().match(/[a-zçğıöşü0-9]+/g) || []).filter(t => t.length >= 3 && !STOPWORDS.has(t))))

    // Kelime sıklığı (kaç farklı üründe geçiyor) — "armani" gibi markalarda çok
    // ürüne yayılan genel bir kelime, "you" gibi tek bir hatta özgü nadir bir
    // kelimeye göre çok daha ZAYIF bir sinyal. Paylaşılan kelimeyi seçerken en
    // NADİR ortak kelimeyi esas alıyoruz — aksi halde "armani" gibi kelimeler
    // kataloğun yarısını "kardeş ürün" gibi gösterip alakasız önerilere yol açar.
    const tokenDocFreq = new Map<string, number>()
    for (const p of allProducts) {
      if (!p.original_name) continue
      for (const tok of tokenize(p.original_name)) {
        tokenDocFreq.set(tok, (tokenDocFreq.get(tok) || 0) + 1)
      }
    }

    const findSiblingMatches = (primarySku: string, needleTokens: string[]) => {
      if (needleTokens.length === 0) return []
      const scored = allProducts
        .filter(p => p.sku !== primarySku && p.original_name && p.original_name.length >= 4)
        .map(p => {
          const nameLower = p.original_name!.toLowerCase()
          const sharedTokens = needleTokens.filter(tok => new RegExp(`\\b${tok}\\b`).test(nameLower))
          if (sharedTokens.length === 0) return null
          const rarestFreq = Math.min(...sharedTokens.map(tok => tokenDocFreq.get(tok) || 99))
          return { product: p, rarestFreq }
        })
        .filter((x): x is { product: (typeof allProducts)[number], rarestFreq: number } => x !== null)
        // Bir markanın ürün sayısı arttıkça o marka adı daha az ayırt edici hale
        // gelir — bu yüzden 4'ten fazla üründe geçen kelimeler (ör. yaygın marka
        // adları) "kardeş ürün" sinyali olarak sayılmıyor, çok fazla alakasız
        // öneriye yol açmasın diye.
        .filter(x => x.rarestFreq <= 4)
        .sort((a, b) => a.rarestFreq - b.rarestFreq)
      return scored.map(x => x.product)
    }

    // Aynı kokunun farklı serilerdeki ürünleri (PN, Pien, Pien Intense, Pien LUX) original_name
    // ("MARKA MODEL") değerinin aynı olmasıyla gruplanır. original_name müşteriye ASLA dönmez.
    const seriesRank = (sku: string) => /^pien intense/i.test(sku) ? 2 : /^pien lux/i.test(sku) ? 3 : /^pien\s/i.test(sku) ? 1 : sku.startsWith('CS-') ? 4 : 0
    const byRank = (a: { sku: string }, b: { sku: string }) => seriesRank(a.sku) - seriesRank(b.sku)
    const sameScent = (p: (typeof allProducts)[number]) => {
      const key = p.original_name!.trim().toLowerCase()
      // Aynı ad + aynı cinsiyet: erkek/kadın versiyonları ayrı kokulardır, karıştırılmaz.
      return allProducts.filter(q => q.original_name && q.original_name.trim().toLowerCase() === key && q.gender === p.gender).sort(byRank)
    }
    // Kardeş adaylar: farklı koku (farklı original_name) olmalı, aynı kokunun seri karşılıkları değil.
    const pickDistinctSiblings = (top: (typeof allProducts)[number], sibs: (typeof allProducts)[number][]) => {
      const seen = new Set([top.original_name!.trim().toLowerCase()])
      const out: (typeof allProducts)[number][] = []
      for (const s of sibs) {
        const k = s.original_name!.trim().toLowerCase()
        if (seen.has(k)) continue
        seen.add(k)
        out.push(sameScent(s)[0])
        if (out.length === 2) break
      }
      return out
    }
    // Müşteriye gösterilen kod: standart ürünler "PN M 12", Pien/Creative ürünler kendi adıyla.
    const displayCode = (sku: string) => seriesRank(sku) === 0 ? `PN ${sku}` : sku
    const seriesNote = (sku: string) => {
      const r = seriesRank(sku)
      if (r === 2) return 'Pien Intense serisi: aynı kokunun daha yoğun yorumu.'
      if (r === 3) return 'Pien LUX serisi: esans oranı yüksek, lüks seri.'
      if (r === 1) return 'Pien serisi: PN ile aynı koku, Pien şişe ve kutu tasarımıyla.'
      if (r === 4) return 'Creative özel seri.'
      return 'PN serisi: standart koleksiyon.'
    }
    const usable = (s: string | null | undefined) => (s && !/gizli/i.test(s) ? s : null)
    const buildScentProfile = (group: (typeof allProducts)[number][]) => {
      const main = group[0]
      const lines: string[] = ['Bu koku için kütüphanemizdeki profil:']
      const notes = [
        usable(main.top_notes) && `Üst notalar: ${main.top_notes}`,
        usable(main.heart_notes) && `Orta notalar: ${main.heart_notes}`,
        usable(main.base_notes) && `Alt notalar: ${main.base_notes}`
      ].filter(Boolean)
      if (notes.length) lines.push(notes.join('\n'))
      const mood = [usable(main.mood_tag), usable(main.persona_tag)].filter(Boolean).join(', ')
      if (mood) lines.push(`Duygu / karakter: ${mood}`)
      const use = [usable(main.season_tag), usable(main.time_of_day_tag), usable(main.occasion_tag)].filter(Boolean).join(' / ')
      if (use) lines.push(`Kullanım ortamı: ${use}`)
      lines.push('Bizdeki karşılıkları:\n' + group.map(p => `• ${displayCode(p.sku)} — ${seriesNote(p.sku)}`).join('\n'))
      lines.push('Size bu ürünün bağlantısını paylaşmamı ister misiniz?')
      return lines.join('\n\n')
    }

    // ONAY: istemci "Evet" ile ürünün SKU'sunu gönderir (marka/ad değil). Burada profil,
    // aynı kokunun tüm seri karşılıkları ve bağlantı sorusu döner.
    if (confirmedSku) {
      const chosen = allProducts.find(p => p.sku === confirmedSku)
      if (chosen && chosen.original_name) {
        const group = sameScent(chosen)
        return NextResponse.json({
          type: 'scent_profile',
          text: buildScentProfile(group),
          products: group.map(toClientProduct)
        })
      }
    }

    // FAST PATH: veritabanındaki original_name ile basit metin eşleşmesi (sıfır LLM/web maliyeti).
    // Not: bu birebir metin eşleşmesi — yazım hatalarını yakalamaz, onu LLM adımı yakalıyor.
    const userMsgLower = lastUserMessage.toLowerCase().trim()
    let fastMatches = findBrandMatches(lastUserMessage)

    // Serbest metinde hiç eşleşme yoksa ama mesajın TAMAMI bir ürün adına birebir
    // eşitse (örn. "Evet" onayında resubmit edilen "Blue"), bu artık belirsiz bir
    // substring değil — tam eşitlik, ambiguous isim olsa bile kabul edilir.
    if (fastMatches.length === 0 && userMsgLower.length > 0) {
      const exactAmbiguous = allProducts.find(p => p.original_name && p.original_name.toLowerCase() === userMsgLower)
      if (exactAmbiguous) fastMatches = [exactAmbiguous]
    }

    if (fastMatches.length > 0 && userMsgLower.length > 3) {
      // Müşteri yazdığında önce onay isteriz (ad tesadüfen birebir denk gelmiş olabilir);
      // onay SKU ile gelir (confirmedSku, yukarıda). Sunucudan istemciye original_name
      // (marka adı) HİÇ gönderilmez — yalnız SKU.
      const exactMatch = fastMatches.find(p => p.original_name!.toLowerCase() === userMsgLower)
      const top = sameScent(exactMatch || fastMatches[0])[0]
      const siblings = pickDistinctSiblings(top, findSiblingMatches(top.sku, tokenize(lastUserMessage)))

      if (siblings.length > 0) {
        const candidates = [top, ...siblings]
        return NextResponse.json({
          type: 'did_you_mean_multi',
          candidates: candidates.map(c => ({ sku: c.sku, gender: c.gender })),
          text: `Bahsettiğiniz koku bunlardan biri olabilir mi?`,
          products: []
        })
      }

      return NextResponse.json({
        type: 'did_you_mean',
        sku: top.sku,
        text: `Bahsettiğiniz koku ${displayCode(top.sku)} olabilir mi?`,
        products: []
      })
    }

    // FAST PATH eşleşmedi → tek bir LLM çağrısıyla niyet/nota/vibe/dil çıkar (web araması yok).
    // Bu çağrı ayrıca yazım hatalarını ve farklı dilde yazılmış marka adlarını da normalize
    // ediyor — ayrı bir "yazım kontrolü" adımı veya web araması eklemeden.
    const model = getAIModel()

    const { object: intent } = await generateObject({
      model,
      schema: z.object({
        brand: z.string().nullable().describe("Kullanıcının kastettiği bilinen bir parfüm/marka adı varsa, YAZIM HATASI olsa veya başka bir dilde yazılmış olsa bile düzeltilmiş/normalize edilmiş İngilizce haliyle yaz (örn. 'sovaj' veya 'соваж' -> 'Sauvage'). Yoksa null."),
        notes: z.array(z.string()).describe("Kullanıcının istediği kokunun notalarını (limon, vanilya, odunsu vs.) bir dizi olarak yazın."),
        vibe: z.string().nullable().describe("Kullanıcının istediği genel hissiyat veya etki (ferah, ağır, seksi, vb.)."),
        language: z.string().describe("Kullanıcının mesajının yazıldığı dilin ISO 639-1 kodu (tr, en, ru, ar gibi).")
      }),
      prompt: `Kullanıcının şu parfüm arama mesajını analiz et — yazım hatası içerebilir veya Türkçe dışında bir dilde olabilir: "${lastUserMessage}"`
    })

    const t = getTemplate(intent.language)

    // LLM bir marka tanıdıysa (yazım hatası/başka dil olsa bile), kendi kataloğumuzda
    // tekrar dene — hâlâ web araması yok, sadece normalize edilmiş isimle aynı
    // ücretsiz DB eşleştirmesini tekrarlıyoruz. allowAmbiguous:true çünkü LLM'in
    // marka olarak tanıması, ham metin substring taramasından çok daha isabetli.
    if (intent.brand) {
      const brandMatches = findBrandMatches(intent.brand, true)
      if (brandMatches.length > 0) {
        const top = sameScent(brandMatches[0])[0]
        const siblings = pickDistinctSiblings(top, findSiblingMatches(top.sku, tokenize(intent.brand)))

        if (siblings.length > 0) {
          const candidates = [top, ...siblings]
          return NextResponse.json({
            type: 'did_you_mean_multi',
            candidates: candidates.map(c => ({ sku: c.sku, gender: c.gender })),
            language: intent.language,
            text: `Bahsettiğiniz koku bunlardan biri olabilir mi?`,
            products: []
          })
        }

        return NextResponse.json({
          type: 'did_you_mean',
          sku: top.sku,
          language: intent.language,
          text: t.didYouMean(displayCode(top.sku)),
          products: []
        })
      }
    }

    const scoredProducts = allProducts.map(p => {
      let score = 0
      const pStr = `${p.top_notes} ${p.heart_notes} ${p.base_notes} ${p.fragrance_family.join(' ')} ${p.mood_tag}`.toLowerCase()

      ;(intent.notes || []).forEach(note => {
        if (pStr.includes(note.toLowerCase())) score += 2
      })
      if (intent.vibe && pStr.includes(intent.vibe.toLowerCase())) score += 1

      return { product: p, score }
    }).filter(item => item.score > 0)

    scoredProducts.sort((a, b) => b.score - a.score)
    const matchedProducts = scoredProducts.slice(0, 3).map(i => i.product)

    // Eşleşme yoksa boş döndür, rastgele ürün önerme!
    if (matchedProducts.length === 0) {
      return NextResponse.json({
        text: t.notFound,
        products: []
      })
    }

    // Deterministik şablon — ekstra bir LLM çağrısı (generateText) yapmadan sonucu sunuyoruz.
    const summary = intent.vibe || intent.notes?.[0] || 'aradığınız tarza'
    return NextResponse.json({
      text: t.results(summary),
      products: matchedProducts.map(toClientProduct)
    })

  } catch (error) {
    console.error('Similar Match API Error:', error)
    return NextResponse.json({
      text: 'Şu anda sistemlerimizde yoğunluk var. Lütfen birkaç dakika sonra tekrar deneyin.',
      products: []
    })
  }
}
