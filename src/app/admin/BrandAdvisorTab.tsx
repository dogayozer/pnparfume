'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ShieldCheck,
  Sparkles,
  BookOpen,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Send,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  Scale,
  Calculator,
  Layers,
  Award,
  MessageSquare,
  RotateCcw,
  CheckSquare,
  Square,
  Info,
  Cpu,
} from 'lucide-react'

export interface BrandAdvisorProductItem {
  id?: string | number
  name?: string
  code?: string
  price?: number
  category?: string
  notes?: string
}

export interface BrandAdvisorTabProps {
  adminFetch: (url: string, options?: RequestInit) => Promise<Response>
  showMsg: (type: 'success' | 'error', text: string) => void
  products?: BrandAdvisorProductItem[]
}

type SubTab = 'audit' | 'chat' | 'knowledge'
type RubricStatus = 'GEÇTİ' | 'İYİLEŞTİRME GEREKLİ' | 'KRİTİK RİSK'

interface TitckChecks {
  responsiblePerson: boolean
  nominalVolume: boolean
  paoOrExpiry: boolean
  flammabilityWarning: boolean
  batchLotNo: boolean
  inciAndAllergens: boolean
}

interface RubricDimension {
  key: string
  title: string
  status: RubricStatus
  score?: number | string
  summary: string
  details?: string[]
}

interface AuditResult {
  legalGate: {
    passed: boolean
    statusLabel: string
    smkViolations: string[]
    missingTitckItems: string[]
  }
  unitEconomics: {
    pricePerMl: number
    pureEssenceMl: number
    pricePerPureEssenceMl: number
    anomalies: string[]
  }
  rubrics: RubricDimension[]
  priorityActions: string[]
  aiCommentary?: string
  engine?: string
}

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  loadedModules?: string[]
  engine?: string
  timestamp: string
}

interface SeriesInfo {
  name: string
  positioning: string
  essencePct: string
  volumeMl: string
  priceRange: string
  pricePerMl: string
  pricePerPureMl: string
  status: 'Sağlıklı' | 'Fiyat Anomalisi' | 'Gözden Geçir'
  note: string
}

interface RuleModule {
  id: string
  code: string
  title: string
  category: string
  summary: string
  rules: string[]
}

interface CompetitorRow {
  brand: string
  segment: string
  dbaAndBottle: string
  pricingAndVolume: string
  takeaway: string
}

const TITCK_FIELDS: Array<{ key: keyof TitckChecks; label: string; hint: string }> = [
  { key: 'responsiblePerson', label: '1. Sorumlu Kişi / Firma Unvanı ve Adresi', hint: 'ÜTS kayıtlı TR sorumlu kişi açık adresi' },
  { key: 'nominalVolume', label: '2. Nominal Hacim (ml / g)', hint: 'Örn: 50 ml e / 1.7 fl.oz' },
  { key: 'paoOrExpiry', label: '3. PAO (Açıldıktan Sonra Kullanım) veya SKT', hint: 'Örn: 36M açık kavanoz sembolü' },
  { key: 'flammabilityWarning', label: '4. Yanıcılık / Kullanım Uyarısı', hint: 'Alevlenir piktogramı, ısıdan/gözden uzak tutunuz' },
  { key: 'batchLotNo', label: '5. Parti / Lot Numarası', hint: 'İzlenebilir üretim parti kodu' },
  { key: 'inciAndAllergens', label: '6. INCI Listesi & %0,001 Alerjen Beyanı', hint: 'Durulanmayan üründe >%0,001 tüm alerjenler' },
]

const SERIES_OPTIONS = [
  'PN',
  'PN Özel Seri',
  'Pien Serisi',
  'Pien Intense',
  'Aşık Parfüm',
  'Pien Luxury',
  'Yeni Alt Seri / Özel',
]

const QUICK_PROMPTS = [
  {
    label: 'Pien Intense vs PN Fiyat Anomalisi',
    prompt: 'Pien Intense ile PN serisi arasındaki TL/ml ve TL/saf esans fiyat anomalisini analiz et; portföy kanibalizasyonunu önlemek için net fiyat ve hacim mimarisi öner.',
  },
  {
    label: 'Yeni Seri Lansman Planı (Teşhis->4P)',
    prompt: 'Yeni bir parfüm serisi lansmanı için 5 Ekol çerçevesinde Teşhis -> Strateji -> 4P -> Hero (Blockbuster) SKU yol haritasını oluştur.',
  },
  {
    label: 'Şişe & Manyetik Kapak DBA Kuralı',
    prompt: 'PN Parfüm için şişe silueti, manyetik kapak, etiket tipografisi ve renk kodlarında Ayırt Edici Marka Varlıkları (DBA) ile SMK tescil/iltibas sınırlarını özetle.',
  },
  {
    label: 'Keşif Kutusu Kupon Marj Koruması',
    prompt: "5'li Discovery Set (690 TL) ve %100 Cashback VIP hediye çeki kurgusunda brüt kâr marjını, minimum sepet tutarını ve tekrar satın alma ekonomisini nasıl korumalıyız?",
  },
]

const DEFAULT_DIAGNOSTICS = [
  { label: 'Aktif Portföy Derinliği', value: '338 SKU / 6 Seri', sub: '400+ laboratuvar formül havuzu', tone: 'indigo' },
  { label: 'Fiyat Anomali Riski', value: 'Pien Intense ↔ PN', sub: 'TL / Saf Esans ml makası daralıyor', tone: 'amber' },
  { label: 'Hukuk Kapısı Önceliği', value: 'SMK Madde 7 & TİTCK', sub: 'Rakip marka çağrışımı sıfır tolerans', tone: 'rose' },
  { label: 'Kademeli Açılım Mimarisi', value: '6 Modüler Kural', sub: 'Sadece sorguyla ilgili modül yüklenir', tone: 'emerald' },
] as const

const DEFAULT_SERIES_TABLE: SeriesInfo[] = [
  {
    name: 'Pien Serisi',
    positioning: 'Günlük / Ekonomik Giriş',
    essencePct: '%20',
    volumeMl: '50 ml',
    priceRange: '490 - 590 TL',
    pricePerMl: '9,8 - 11,8 TL',
    pricePerPureMl: '49 - 59 TL',
    status: 'Sağlıklı',
    note: 'Hacim sürücüsü; ilk deneme bariyerini düşük tutar.',
  },
  {
    name: 'Pien Intense',
    positioning: 'Özel Tasarım / Yüksek Esans',
    essencePct: '%25 - %30',
    volumeMl: '50 ml',
    priceRange: '590 - 690 TL',
    pricePerMl: '11,8 - 13,8 TL',
    pricePerPureMl: '46 - 47 TL',
    status: 'Fiyat Anomalisi',
    note: 'Esans yükseldikçe TL/Saf Esans ml PN altına düşüp kanibalizasyon yaratıyor.',
  },
  {
    name: 'Aşık Parfüm',
    positioning: 'Davet & Özel Günler',
    essencePct: '%25 - %30',
    volumeMl: '50 / 100 ml',
    priceRange: '750 - 950 TL',
    pricePerMl: '15,0 - 19,0 TL',
    pricePerPureMl: '55 - 63 TL',
    status: 'Sağlıklı',
    note: 'Duygusal hikâye ve hediyeleşmeye uygun özel konumlandırma.',
  },
  {
    name: 'Pien Luxury',
    positioning: 'Çok Yoğun Esans / Lüks',
    essencePct: '%30+',
    volumeMl: '100 ml',
    priceRange: '1.250 - 1.550 TL',
    pricePerMl: '12,5 - 15,5 TL',
    pricePerPureMl: '42 - 51 TL',
    status: 'Gözden Geçir',
    note: '100 ml büyük hacim avantajı 50 ml PN ile birim esansta çakışmamalı.',
  },
  {
    name: 'PN',
    positioning: 'Ana İmza / 1. Sınıf Esans',
    essencePct: '%25',
    volumeMl: '50 ml',
    priceRange: '790 - 890 TL',
    pricePerMl: '15,8 - 17,8 TL',
    pricePerPureMl: '63 - 71 TL',
    status: 'Sağlıklı',
    note: 'Amiral gemisi seri; keşif kutusu cashback dönüşümünün ana hedefi.',
  },
  {
    name: 'PN Özel Seri',
    positioning: 'Amber Şişe / Koleksiyon Niş',
    essencePct: '%30 - %35',
    volumeMl: '100 ml',
    priceRange: '1.650 - 2.100 TL',
    pricePerMl: '16,5 - 21,0 TL',
    pricePerPureMl: '55 - 60 TL',
    status: 'Sağlıklı',
    note: 'Özel tasarım amber şişe ve yüksek DBA ayrışması taşır.',
  },
]

const DEFAULT_MODULES: RuleModule[] = [
  {
    id: 'M1',
    code: 'M1 · HUKUK KAPISI',
    title: 'SMK & Rakip Marka İhlal Kalkanı',
    category: 'Eleyici Zorunlu Kural',
    summary: '6769 sayılı Sınai Mülkiyet Kanunu kapsamında rakip marka adı, kod eşlemesi veya "birebir/muadil" iddiasını ürün ve reklam metninden eler.',
    rules: [
      'Ürün adı, alt başlık, etiket ve reklam metninde tescilli üçüncü taraf marka veya parfüm ismi geçirilemez.',
      '"Muadili", "benzeri", "birebir aynı", "orijinal koku" ifadeleri haksız rekabet ve marka tecavüzü riski taşır.',
      'Koku profili yalnızca nötr olfaktör notalar (Bergamot, Sedir, Amber, Misk) ve duygusal atmosferle anlatılır.',
    ],
  },
  {
    id: 'M2',
    code: 'M2 · MEVZUAT',
    title: 'TİTCK Madde 22 & 82 Alerjen Etiket Standardı',
    category: 'Kozmetik Yönetmeliği',
    summary: 'Türkiye İlaç ve Tıbbi Cihaz Kurumu Kozmetik Yönetmeliği Madde 22 uyarınca iç ve dış ambalajda 6 zorunlu unsuru doğrular.',
    rules: [
      'Sorumlu Kişi unvanı ve Türkiye açık adresi görünür ve silinmez biçimde yer almalıdır.',
      'Nominal hacim (ml), PAO/SKT sembolü, yanıcılık uyarısı ve parti/lot numarası eksiksiz olmalıdır.',
      'Durulanmayan parfümlerde %0,001 eşiğini aşan tüm kozmetik alerjenler INCI listesinde açıkça beyan edilir.',
    ],
  },
  {
    id: 'M3',
    code: 'M3 · EKONOMİ',
    title: 'Birim Ekonomi, Fiyat Anomalisi & Keşif Kutusu Marj Koruması',
    category: 'Finansal Disiplin',
    summary: 'TL/ml ve TL/Saf Esans ml metrikleriyle seriler arası fiyat kanibalizasyonunu ve kupon/cashback marj erimesini denetler.',
    rules: [
      'Üst esans serisinin TL / Saf Esans ml değeri, alt serinin altına düşerse portföy anomalisi uyarısı verilir.',
      "5'li Discovery Set (690 TL) sonrası tanımlanan %100 Cashback çeki, yalnızca tam boy min. sepet tutarı üzerinde geçerli olmalıdır.",
      'İndirim ve bayi iskontosu hiçbir senaryoda base_cost (ürün maliyeti) + kargo + paketleme tabanının altına inemez.',
    ],
  },
  {
    id: 'M4',
    code: 'M4 · TASARIM / DBA',
    title: 'Ayırt Edici Marka Varlıkları (DBA) & Ambalaj Kuralı',
    category: 'Marka İnşası',
    summary: 'Byron Sharp / Ehrenberg-Bass yasaları doğrultusunda rakip taklidinden uzak, tutarlı ve anında tanınan şişe-kapak-etiket dili kurar.',
    rules: [
      'Şişe silueti, manyetik kapak ağırlığı, PN monogram tipografisi ve renk kodu tüm serilerde tutarlı şablona bağlanır.',
      'Lüks hissiyatı "altın varak kalabalığı" değil, cam kalınlığı, kapak tıklama sesi ve tipografik boşluk üretir.',
      'Kutu ve etiket hiyerarşisi uzaktan okunabilir seri kodu + koku ailesi rozeti üzerine kurulur.',
    ],
  },
  {
    id: 'M5',
    code: 'M5 · STRATEJİ',
    title: '5 Ekol Marka Mimarisi (Teşhis → Strateji → 4P → Hero SKU)',
    category: 'Büyüme Çerçevesi',
    summary: 'Rumelt, Sharp, Keller, Trout ve Kotler ekollerini birleştirerek yeni SKU ve seri kararlarını filtreler.',
    rules: [
      'Her yeni ürün önce hangi serideki hangi ihtiyacı çözdüğünü (Teşhis) kanıtlamalıdır; 338 SKU içinde kopya SKU açılmaz.',
      'Hero (Blockbuster) SKU adayları en yüksek tekrar alım ve hediye skoruna sahip kokulardan seçilir.',
      '4P uyumu: Ürün (konsantrasyon) + Fiyat (TL/ml merdiveni) + Yer (DTC + Seçili B2B) + Tutundurma (Keşif Kutusu hunisi).',
    ],
  },
  {
    id: 'M6',
    code: 'M6 · NÖROPAZARLAMA',
    title: 'Olfaktör Hikâyeleştirme & Güven İnşası',
    category: 'Dönüşüm Psikolojisi',
    summary: 'Müşterinin koklamadan satın alma kaygısını azaltan duyusal nota piramidi ve risksiz deneme mekaniklerini düzenler.',
    rules: [
      'Üst-Kalp-Dip notalar teknik liste yerine sahne, mevsim, duruş ve yayılım (sillage) deneyimiyle aktarılır.',
      'Tıbbi/tedavi edici veya "afrodizyak kesin etki" gibi TİTCK tarafından yasaklı abartılı vaatler kullanılmaz.',
      'Koku testi + Keşif Kutusu + doğrulanmış UGC yorumları ile bilişsel sürtünme sıfırlanır.',
    ],
  },
]

const DEFAULT_COMPETITORS: CompetitorRow[] = [
  {
    brand: 'Dossier',
    segment: 'Global Clean-Dupe DTC',
    dbaAndBottle: 'Minimalist beyaz etiket, şeffaf silindir cam, manyetik kapak',
    pricingAndVolume: '$29 - $49 / 50 ml (şeffaf maliyet kırılımı)',
    takeaway: 'Özgün şişe + temiz tipografiyle "ucuz taklit" algısını kırıp modern DTC markasına dönüştü.',
  },
  {
    brand: 'Oakcha',
    segment: 'Extrait Odaklı Global DTC',
    dbaAndBottle: 'Renk kodlu ağır kare şişeler ve seriye özel kapak dili',
    pricingAndVolume: '$35 - $65 / 30-50 ml Extrait',
    takeaway: 'Kendi orijinal imza serisini (Signature) yüksek esans vurgusuyla ayrı fiyat katmanına çıkardı.',
  },
  {
    brand: 'Zara',
    segment: 'Fast-Fashion Parfüm',
    dbaAndBottle: 'Jo Malone iş birliği gibi tasarımcı koleksiyonları, sade cam',
    pricingAndVolume: '550 - 1.290 TL / 80-100 ml',
    takeaway: 'Marka adı anmadan koleksiyon/ruh hali hikayesiyle dev hacim satıyor.',
  },
  {
    brand: 'Mad Parfüm',
    segment: 'TR Yaygın Mağaza + E-Ticaret',
    dbaAndBottle: 'Selective / Niche seri ayrımı, renkli ambalajlar',
    pricingAndVolume: '450 - 1.400 TL / 50-100 ml',
    takeaway: 'Selective & Niche üst serileriyle birim fiyatı yukarı taşıdı; kodlu satıştan seri markalaşmasına geçti.',
  },
  {
    brand: 'Bargello',
    segment: 'TR Geleneksel Kodlu Pazar',
    dbaAndBottle: 'Standart kod odaklı kutu, düşük DBA farklılaşması',
    pricingAndVolume: '350 - 700 TL / 50 ml',
    takeaway: 'Kod savaşında fiyat rekabetine sıkışma riski yüksek; PN bu alanda DBA ile ayrışmalı.',
  },
  {
    brand: 'Muscent',
    segment: 'TR Boutique / Extrait',
    dbaAndBottle: 'Siyah-gold niş görünüm, yüksek kalıcılık vurgusu',
    pricingAndVolume: '650 - 1.350 TL / 50 ml',
    takeaway: 'Topluluk/yorum gücü ve yüksek konsantrasyon algısı güçlü fiyatlama alanı açıyor.',
  },
]

let chatMessageSeq = 0

function nextMessageId(prefix: string): string {
  chatMessageSeq += 1
  return `${prefix}-${chatMessageSeq}`
}

function extractEngineLabel(data: Record<string, unknown> | null | undefined): 'DeepSeek' | 'Gemini' | 'Deterministik Motor' {
  if (!data) return 'Deterministik Motor'
  const raw = String(
    data.engine ?? data.provider ?? data.activeEngine ?? data.llmProvider ?? data.mode ?? data.model ?? ''
  ).toLowerCase()
  if (raw.includes('deepseek')) return 'DeepSeek'
  if (raw.includes('gemini') || raw.includes('google')) return 'Gemini'
  return 'Deterministik Motor'
}

function getEngineBadgeClass(engine: 'DeepSeek' | 'Gemini' | 'Deterministik Motor') {
  if (engine === 'DeepSeek') return 'bg-indigo-50 text-indigo-700 border-indigo-200'
  if (engine === 'Gemini') return 'bg-sky-50 text-sky-700 border-sky-200'
  return 'bg-amber-50 text-amber-800 border-amber-200'
}

function getProductDisplayFields(p: BrandAdvisorProductItem) {
  const raw = p as Record<string, unknown>
  const code = String(p.code ?? raw.sku ?? '').trim()
  const name = String(p.name ?? raw.seo_name ?? raw.original_name ?? '').trim()

  let price = typeof p.price === 'number' ? p.price : 0
  if (!price && Array.isArray(raw.marketplaceListings)) {
    const listings = raw.marketplaceListings as Array<{ platform?: string; price?: number }>
    const trListing = listings.find((l) => l.platform === 'trendyol') || listings[0]
    if (trListing && typeof trListing.price === 'number') price = trListing.price
  }
  if (!price && typeof raw.base_cost === 'number' && raw.base_cost > 0) {
    price = raw.base_cost
  }

  let notes = String(p.notes ?? '').trim()
  if (!notes) {
    const parts = [raw.top_notes, raw.heart_notes, raw.base_notes]
      .map((x) => (typeof x === 'string' ? x.trim() : ''))
      .filter((x) => x && x !== 'Gizli Formül')
    notes = parts.join(', ')
  }

  const category = String(
    p.category ?? (Array.isArray(raw.fragrance_family) ? (raw.fragrance_family as string[]).join(', ') : '')
  ).trim()

  const id = String(p.id ?? raw.sku ?? `${code}-${name}`)
  return { id, code, name, price, notes, category }
}

function normalizeRubricStatus(val: unknown): RubricStatus {
  const s = String(val ?? '').toUpperCase()
  if (s.includes('KRİTİK') || s.includes('KRITIK') || s.includes('FAIL') || s.includes('RED') || s.includes('RISK')) {
    return 'KRİTİK RİSK'
  }
  if (s.includes('İYİLEŞTİRME') || s.includes('IYILESTIRME') || s.includes('WARN') || s.includes('AMBER') || s.includes('ORTA')) {
    return 'İYİLEŞTİRME GEREKLİ'
  }
  return 'GEÇTİ'
}

function getRubricBadgeStyle(status: RubricStatus) {
  if (status === 'GEÇTİ') return 'bg-emerald-100 text-emerald-800 border-emerald-200'
  if (status === 'İYİLEŞTİRME GEREKLİ') return 'bg-amber-100 text-amber-800 border-amber-200'
  return 'bg-rose-100 text-rose-800 border-rose-200'
}

function getRubricCardBorder(status: RubricStatus) {
  if (status === 'GEÇTİ') return 'border-emerald-200 bg-emerald-50/40'
  if (status === 'İYİLEŞTİRME GEREKLİ') return 'border-amber-200 bg-amber-50/40'
  return 'border-rose-200 bg-rose-50/40'
}

export default function BrandAdvisorTab({ adminFetch, showMsg, products: propProducts }: BrandAdvisorTabProps) {
  const [subTab, setSubTab] = useState<SubTab>('audit')
  const [engineLabel, setEngineLabel] = useState<'DeepSeek' | 'Gemini' | 'Deterministik Motor'>('Deterministik Motor')
  const [statusLoading, setStatusLoading] = useState(true)

  // Ürün listesi (prop boşsa sessizce çekilir)
  const [fallbackProducts, setFallbackProducts] = useState<BrandAdvisorProductItem[]>([])
  const productList = useMemo(
    () => (propProducts && propProducts.length > 0 ? propProducts : fallbackProducts),
    [propProducts, fallbackProducts]
  )

  // Alt Sekme 1: Ürün & Etiket Denetimi State
  const [selectedProductId, setSelectedProductId] = useState('')
  const [seriesName, setSeriesName] = useState('PN')
  const [productName, setProductName] = useState('')
  const [neutralNotes, setNeutralNotes] = useState('')
  const [volumeMl, setVolumeMl] = useState('50')
  const [essencePercent, setEssencePercent] = useState('25')
  const [targetPrice, setTargetPrice] = useState('850')
  const [packagingNote, setPackagingNote] = useState('')
  const [labelDraft, setLabelDraft] = useState('')
  const [isHeroCandidate, setIsHeroCandidate] = useState(false)
  const [titck, setTitck] = useState<TitckChecks>({
    responsiblePerson: true,
    nominalVolume: true,
    paoOrExpiry: true,
    flammabilityWarning: true,
    batchLotNo: true,
    inciAndAllergens: false,
  })
  const [auditing, setAuditing] = useState(false)
  const [auditResult, setAuditResult] = useState<AuditResult | null>(null)

  // Alt Sekme 2: AI Marka Danışmanı (Chat) State
  const [chatInput, setChatInput] = useState('')
  const [chatLoading, setChatLoading] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Merhaba! Ben PN Parfüm Marka Danışmanıyım. 6769 sayılı SMK marka ihlal kontrolü, TİTCK Madde 22 etiket mevzuatı, seriler arası birim ekonomi anomalileri, DBA şişe/kapak kuralları ve 5 Ekol strateji kararları için soru sorabilir veya üstteki hazır senaryolardan birini seçebilirsiniz.',
      loadedModules: ['M5 · 5 Ekol Çekirdek'],
      timestamp: 'Hazır',
    },
  ])

  // Alt Sekme 3: Bilgi & Kural Mimarisi State
  const [expandedModuleId, setExpandedModuleId] = useState<string>('M1')
  const [seriesTable, setSeriesTable] = useState<SeriesInfo[]>(DEFAULT_SERIES_TABLE)
  const [ruleModules, setRuleModules] = useState<RuleModule[]>(DEFAULT_MODULES)
  const [competitors, setCompetitors] = useState<CompetitorRow[]>(DEFAULT_COMPETITORS)

  const applyAdvisorData = useCallback((data: Record<string, unknown>) => {
    setEngineLabel(extractEngineLabel(data))

    const knowledge = (data.knowledge ?? data) as Record<string, unknown>
    if (Array.isArray(knowledge.series) && knowledge.series.length > 0) {
      setSeriesTable(knowledge.series as SeriesInfo[])
    }
    if (Array.isArray(knowledge.modules) && knowledge.modules.length > 0) {
      setRuleModules(knowledge.modules as RuleModule[])
    }
    if (Array.isArray(knowledge.competitors) && knowledge.competitors.length > 0) {
      setCompetitors(knowledge.competitors as CompetitorRow[])
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    adminFetch('/api/admin/brand-advisor')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data && typeof data === 'object') {
          applyAdvisorData(data as Record<string, unknown>)
        }
      })
      .catch(() => {
        if (!cancelled) setEngineLabel('Deterministik Motor')
      })
      .finally(() => {
        if (!cancelled) setStatusLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [adminFetch, applyAdvisorData])

  const handleRefreshStatus = async () => {
    setStatusLoading(true)
    try {
      const res = await adminFetch('/api/admin/brand-advisor')
      if (!res.ok) return
      const data = (await res.json()) as Record<string, unknown>
      applyAdvisorData(data)
    } catch {
      setEngineLabel('Deterministik Motor')
    } finally {
      setStatusLoading(false)
    }
  }

  useEffect(() => {
    if (propProducts && propProducts.length > 0) return
    let cancelled = false
    adminFetch('/api/admin/products')
      .then((res) => (res.ok ? res.json() : []))
      .then((items) => {
        if (!cancelled && Array.isArray(items)) {
          setFallbackProducts(items)
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [adminFetch, propProducts])

  const handleSelectProduct = (productId: string) => {
    setSelectedProductId(productId)
    if (!productId) return
    const match = productList.find((p) => getProductDisplayFields(p).id === productId)
    if (!match) return
    const info = getProductDisplayFields(match)

    const combinedLabel = info.code ? `${info.code} — ${info.name}` : info.name
    setProductName(combinedLabel)
    if (info.price > 0) setTargetPrice(String(info.price))
    if (info.notes) setNeutralNotes(info.notes)

    // İsimden seri tahmini
    const upper = `${info.code} ${info.name} ${info.category}`.toUpperCase()
    if (upper.includes('ÖZEL SERİ') || upper.includes('OZEL SERI')) setSeriesName('PN Özel Seri')
    else if (upper.includes('PIEN LUXURY')) setSeriesName('Pien Luxury')
    else if (upper.includes('PIEN INTENSE')) setSeriesName('Pien Intense')
    else if (upper.includes('AŞIK') || upper.includes('ASIK')) setSeriesName('Aşık Parfüm')
    else if (upper.includes('PIEN')) setSeriesName('Pien Serisi')
    else setSeriesName('PN')
  }

  const toggleAllTitck = (checked: boolean) => {
    setTitck({
      responsiblePerson: checked,
      nominalVolume: checked,
      paoOrExpiry: checked,
      flammabilityWarning: checked,
      batchLotNo: checked,
      inciAndAllergens: checked,
    })
  }

  const localUnitEconomics = useMemo(() => {
    const vol = Math.max(1, parseFloat(volumeMl) || 50)
    const ess = Math.max(1, Math.min(100, parseFloat(essencePercent) || 20))
    const price = Math.max(0, parseFloat(targetPrice) || 0)
    const pureEssenceMl = Number(((vol * ess) / 100).toFixed(2))
    const pricePerMl = Number((price / vol).toFixed(2))
    const pricePerPureEssenceMl = pureEssenceMl > 0 ? Number((price / pureEssenceMl).toFixed(2)) : 0
    return { pricePerMl, pureEssenceMl, pricePerPureEssenceMl }
  }, [volumeMl, essencePercent, targetPrice])

  const normalizeAuditResponse = (raw: Record<string, unknown>): AuditResult => {
    const gateRaw = (raw.legalGate ?? raw.gate ?? {}) as Record<string, unknown>
    const econRaw = (raw.unitEconomics ?? raw.economics ?? {}) as Record<string, unknown>

    const smkViolations = Array.isArray(gateRaw.smkViolations)
      ? (gateRaw.smkViolations as string[])
      : Array.isArray(raw.smkViolations)
      ? (raw.smkViolations as string[])
      : []

    const missingTitckItems = Array.isArray(gateRaw.missingTitckItems)
      ? (gateRaw.missingTitckItems as string[])
      : Array.isArray(raw.missingTitckItems)
      ? (raw.missingTitckItems as string[])
      : []

    const passed =
      typeof gateRaw.passed === 'boolean'
        ? gateRaw.passed
        : smkViolations.length === 0 && missingTitckItems.length === 0

    const rubricsRaw = Array.isArray(raw.rubrics)
      ? raw.rubrics
      : Array.isArray(raw.dimensions)
      ? raw.dimensions
      : []

    const rubrics: RubricDimension[] = rubricsRaw.map((item: unknown, idx: number) => {
      const r = (item ?? {}) as Record<string, unknown>
      return {
        key: String(r.key ?? r.id ?? `dim-${idx}`),
        title: String(r.title ?? r.name ?? `Boyut ${idx + 1}`),
        status: normalizeRubricStatus(r.status ?? r.level),
        score: (r.score as number | string | undefined) ?? undefined,
        summary: String(r.summary ?? r.note ?? r.description ?? ''),
        details: Array.isArray(r.details) ? (r.details as string[]) : undefined,
      }
    })

    const priorityActions = Array.isArray(raw.priorityActions)
      ? (raw.priorityActions as string[]).slice(0, 3)
      : Array.isArray(raw.actions)
      ? (raw.actions as string[]).slice(0, 3)
      : []

    return {
      legalGate: {
        passed,
        statusLabel: String(gateRaw.statusLabel ?? (passed ? 'GEÇTİ' : 'REVİZYON ZORUNLU')),
        smkViolations,
        missingTitckItems,
      },
      unitEconomics: {
        pricePerMl: Number(econRaw.pricePerMl ?? localUnitEconomics.pricePerMl),
        pureEssenceMl: Number(econRaw.pureEssenceMl ?? localUnitEconomics.pureEssenceMl),
        pricePerPureEssenceMl: Number(
          econRaw.pricePerPureEssenceMl ?? localUnitEconomics.pricePerPureEssenceMl
        ),
        anomalies: Array.isArray(econRaw.anomalies) ? (econRaw.anomalies as string[]) : [],
      },
      rubrics,
      priorityActions,
      aiCommentary:
        typeof raw.aiCommentary === 'string'
          ? raw.aiCommentary
          : typeof raw.strategicComment === 'string'
          ? raw.strategicComment
          : typeof raw.commentary === 'string'
          ? raw.commentary
          : undefined,
      engine: typeof raw.engine === 'string' ? raw.engine : undefined,
    }
  }

  const handleRunAudit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!productName.trim()) {
      showMsg('error', 'Lütfen ürün adı veya kodu girin.')
      return
    }
    setAuditing(true)
    try {
      const res = await adminFetch('/api/admin/brand-advisor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'audit',
          seriesName,
          productName: productName.trim(),
          notes: neutralNotes.trim(),
          volumeMl: Number(volumeMl) || 50,
          essencePercent: Number(essencePercent) || 20,
          priceTl: Number(targetPrice) || 0,
          packagingNote: packagingNote.trim(),
          labelDraft: labelDraft.trim(),
          isHeroSku: isHeroCandidate,
          titckChecks: titck,
        }),
      })

      const data = (await res.json()) as Record<string, unknown>
      if (!res.ok) {
        showMsg('error', String(data.error ?? 'Denetim çalıştırılamadı.'))
        return
      }

      if (data.engine || data.provider) {
        setEngineLabel(extractEngineLabel(data))
      }

      const normalized = normalizeAuditResponse(data)
      setAuditResult(normalized)
      showMsg(
        normalized.legalGate.passed ? 'success' : 'error',
        normalized.legalGate.passed
          ? 'Denetim tamamlandı: Hukuk Kapısı geçildi.'
          : 'Denetim tamamlandı: Hukuk/Mevzuat revizyonu gerekiyor.'
      )
    } catch {
      showMsg('error', 'Marka Danışmanı API bağlantısı kurulamadı.')
    } finally {
      setAuditing(false)
    }
  }

  const sendChatMessage = async (textOverride?: string) => {
    const content = (textOverride ?? chatInput).trim()
    if (!content || chatLoading) return

    const userMsg: ChatMessage = {
      id: nextMessageId('u'),
      role: 'user',
      content,
      timestamp: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
    }

    const nextHistory = [...messages, userMsg]
    setMessages(nextHistory)
    if (!textOverride) setChatInput('')
    setChatLoading(true)

    try {
      const res = await adminFetch('/api/admin/brand-advisor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'chat',
          message: content,
          history: nextHistory
            .filter((m) => m.id !== 'welcome')
            .map((m) => ({ role: m.role, content: m.content })),
        }),
      })

      const data = (await res.json()) as Record<string, unknown>
      if (!res.ok) {
        showMsg('error', String(data.error ?? 'Danışman yanıt veremedi.'))
        return
      }

      if (data.engine || data.provider) {
        setEngineLabel(extractEngineLabel(data))
      }

      const replyText = String(data.reply ?? data.answer ?? data.message ?? data.content ?? '').trim()
      const loadedModules = Array.isArray(data.loadedModules)
        ? (data.loadedModules as string[])
        : Array.isArray(data.modules)
        ? (data.modules as string[])
        : []

      const assistantMsg: ChatMessage = {
        id: nextMessageId('a'),
        role: 'assistant',
        content: replyText || 'Yanıt alınamadı.',
        loadedModules,
        engine: typeof data.engine === 'string' ? data.engine : undefined,
        timestamp: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
      }

      setMessages((prev) => [...prev, assistantMsg])
    } catch {
      showMsg('error', 'AI Marka Danışmanı ile iletişim kurulamadı.')
    } finally {
      setChatLoading(false)
    }
  }

  const checkedCount = Object.values(titck).filter(Boolean).length

  return (
    <div className="space-y-6">
      {/* Üst Başlık & Motor Durum Rozeti */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
              <ShieldCheck size={22} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-lg font-bold text-gray-900">
                  PN Marka Danışmanı (Bilimsel &amp; Mevzuat)
                </h2>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${getEngineBadgeClass(
                    engineLabel
                  )}`}
                >
                  <Cpu size={12} />
                  {statusLoading ? 'Motor Kontrol Ediliyor...' : engineLabel}
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                6769 SMK Marka İhlal Kalkanı, TİTCK Madde 22 Kozmetik Mevzuatı, Birim Ekonomi Anomali Tespiti ve 5 Ekol Marka Mimarisi
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRefreshStatus}
            disabled={statusLoading}
            className="self-start lg:self-auto px-3.5 py-2 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-xl text-xs font-semibold text-gray-700 flex items-center gap-2 transition-colors disabled:opacity-50"
          >
            <RefreshCw size={14} className={statusLoading ? 'animate-spin' : ''} />
            Motoru Yenile
          </button>
        </div>

        {/* 3 Alt Sekme Pill Navigasyonu */}
        <div className="mt-5 pt-4 border-t border-gray-100 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSubTab('audit')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors ${
              subTab === 'audit'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <Scale size={14} /> 1. Ürün &amp; Etiket Denetimi
          </button>

          <button
            type="button"
            onClick={() => setSubTab('chat')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors ${
              subTab === 'chat'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <Sparkles size={14} /> 2. AI Marka Danışmanı
          </button>

          <button
            type="button"
            onClick={() => setSubTab('knowledge')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors ${
              subTab === 'knowledge'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <BookOpen size={14} /> 3. Bilgi &amp; Kural Mimarisi
          </button>
        </div>
      </div>

      {/* ===================== 1. ÜRÜN & ETİKET DENETİMİ ===================== */}
      {subTab === 'audit' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Sol: Denetim Formu */}
          <form
            onSubmit={handleRunAudit}
            className="xl:col-span-7 bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-5"
          >
            <div className="flex items-center justify-between gap-2 border-b border-gray-100 pb-3">
              <div>
                <h3 className="font-semibold text-gray-900 text-sm">Ürün &amp; Etiket Denetim Formu</h3>
                <p className="text-xs text-gray-500">
                  Mevcut katalogdan ürün seçin veya yeni lansman taslağını manuel girin.
                </p>
              </div>
            </div>

            {/* Hızlı Ürün Seçme Dropdown'ı */}
            <div className="bg-indigo-50/50 border border-indigo-100 rounded-xl p-4">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className="block text-xs font-semibold text-indigo-900">
                  Katalogdan Hızlı Ürün Seç (Opsiyonel)
                </label>
                {selectedProductId && (
                  <button
                    type="button"
                    onClick={() => setSelectedProductId('')}
                    className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
                  >
                    <RotateCcw size={11} /> Seçimi Temizle
                  </button>
                )}
              </div>
              <select
                value={selectedProductId}
                onChange={(e) => handleSelectProduct(e.target.value)}
                className="w-full bg-white border border-indigo-200 rounded-xl px-3 py-2.5 text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">— Katalogdan ürün seçerek alanları otomatik doldurun ({productList.length} ürün) —</option>
                {productList.map((p) => {
                  const info = getProductDisplayFields(p)
                  return (
                    <option key={info.id} value={info.id}>
                      {info.code ? `[${info.code}] ` : ''}
                      {info.name || 'İsimsiz Ürün'}
                      {info.price > 0 ? ` — ${info.price} TL` : ''}
                    </option>
                  )
                })}
              </select>
            </div>

            {/* Temel Ürün Alanları */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Seri Adı *</label>
                <select
                  value={seriesName}
                  onChange={(e) => setSeriesName(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {SERIES_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Ürün Adı / Kodu *</label>
                <input
                  type="text"
                  required
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  placeholder="Örn: PN 204 — Siyah Amber & Sedir"
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Nötr Koku Notaları (Rakip marka adı olmadan)
              </label>
              <input
                type="text"
                value={neutralNotes}
                onChange={(e) => setNeutralNotes(e.target.value)}
                placeholder="Örn: Bergamot, Safran, Gül, Ud Ağacı, Beyaz Misk"
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {/* Sayısal Alanlar */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Hacim (ml) *</label>
                <input
                  type="number"
                  min={1}
                  step="1"
                  required
                  value={volumeMl}
                  onChange={(e) => setVolumeMl(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm font-semibold text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Esans Oranı (%) *</label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  step="0.5"
                  required
                  value={essencePercent}
                  onChange={(e) => setEssencePercent(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm font-semibold text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Hedef Satış Fiyatı (TL) *</label>
                <input
                  type="number"
                  min={1}
                  step="1"
                  required
                  value={targetPrice}
                  onChange={(e) => setTargetPrice(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm font-semibold text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            {/* Şişe / Kapak / Kutu + Hero SKU */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Şişe / Kapak / Kutu Notu (DBA Kontrolü)
                </label>
                <input
                  type="text"
                  value={packagingNote}
                  onChange={(e) => setPackagingNote(e.target.value)}
                  placeholder="Örn: Kalın tabanlı şeffaf şişe, siyah manyetik kapak, kabartmalı kutu"
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <button
                type="button"
                onClick={() => setIsHeroCandidate((prev) => !prev)}
                className={`h-[42px] px-3.5 rounded-xl border text-xs font-semibold flex items-center justify-between transition-colors ${
                  isHeroCandidate
                    ? 'bg-indigo-50 border-indigo-300 text-indigo-800'
                    : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <Award size={14} className={isHeroCandidate ? 'text-indigo-600' : 'text-gray-400'} />
                  Hero SKU Adayı
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    isHeroCandidate ? 'bg-indigo-600 text-white' : 'bg-gray-200 text-gray-600'
                  }`}
                >
                  {isHeroCandidate ? 'EVET' : 'HAYIR'}
                </span>
              </button>
            </div>

            {/* Etiket Metni Taslağı */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Etiket / Ürün Açıklaması Taslağı (SMK &amp; İddia Taraması)
              </label>
              <textarea
                rows={3}
                value={labelDraft}
                onChange={(e) => setLabelDraft(e.target.value)}
                placeholder="Ön/arka etiket metni veya ürün sayfası açıklama taslağını yapıştırın..."
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {/* TİTCK Madde 22 6 Zorunlu Etiket Kutucuğu */}
            <div className="bg-gray-50 border border-gray-200 rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-bold text-gray-900">
                    TİTCK Madde 22 — 6 Zorunlu Etiket Unsuru ({checkedCount}/6)
                  </h4>
                  <p className="text-[11px] text-gray-500">
                    Ambalaj üzerinde eksiksiz bulunan maddeleri işaretleyin.
                  </p>
                </div>
                <div className="flex items-center gap-2 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => toggleAllTitck(true)}
                    className="text-indigo-600 hover:underline"
                  >
                    Tümünü İşaretle
                  </button>
                  <span className="text-gray-300">|</span>
                  <button
                    type="button"
                    onClick={() => toggleAllTitck(false)}
                    className="text-gray-500 hover:underline"
                  >
                    Temizle
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {TITCK_FIELDS.map((field) => {
                  const checked = titck[field.key]
                  return (
                    <button
                      key={field.key}
                      type="button"
                      onClick={() => setTitck((prev) => ({ ...prev, [field.key]: !prev[field.key] }))}
                      className={`text-left p-2.5 rounded-xl border transition-colors flex items-start gap-2.5 ${
                        checked
                          ? 'bg-white border-emerald-200 text-gray-900 shadow-2xs'
                          : 'bg-white/60 border-gray-200 text-gray-600 hover:bg-white'
                      }`}
                    >
                      {checked ? (
                        <CheckSquare size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <Square size={16} className="text-gray-400 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-semibold leading-tight">{field.label}</div>
                        <div className="text-[11px] text-gray-400 mt-0.5 leading-tight">{field.hint}</div>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={auditing}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-3 px-5 rounded-xl text-sm font-semibold shadow-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {auditing ? (
                <>
                  <RefreshCw size={16} className="animate-spin" />
                  Denetim Çalıştırılıyor...
                </>
              ) : (
                <>
                  <ShieldCheck size={16} />
                  Denetle (SMK + TİTCK + 5 Ekol)
                </>
              )}
            </button>
          </form>

          {/* Sağ: Denetim Sonuç Kartı */}
          <div className="xl:col-span-5 space-y-5">
            {/* Canlı Birim Ekonomi Önizleme (her zaman görünür) */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-gray-900 text-sm flex items-center gap-2">
                  <Calculator size={16} className="text-indigo-600" />
                  Birim Ekonomi Özeti
                </h3>
                <span className="text-[11px] font-medium text-gray-400">
                  {auditResult ? 'Denetim Çıktısı' : 'Canlı Hesaplama'}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="bg-gray-50 border border-gray-200 rounded-xl p-3">
                  <div className="text-[11px] text-gray-500 font-medium">TL / ml</div>
                  <div className="text-base font-bold text-gray-900 mt-0.5">
                    {(auditResult?.unitEconomics.pricePerMl ?? localUnitEconomics.pricePerMl).toFixed(2)} ₺
                  </div>
                </div>
                <div className="bg-gray-50 border border-gray-200 rounded-xl p-3">
                  <div className="text-[11px] text-gray-500 font-medium">Saf Esans</div>
                  <div className="text-base font-bold text-indigo-700 mt-0.5">
                    {(auditResult?.unitEconomics.pureEssenceMl ?? localUnitEconomics.pureEssenceMl).toFixed(2)} ml
                  </div>
                </div>
                <div className="bg-gray-50 border border-gray-200 rounded-xl p-3">
                  <div className="text-[11px] text-gray-500 font-medium">TL / Saf Esans</div>
                  <div className="text-base font-bold text-gray-900 mt-0.5">
                    {(
                      auditResult?.unitEconomics.pricePerPureEssenceMl ??
                      localUnitEconomics.pricePerPureEssenceMl
                    ).toFixed(2)}{' '}
                    ₺
                  </div>
                </div>
              </div>

              {auditResult && auditResult.unitEconomics.anomalies.length > 0 && (
                <div className="mt-3 p-3 rounded-xl bg-amber-50 border border-amber-200 space-y-1">
                  <div className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                    <AlertTriangle size={14} className="text-amber-600" />
                    Fiyat &amp; Konumlandırma Anomali Uyarıları
                  </div>
                  <ul className="list-disc pl-4 text-xs text-amber-800 space-y-0.5">
                    {auditResult.unitEconomics.anomalies.map((a, i) => (
                      <li key={i}>{a}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {!auditResult ? (
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-10 text-center">
                <Scale size={32} className="mx-auto text-gray-300 mb-3" />
                <p className="text-sm font-semibold text-gray-700">Denetim Henüz Çalıştırılmadı</p>
                <p className="text-xs text-gray-500 mt-1">
                  Soldaki formu doldurup <strong>&ldquo;Denetle (SMK + TİTCK + 5 Ekol)&rdquo;</strong> butonuna bastığınızda Eleyici Hukuk Kapısı, 4 Boyutlu Rubrik ve İlk 3 Öncelikli Aksiyon burada görünecektir.
                </p>
              </div>
            ) : (
              <>
                {/* Eleyici Hukuk Kapısı Bandı */}
                <div
                  className={`rounded-2xl border p-5 shadow-sm ${
                    auditResult.legalGate.passed
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                      : 'bg-rose-50 border-rose-200 text-rose-950'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      {auditResult.legalGate.passed ? (
                        <CheckCircle2 size={20} className="text-emerald-600 shrink-0" />
                      ) : (
                        <XCircle size={20} className="text-rose-600 shrink-0" />
                      )}
                      <div>
                        <div className="text-[11px] font-bold uppercase tracking-wider opacity-75">
                          Eleyici Hukuk Kapısı (SMK + TİTCK)
                        </div>
                        <div className="text-base font-extrabold">
                          {auditResult.legalGate.passed ? 'GEÇTİ' : 'REVİZYON ZORUNLU'}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                        auditResult.legalGate.passed
                          ? 'bg-emerald-600 text-white'
                          : 'bg-rose-600 text-white'
                      }`}
                    >
                      {auditResult.legalGate.statusLabel}
                    </span>
                  </div>

                  {auditResult.legalGate.smkViolations.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-rose-200/70">
                      <div className="text-xs font-bold text-rose-900 mb-1">SMK / Marka İhlali Bulguları:</div>
                      <ul className="list-disc pl-4 text-xs text-rose-800 space-y-0.5">
                        {auditResult.legalGate.smkViolations.map((v, i) => (
                          <li key={i}>{v}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {auditResult.legalGate.missingTitckItems.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-rose-200/70">
                      <div className="text-xs font-bold text-rose-900 mb-1">Eksik TİTCK Madde 22 Unsurları:</div>
                      <ul className="list-disc pl-4 text-xs text-rose-800 space-y-0.5">
                        {auditResult.legalGate.missingTitckItems.map((m, i) => (
                          <li key={i}>{m}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* 4 Boyutlu Rubrik Kartları */}
                {auditResult.rubrics.length > 0 && (
                  <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-3">
                    <h3 className="font-semibold text-gray-900 text-sm flex items-center gap-2">
                      <Layers size={16} className="text-indigo-600" />
                      4 Boyutlu Rubrik Değerlendirmesi
                    </h3>

                    <div className="grid grid-cols-1 gap-3">
                      {auditResult.rubrics.map((rubric) => (
                        <div
                          key={rubric.key}
                          className={`rounded-xl border p-3.5 ${getRubricCardBorder(rubric.status)}`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <span className="text-xs font-bold text-gray-900">{rubric.title}</span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getRubricBadgeStyle(
                                rubric.status
                              )}`}
                            >
                              {rubric.status}
                            </span>
                          </div>
                          {rubric.summary && (
                            <p className="text-xs text-gray-700 leading-relaxed">{rubric.summary}</p>
                          )}
                          {rubric.details && rubric.details.length > 0 && (
                            <ul className="mt-1.5 list-disc pl-4 text-[11px] text-gray-600 space-y-0.5">
                              {rubric.details.map((d, i) => (
                                <li key={i}>{d}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* İlk 3 Öncelikli Aksiyon */}
                {auditResult.priorityActions.length > 0 && (
                  <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-3">
                    <h3 className="font-semibold text-gray-900 text-sm">İlk 3 Öncelikli Aksiyon</h3>
                    <ol className="space-y-2">
                      {auditResult.priorityActions.map((act, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2.5 bg-gray-50 border border-gray-200 rounded-xl p-3 text-xs text-gray-800"
                        >
                          <span className="w-5 h-5 rounded-full bg-indigo-600 text-white font-bold text-[11px] flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <span className="leading-relaxed">{act}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}

                {/* AI Stratejik Yorum Kutusu */}
                {auditResult.aiCommentary && (
                  <div className="bg-indigo-50/70 rounded-2xl border border-indigo-200 p-5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-indigo-900 flex items-center gap-1.5">
                        <Sparkles size={14} className="text-indigo-600" />
                        AI Stratejik Yorum
                      </span>
                      {auditResult.engine && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white text-indigo-700 border border-indigo-200">
                          {auditResult.engine}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-indigo-950 whitespace-pre-wrap leading-relaxed">
                      {auditResult.aiCommentary}
                    </p>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* ===================== 2. AI MARKA DANIŞMANI (CHAT) ===================== */}
      {subTab === 'chat' && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-4">
            <div>
              <h3 className="font-semibold text-gray-900 text-sm flex items-center gap-2">
                <MessageSquare size={16} className="text-indigo-600" />
                AI Marka Danışmanı (Kademeli Açılım)
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Sorunuza göre yalnızca ilgili mevzuat ve strateji modülleri dinamik olarak yüklenir.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setMessages((prev) => prev.slice(0, 1))}
              className="self-start sm:self-auto px-3 py-1.5 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-xl text-xs font-medium text-gray-600 flex items-center gap-1.5"
            >
              <RotateCcw size={12} /> Sohbeti Sıfırla
            </button>
          </div>

          {/* 4 Hazır Hızlı Soru Butonu */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q.label}
                type="button"
                disabled={chatLoading}
                onClick={() => sendChatMessage(q.prompt)}
                className="text-left p-3 bg-gray-50 hover:bg-indigo-50 border border-gray-200 hover:border-indigo-200 rounded-xl text-xs font-semibold text-gray-800 hover:text-indigo-800 transition-colors disabled:opacity-50"
              >
                <span className="block text-[10px] font-bold text-indigo-600 uppercase mb-0.5">
                  Hızlı Senaryo
                </span>
                {q.label}
              </button>
            ))}
          </div>

          {/* Mesaj Geçmişi */}
          <div className="bg-gray-50 border border-gray-200 rounded-2xl p-4 space-y-4 max-h-[480px] overflow-y-auto">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-3 text-xs leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-indigo-600 text-white rounded-br-sm'
                      : 'bg-white border border-gray-200 text-gray-800 rounded-bl-sm shadow-2xs'
                  }`}
                >
                  {msg.content}
                </div>

                {/* Modül Rozetleri & Zaman */}
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5 px-1">
                  <span className="text-[10px] text-gray-400">{msg.timestamp}</span>
                  {msg.role === 'assistant' && msg.engine && (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
                      {msg.engine}
                    </span>
                  )}
                  {msg.role === 'assistant' &&
                    msg.loadedModules &&
                    msg.loadedModules.map((mod) => (
                      <span
                        key={mod}
                        className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200"
                      >
                        Modül: {mod}
                      </span>
                    ))}
                </div>
              </div>
            ))}

            {chatLoading && (
              <div className="flex items-start">
                <div className="bg-white border border-gray-200 rounded-2xl px-4 py-3 text-xs text-gray-500 flex items-center gap-2">
                  <RefreshCw size={13} className="animate-spin text-indigo-600" />
                  İlgili modüller yükleniyor ve yanıt hazırlanıyor...
                </div>
              </div>
            )}
          </div>

          {/* Mesaj Gönderme Kutusu */}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              sendChatMessage()
            }}
            className="flex gap-2.5"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Marka stratejisi, TİTCK etiketi, SMK veya fiyatlandırma hakkında sorun..."
              className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={chatLoading || !chatInput.trim()}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-3 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors disabled:opacity-50"
            >
              <Send size={15} />
              Gönder
            </button>
          </form>
        </div>
      )}

      {/* ===================== 3. BİLGİ & KURAL MİMARİSİ ===================== */}
      {subTab === 'knowledge' && (
        <div className="space-y-6">
          {/* 2026 Saha Teşhisi Metrik Kartları */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {DEFAULT_DIAGNOSTICS.map((card) => (
              <div
                key={card.label}
                className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5"
              >
                <div className="text-xs font-medium text-gray-500">{card.label}</div>
                <div className="text-lg font-bold text-gray-900 mt-1">{card.value}</div>
                <div className="text-[11px] text-gray-500 mt-1 flex items-center gap-1">
                  <Info size={12} className="text-indigo-500 shrink-0" />
                  <span>{card.sub}</span>
                </div>
              </div>
            ))}
          </div>

          {/* 6 Seri Fiyat & Anomali Tablosu */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
            <div className="mb-4">
              <h3 className="font-semibold text-gray-900 text-sm">
                PN Parfüm 2026 Saha Teşhisi — 6 Seri Fiyat &amp; Anomali Matrisi
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Serilerin esans yoğunluğu, hacim ve TL/Saf Esans ml bazında portföy uyumu.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-gray-200 text-gray-500 uppercase text-[11px]">
                    <th className="py-2.5 pr-4 font-semibold">Seri</th>
                    <th className="py-2.5 pr-4 font-semibold">Konumlandırma</th>
                    <th className="py-2.5 pr-4 font-semibold">Esans</th>
                    <th className="py-2.5 pr-4 font-semibold">Hacim</th>
                    <th className="py-2.5 pr-4 font-semibold">Fiyat Bandı</th>
                    <th className="py-2.5 pr-4 font-semibold">TL / Saf Esans</th>
                    <th className="py-2.5 pr-4 font-semibold">Durum</th>
                    <th className="py-2.5 font-semibold">Teşhis Notu</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {seriesTable.map((s) => (
                    <tr key={s.name} className="hover:bg-gray-50/70">
                      <td className="py-3 pr-4 font-bold text-gray-900 whitespace-nowrap">{s.name}</td>
                      <td className="py-3 pr-4 text-gray-700">{s.positioning}</td>
                      <td className="py-3 pr-4 font-mono text-gray-800">{s.essencePct}</td>
                      <td className="py-3 pr-4 text-gray-700 whitespace-nowrap">{s.volumeMl}</td>
                      <td className="py-3 pr-4 font-semibold text-gray-900 whitespace-nowrap">{s.priceRange}</td>
                      <td className="py-3 pr-4 font-mono text-indigo-700 whitespace-nowrap">{s.pricePerPureMl}</td>
                      <td className="py-3 pr-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            s.status === 'Sağlıklı'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : s.status === 'Fiyat Anomalisi'
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {s.status}
                        </span>
                      </td>
                      <td className="py-3 text-gray-600 min-w-[200px]">{s.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 6 Modüler Kural Kartı */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-4">
            <div>
              <h3 className="font-semibold text-gray-900 text-sm">
                6 Modüler Kural Mimarisi (Progressive Disclosure)
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Her modül bağımsız kural seti taşır; detayı görmek için kartı açabilirsiniz.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {ruleModules.map((mod) => {
                const isOpen = expandedModuleId === mod.id
                return (
                  <div
                    key={mod.id}
                    className={`rounded-2xl border transition-colors ${
                      isOpen ? 'border-indigo-200 bg-indigo-50/30' : 'border-gray-200 bg-gray-50/50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedModuleId(isOpen ? '' : mod.id)}
                      className="w-full p-4 text-left flex items-start justify-between gap-3"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-100 text-indigo-700">
                            {mod.code}
                          </span>
                          <span className="text-[10px] font-medium text-gray-500">{mod.category}</span>
                        </div>
                        <div className="text-xs font-bold text-gray-900">{mod.title}</div>
                        <p className="text-[11px] text-gray-600 mt-1">{mod.summary}</p>
                      </div>
                      {isOpen ? (
                        <ChevronUp size={16} className="text-indigo-600 shrink-0 mt-1" />
                      ) : (
                        <ChevronDown size={16} className="text-gray-400 shrink-0 mt-1" />
                      )}
                    </button>

                    {isOpen && (
                      <div className="px-4 pb-4 pt-1 border-t border-indigo-100/80">
                        <ul className="list-disc pl-4 space-y-1 text-xs text-gray-700">
                          {mod.rules.map((rule, i) => (
                            <li key={i}>{rule}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {/* 6 Rakip Kıyaslama Tablosu */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
            <div className="mb-4">
              <h3 className="font-semibold text-gray-900 text-sm">
                6 Rakip Kıyaslama Matrisi (Global &amp; Türkiye Pazarı)
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Dossier, Oakcha, Zara, Mad Parfüm, Bargello ve Muscent karşısında PN konumlandırma dersleri.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-gray-200 text-gray-500 uppercase text-[11px]">
                    <th className="py-2.5 pr-4 font-semibold">Rakip</th>
                    <th className="py-2.5 pr-4 font-semibold">Segment</th>
                    <th className="py-2.5 pr-4 font-semibold">Şişe &amp; DBA Yaklaşımı</th>
                    <th className="py-2.5 pr-4 font-semibold">Fiyat &amp; Hacim</th>
                    <th className="py-2.5 font-semibold">PN Stratejik Çıkarımı</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {competitors.map((c) => (
                    <tr key={c.brand} className="hover:bg-gray-50/70">
                      <td className="py-3 pr-4 font-bold text-gray-900 whitespace-nowrap">{c.brand}</td>
                      <td className="py-3 pr-4 text-gray-700 whitespace-nowrap">{c.segment}</td>
                      <td className="py-3 pr-4 text-gray-600">{c.dbaAndBottle}</td>
                      <td className="py-3 pr-4 font-mono text-gray-800 whitespace-nowrap">
                        {c.pricingAndVolume}
                      </td>
                      <td className="py-3 text-gray-700 min-w-[220px]">{c.takeaway}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
