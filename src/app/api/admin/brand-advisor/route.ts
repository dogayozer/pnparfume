import { NextResponse } from 'next/server'
import { generateText } from 'ai'
import { z } from 'zod'
import { requireAdmin } from '@/lib/adminAuth'
import { getAIModel } from '@/lib/ai-gateway'
import {
  BRAND_ADVISOR_MODULES,
  COMPETITOR_BENCHMARKS,
  PN_DIAGNOSIS_SUMMARY,
  runDeterministicAudit,
  selectRelevantModules,
  type BrandAdvisorModule,
  type DeterministicAuditResult,
} from '@/lib/brandAdvisorKnowledge'

export const maxDuration = 30

function isAiConfigured(): boolean {
  return Boolean(process.env.DEEPSEEK_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY)
}

function getProviderName(): 'DeepSeek' | 'Gemini' | 'Deterministik Motor' {
  if (process.env.DEEPSEEK_API_KEY) return 'DeepSeek'
  if (process.env.GOOGLE_GENERATIVE_AI_API_KEY) return 'Gemini'
  return 'Deterministik Motor'
}

const auditInputSchema = z.object({
  productName: z.string().trim().min(1, 'Ürün adı/kodu zorunludur').max(200),
  seriesName: z.string().trim().min(1, 'Seri adı zorunludur').max(200),
  scentNotes: z.string().trim().max(1000).optional(),
  labelText: z.string().trim().max(3000).optional(),
  volumeMl: z.number().positive('Hacim 0’dan büyük olmalıdır').max(5000),
  concentrationPct: z.number().positive('Esans oranı 0’dan büyük olmalıdır').max(100),
  priceTl: z.number().positive('Fiyat 0’dan büyük olmalıdır').max(1000000),
  cogsTl: z.number().nonnegative('COGS negatif olamaz').max(1000000).optional(),
  bottleType: z.string().trim().max(100).optional(),
  capType: z.string().trim().max(100).optional(),
  boxType: z.string().trim().max(100).optional(),
  channel: z.string().trim().max(100).optional(),
  isHeroSku: z.boolean().optional(),
  allowsDiscoveryCoupon: z.boolean().optional(),
  hasResponsiblePerson: z.boolean(),
  hasVolumeLabel: z.boolean(),
  hasPaoOrExp: z.boolean(),
  hasWarnings: z.boolean(),
  hasLotNumber: z.boolean(),
  hasInciAllergens: z.boolean(),
  useAi: z.boolean().optional(),
})

const auditRequestSchema = z.object({
  mode: z.literal('audit'),
  input: auditInputSchema,
  useAi: z.boolean().optional(),
})

const chatMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().trim().min(1).max(8000),
})

const chatRequestSchema = z.object({
  mode: z.literal('chat'),
  messages: z.array(chatMessageSchema).min(1, 'En az bir mesaj gereklidir').max(30),
  contextHint: z.string().trim().max(2000).optional(),
})

const postBodySchema = z.discriminatedUnion('mode', [auditRequestSchema, chatRequestSchema])

function inferPackagingFields(packagingNote: unknown): {
  bottleType?: string
  capType?: string
  boxType?: string
} {
  if (typeof packagingNote !== 'string' || !packagingNote.trim()) return {}
  const low = packagingNote.toLocaleLowerCase('tr-TR')
  const bottleType =
    low.includes('özel kalıp') || low.includes('ozel kalip') || low.includes('farklı şişe')
      ? 'custom-mold'
      : low.includes('ikonik') || low.includes('tek tip') || low.includes('standart şişe') || low.includes('standart cam')
      ? 'standard-iconic'
      : undefined

  const capType = low.includes('zamac') || low.includes('manyetik')
    ? 'magnetic-zamac'
    : low.includes('standart kapak') || low.includes('plastik')
    ? 'standard-plastic'
    : undefined

  const boxType =
    low.includes('mukavva') || low.includes('numune') || low.includes('piramit') || low.includes('unboxing')
      ? 'rigid-luxury-unboxing'
      : undefined

  return { bottleType, capType, boxType }
}

function normalizeIncomingPayload(rawBody: unknown): unknown {
  if (!rawBody || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
    return rawBody
  }
  const obj = rawBody as Record<string, unknown>

  if (obj.mode === 'audit' && !obj.input) {
    const titckRaw =
      obj.titckChecks && typeof obj.titckChecks === 'object'
        ? (obj.titckChecks as Record<string, unknown>)
        : {}
    const inferred = inferPackagingFields(obj.packagingNote)

    return {
      mode: 'audit',
      useAi: obj.useAi,
      input: {
        productName: obj.productName,
        seriesName: obj.seriesName,
        scentNotes: obj.scentNotes ?? obj.notes,
        labelText: obj.labelText ?? obj.labelDraft,
        volumeMl: obj.volumeMl,
        concentrationPct: obj.concentrationPct ?? obj.essencePercent,
        priceTl: obj.priceTl,
        cogsTl: obj.cogsTl,
        bottleType: obj.bottleType ?? inferred.bottleType,
        capType: obj.capType ?? inferred.capType,
        boxType: obj.boxType ?? inferred.boxType,
        channel: obj.channel,
        isHeroSku: obj.isHeroSku,
        allowsDiscoveryCoupon: obj.allowsDiscoveryCoupon,
        hasResponsiblePerson:
          typeof obj.hasResponsiblePerson === 'boolean'
            ? obj.hasResponsiblePerson
            : Boolean(titckRaw.responsiblePerson),
        hasVolumeLabel:
          typeof obj.hasVolumeLabel === 'boolean'
            ? obj.hasVolumeLabel
            : Boolean(titckRaw.nominalVolume),
        hasPaoOrExp:
          typeof obj.hasPaoOrExp === 'boolean'
            ? obj.hasPaoOrExp
            : Boolean(titckRaw.paoOrExpiry),
        hasWarnings:
          typeof obj.hasWarnings === 'boolean'
            ? obj.hasWarnings
            : Boolean(titckRaw.flammabilityWarning),
        hasLotNumber:
          typeof obj.hasLotNumber === 'boolean'
            ? obj.hasLotNumber
            : Boolean(titckRaw.batchLotNo),
        hasInciAllergens:
          typeof obj.hasInciAllergens === 'boolean'
            ? obj.hasInciAllergens
            : Boolean(titckRaw.inciAndAllergens),
        useAi: obj.useAi,
      },
    }
  }

  if (obj.mode === 'chat' && !obj.messages) {
    const historyArr = Array.isArray(obj.history) ? obj.history : []
    const singleMsg = typeof obj.message === 'string' ? obj.message.trim() : ''
    const merged = [...historyArr]
    if (singleMsg) {
      const last = merged[merged.length - 1] as Record<string, unknown> | undefined
      if (!last || last.role !== 'user' || String(last.content ?? '').trim() !== singleMsg) {
        merged.push({ role: 'user', content: singleMsg })
      }
    }
    return {
      mode: 'chat',
      messages: merged,
      contextHint: obj.contextHint,
    }
  }

  return rawBody
}

function buildAuditSystemPrompt(): string {
  return [
    'Sen PN Parfüm (pnparfume.com) Yönetim Kurulu Baş Marka Stratejisti ve Mevzuat Danışmanısın.',
    'Görevin: Deterministik denetim motorunun ürettiği bulguları temel alarak yöneticiye kısa, yüksek sinyalli, net Türkçe stratejik yorum sunmak.',
    'Kurallar:',
    '1. Kesinlikle rakip veya lüks marka adı/esinti/muadil önerme; yalnızca `PN {kod}` ve nötr koku profili kullan.',
    '2. Sayıları deterministik çıktıdan birebir al; asla yeni metrik veya fiyat uydurma.',
    '3. Yanıtı EN FAZLA 250 kelime ile sınırla. Başlıklar: Karar Özeti, Stratejik Kaldıraç (Ritson/Sharp/Elberse/Berger), Öncelikli Hamle.',
  ].join('\n')
}

function buildAuditUserPrompt(
  input: z.infer<typeof auditInputSchema>,
  audit: DeterministicAuditResult
): string {
  const rubricLines = audit.rubric
    .map((r) => `- ${r.title} (${r.framework}): ${r.grade} -> ${r.findings.join(' ')}`)
    .join('\n')

  return [
    `Ürün: ${input.productName} | Seri: ${input.seriesName} | Kanal: ${input.channel || 'Belirtilmedi'}`,
    `Ölçüm: ${input.volumeMl} ml, %${input.concentrationPct} esans, ${input.priceTl} TL (${audit.unitEconomics.tlPerMl} TL/ml, ${audit.unitEconomics.tlPerPureEssenceMl} TL/saf esans ml)`,
    `Genel Karar: ${audit.status}`,
    `Hukuki Kapı: ${audit.legalGate.status} | Yasaklı Terim: ${audit.legalGate.matchedForbiddenTerms.join(', ') || 'Yok'} | Eksik TİTCK m.22: ${audit.legalGate.missingTitckFields.length}/6`,
    `Birim Ekonomi Uyarıları: ${audit.unitEconomics.warnings.join(' | ') || 'Yok'}`,
    `4 Boyutlu Rubrik:\n${rubricLines}`,
    `İlk 3 Aksiyon:\n${audit.topActions.map((a, i) => `${i + 1}. ${a}`).join('\n')}`,
  ].join('\n\n')
}

function buildChatSystemPrompt(
  selectedModules: BrandAdvisorModule[],
  contextHint?: string
): string {
  const moduleBlock = selectedModules.map((m) => m.promptContext).join('\n\n')
  const seriesSummary = PN_DIAGNOSIS_SUMMARY.series
    .map(
      (s) =>
        `- ${s.name}: ${s.priceTl} TL${s.ml ? ` / ${s.ml} ml` : ''} (${s.concentration})${s.tlPerMl ? ` = ${s.tlPerMl} TL/ml` : ''}`
    )
    .join('\n')

  return [
    'Sen PN Parfüm (pnparfume.com, Silivri 2002) Yönetici Marka Danışmanısın.',
    'ZORUNLU ÇALIŞMA PROTOKOLÜ: Her yanıtı şu 4 başlıkla yapılandır: 1) Teşhis 2) Strateji (STP) 3) Taktik (4P) 4) Mevzuat Kapısı.',
    '4 TEMEL KIRMIZI ÇİZGİ: (1) SMK marka atfı yasağı — yalnızca `PN {kod}`, (2) Kör 60:40 bütçe yasağı, (3) Sürekli %50 indirim / fiyat anomalisi yasağı, (4) Doğrulanmamış veri/metrik uydurma yasağı.',
    `REFERANS SERİ TABLOSU:\n${seriesSummary}`,
    `SEÇİLEN KURAL MODÜLLERİ (${selectedModules.map((m) => m.id).join(', ')}):\n${moduleBlock}`,
    contextHint ? `EK BAĞLAM NOTU:\n${contextHint}` : '',
    'Yanıt dili: Türkçe, yönetici seviyesinde net, uygulanabilir ve somut aksiyon odaklı.',
  ]
    .filter(Boolean)
    .join('\n\n')
}

function buildDeterministicChatReply(
  query: string,
  selectedModules: BrandAdvisorModule[],
  includeConfigNote: boolean
): string {
  const moduleTitles = selectedModules.map((m) => m.title).join(', ')
  const rulesSummary = selectedModules
    .map((m) => `### ${m.title}\n${m.keyRules.map((r) => `- ${r}`).join('\n')}`)
    .join('\n\n')

  const topRiskMetrics = PN_DIAGNOSIS_SUMMARY.metrics
    .filter((m) => m.status === 'risk')
    .map((m) => `- **${m.label}:** ${m.value}`)
    .join('\n')

  const lines = [
    `## 1) Teşhis`,
    `Sorgunuz ("${query.slice(0, 140)}${query.length > 140 ? '...' : ''}") kapsamında ilgili modüller seçildi: **${moduleTitles}**.`,
    `Mevcut saha verilerinde öne çıkan yüksek riskler:\n${topRiskMetrics}`,
    '',
    `## 2) Strateji (STP) & Seçilen Modül Kuralları`,
    rulesSummary,
    '',
    `## 3) Taktik (4P) Önerisi`,
    '- **Ürün & Portföy:** 15–85 çift katmanlı modelde yalnızca 12–15 Hero SKU’ya tam ambalaj/Zamac yatırımı yapın; tek tip ikonik cam gövdeyi koruyun.',
    '- **Fiyat:** TL/ml ve TL/(saf esans ml) dengesini PN Ana Seri (13,98 TL/ml) bazına göre hizalayın; 690 TL Keşif Kutusu kuponunu 750 TL altı ürünlere kapatın.',
    '- **Kanal:** D2C siteden Trendyol’a link çıkışı vermeyin; soğuk trafiği Aura AI / Koku Bulucu ile karşılayın.',
    '',
    `## 4) Mevzuat Kapısı (Eleyici)`,
    '- 6769 SMK m. 7/3 & TTK m. 55 gereği rakip/tasarım marka atfı veya "muadil/esinti" ifadesi yasaktır; yalnızca `PN {kod}` ve nötr notalar kullanın.',
    '- TİTCK m. 22’deki 6 zorunlu etiket öğesi (Sorumlu Kişi, Hacim, PAO/SKT, Yanıcılık Uyarısı, Lot No, INCI + %0,001 alerjen) ve ÜTS/PIF/IFRA onayı olmadan ürün piyasaya arz edilemez.',
  ]

  if (includeConfigNote) {
    lines.push(
      '',
      '> **Not:** AI modeli için `DEEPSEEK_API_KEY` veya `GOOGLE_GENERATIVE_AI_API_KEY` tanımlandığında canlı yorum aktif olur.'
    )
  }

  return lines.join('\n')
}

function buildUiKnowledgeSnapshot() {
  return {
    series: PN_DIAGNOSIS_SUMMARY.series.map((s) => {
      const status =
        s.name.includes('Intense') || s.name.includes('Keşif')
          ? 'Fiyat Anomalisi'
          : s.ml === null
          ? 'Gözden Geçir'
          : 'Sağlıklı'
      return {
        name: s.name,
        positioning: s.note,
        essencePct: s.concentration,
        volumeMl: s.ml !== null ? `${s.ml} ml` : 'Belirsiz',
        priceRange: `${s.priceTl.toLocaleString('tr-TR')} TL`,
        pricePerMl: s.tlPerMl !== null ? `${s.tlPerMl.toFixed(2)} TL/ml` : '—',
        pricePerPureMl:
          s.name.includes('Ana Seri')
            ? '69,90 TL/ml'
            : s.name.includes('Extrait')
            ? '76,67 TL/ml'
            : '—',
        status,
        note: s.note,
      }
    }),
    modules: BRAND_ADVISOR_MODULES.map((m, idx) => ({
      id: m.id,
      code: `M${idx + 1} · ${m.id.toUpperCase()}`,
      title: m.title,
      category: m.category,
      summary: m.summary,
      rules: m.keyRules,
    })),
    competitors: COMPETITOR_BENCHMARKS.map((c) => ({
      brand: c.brand,
      segment: c.market,
      dbaAndBottle: c.format,
      pricingAndVolume: c.priceBand,
      takeaway: c.strategy,
    })),
  }
}

function buildUiAuditMirror(audit: DeterministicAuditResult, provider: string, aiCommentary: string | null) {
  return {
    engine: provider,
    legalGate: {
      passed: audit.legalGate.passed,
      statusLabel: audit.legalGate.status,
      smkViolations: audit.legalGate.matchedForbiddenTerms,
      missingTitckItems: audit.legalGate.missingTitckFields,
    },
    unitEconomics: {
      pricePerMl: audit.unitEconomics.tlPerMl,
      pureEssenceMl: audit.unitEconomics.pureEssenceMl,
      pricePerPureEssenceMl: audit.unitEconomics.tlPerPureEssenceMl,
      anomalies: audit.unitEconomics.warnings,
    },
    rubrics: audit.rubric.map((r) => ({
      key: r.key,
      title: `${r.title} (${r.framework})`,
      status: r.grade,
      summary: r.findings[0] ?? '',
      details: r.findings,
    })),
    priorityActions: audit.topActions,
    aiCommentary: aiCommentary ?? undefined,
  }
}

export async function GET(req: Request) {
  const admin = requireAdmin(req)
  if (!admin) {
    return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 })
  }

  const provider = getProviderName()

  return NextResponse.json({
    ok: true,
    aiConfigured: isAiConfigured(),
    provider,
    engine: provider,
    modules: BRAND_ADVISOR_MODULES,
    diagnosis: PN_DIAGNOSIS_SUMMARY,
    competitors: COMPETITOR_BENCHMARKS,
    knowledge: buildUiKnowledgeSnapshot(),
  })
}

export async function POST(req: Request) {
  const admin = requireAdmin(req)
  if (!admin) {
    return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 })
  }

  let rawBody: unknown
  try {
    rawBody = await req.json()
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Geçersiz JSON gövdesi' },
      { status: 400 }
    )
  }

  const normalizedBody = normalizeIncomingPayload(rawBody)
  const parsed = postBodySchema.safeParse(normalizedBody)
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: 'Geçersiz istek parametreleri',
        details: parsed.error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      },
      { status: 400 }
    )
  }

  const aiConfigured = isAiConfigured()
  const provider = getProviderName()

  if (parsed.data.mode === 'audit') {
    const { input, useAi: topLevelUseAi } = parsed.data
    const audit = runDeterministicAudit(input)
    const shouldUseAi = (input.useAi ?? topLevelUseAi) !== false && aiConfigured

    let aiCommentary: string | null = null
    if (shouldUseAi) {
      try {
        const result = await generateText({
          model: getAIModel(),
          system: buildAuditSystemPrompt(),
          prompt: buildAuditUserPrompt(input, audit),
          maxOutputTokens: 450,
        })
        aiCommentary = result.text.trim() || null
      } catch (err) {
        console.error('Brand advisor audit AI error:', err)
        aiCommentary = null
      }
    }

    const uiMirror = buildUiAuditMirror(audit, provider, aiCommentary)

    return NextResponse.json({
      ok: true,
      mode: 'audit' as const,
      aiConfigured,
      provider,
      audit,
      ...uiMirror,
      aiCommentary,
    })
  }

  // mode === 'chat'
  const { messages, contextHint } = parsed.data
  const lastUserMsg = [...messages].reverse().find((m) => m.role === 'user')
  if (!lastUserMsg) {
    return NextResponse.json(
      { ok: false, error: 'Sohbet için en az bir kullanıcı mesajı gereklidir' },
      { status: 400 }
    )
  }

  const selectedModules = selectRelevantModules(
    `${lastUserMsg.content} ${contextHint || ''}`
  )
  const loadedModules = selectedModules.map((m) => `${m.id} · ${m.title}`)

  if (!aiConfigured) {
    return NextResponse.json({
      ok: true,
      mode: 'chat' as const,
      aiConfigured: false,
      provider,
      engine: provider,
      selectedModuleIds: selectedModules.map((m) => m.id),
      loadedModules,
      reply: buildDeterministicChatReply(lastUserMsg.content, selectedModules, true),
    })
  }

  try {
    const result = await generateText({
      model: getAIModel(),
      system: buildChatSystemPrompt(selectedModules, contextHint),
      messages: messages.map((m) => ({
        role: m.role,
        content: m.content,
      })),
      maxOutputTokens: 900,
    })

    const replyText = result.text.trim()
    return NextResponse.json({
      ok: true,
      mode: 'chat' as const,
      aiConfigured: true,
      provider,
      engine: provider,
      selectedModuleIds: selectedModules.map((m) => m.id),
      loadedModules,
      reply:
        replyText ||
        buildDeterministicChatReply(lastUserMsg.content, selectedModules, false),
    })
  } catch (err) {
    console.error('Brand advisor chat AI error:', err)
    return NextResponse.json({
      ok: true,
      mode: 'chat' as const,
      aiConfigured: true,
      provider: 'Deterministik Motor',
      engine: 'Deterministik Motor',
      selectedModuleIds: selectedModules.map((m) => m.id),
      loadedModules,
      reply: buildDeterministicChatReply(lastUserMsg.content, selectedModules, false),
      aiFallback: true,
    })
  }
}
