export type BrandAdvisorModuleId =
  | 'ekoller'
  | 'hukuk'
  | 'ambalaj'
  | 'fiyat'
  | 'butce'
  | 'marka-dili'

export interface BrandAdvisorModule {
  id: BrandAdvisorModuleId
  title: string
  category: string
  summary: string
  keyRules: string[]
  promptContext: string
  keywords: string[]
}

export interface DiagnosisMetric {
  label: string
  value: string
  status: 'ok' | 'warn' | 'risk'
}

export interface SeriesBenchmark {
  name: string
  ml: number | null
  concentration: string
  priceTl: number
  tlPerMl: number | null
  note: string
}

export interface DiagnosisSummary {
  brand: string
  foundedYear: number
  facility: string
  sourceOfTruth: string
  metrics: DiagnosisMetric[]
  series: SeriesBenchmark[]
}

export interface CompetitorBenchmark {
  brand: string
  market: string
  format: string
  priceBand: string
  strategy: string
}

export interface AuditInput {
  productName: string
  seriesName: string
  scentNotes?: string
  labelText?: string
  volumeMl: number
  concentrationPct: number
  priceTl: number
  cogsTl?: number
  bottleType?: string
  capType?: string
  boxType?: string
  channel?: string
  isHeroSku?: boolean
  allowsDiscoveryCoupon?: boolean
  hasResponsiblePerson: boolean
  hasVolumeLabel: boolean
  hasPaoOrExp: boolean
  hasWarnings: boolean
  hasLotNumber: boolean
  hasInciAllergens: boolean
}

export type RubricGrade = 'GEÇTİ' | 'İYİLEŞTİRME GEREKLİ' | 'KRİTİK RİSK'

export interface LegalGateResult {
  passed: boolean
  status: 'GEÇTİ' | 'REVİZYON ZORUNLU'
  matchedForbiddenTerms: string[]
  missingTitckFields: string[]
  notes: string[]
}

export interface UnitEconomicsResult {
  volumeMl: number
  concentrationPct: number
  priceTl: number
  tlPerMl: number
  pureEssenceMl: number
  tlPerPureEssenceMl: number
  pnMainSeriesTlPerMl: number
  pienIntenseTlPerMl: number
  deltaVsPnMainPct: number
  deltaVsPienIntensePct: number
  priceInversionRisk: boolean
  marginTrapRisk: boolean
  estimatedGrossMarginPct: number | null
  warnings: string[]
}

export interface RubricDimension {
  key: 'dba-cep' | 'blockbuster-cost' | 'pricing-economics' | 'viral-brand-voice'
  title: string
  framework: string
  grade: RubricGrade
  findings: string[]
}

export interface DeterministicAuditResult {
  passed: boolean
  status: 'GEÇTİ' | 'REVİZYON ZORUNLU'
  legalGate: LegalGateResult
  unitEconomics: UnitEconomicsResult
  rubric: RubricDimension[]
  topActions: string[]
}

export const BRAND_ADVISOR_MODULES: BrandAdvisorModule[] = [
  {
    id: 'ekoller',
    title: 'Bilimsel Pazarlama Ekolleri & Kırmızı Çizgiler',
    category: 'Strateji',
    summary:
      'Sharp (penetrasyon, DBA, CEP), Binet & Field (ESOV, Share of Search), Berger (STEPPS), Elberse (Blockbuster 15–85) ve Ritson (Teşhis → Strateji → Taktik, Bothism) sentez kuralları.',
    keyRules: [
      'Büyüme sadakatten çok penetrasyon (hafif ve seyrek alıcılar) ve Zihinsel/Fiziksel Erişilebilirlik ile gelir (Byron Sharp).',
      '15–85 Çift Katmanlı Portföy: 12–15 Hero SKU tam yatırım alır; 300+ arşiv/keşif SKU dijital katalog ve B2B/fason esnekliğinde tutulur (Elberse).',
      'Bothism: STP ile net niş konumlandırma yapılırken DBA ve CEP üzerinden kitle erişilebilirliği korunur (Ritson).',
      'Zorunlu protokol: Teşhis → Strateji (STP) → Taktik (4P) → Mevzuat Kapısı.',
      '4 Kırmızı Çizgi: SMK marka atfı yasağı, kör 60:40 bütçe yasağı, sürekli %50 indirim yasağı, doğrulanmamış veri uydurma yasağı.',
    ],
    promptContext:
      '[MODÜL: BİLİMSEL EKOL & PROTOKOL] Her yanıtı Teşhis -> Strateji (STP) -> Taktik (4P) -> Mevzuat Kapısı sırasıyla kur. Sharp (penetrasyon, DBA, CEP), Elberse (15-85: 12-15 Hero SKU odaklı, kalan arşiv/keşif SKU dijital/B2B), Ritson (Bothism, değer odaklı fiyat kaldıracı), Binet & Field (ESOV, Share of Search) ve Berger (STEPPS + davranışsal kalıntı) kurallarını uygula. Doğrulanmamış metrik veya uydurma sayı verme.',
    keywords: [
      'ekol',
      'strateji',
      'sharp',
      'ritson',
      'elberse',
      'binet',
      'field',
      'berger',
      'bothism',
      'hero',
      'sku',
      'portfoy',
      'penetrasyon',
      'stp',
      'teshis',
      'esov',
      'cep',
      'lansman',
      'buyume',
    ],
  },
  {
    id: 'hukuk',
    title: 'Hukuk, SMK ve TİTCK Uyum Kapısı',
    category: 'Mevzuat (Eleyici)',
    summary:
      '6769 SMK m. 7/3 ve 30/1, TTK m. 55, Reklam Yönetmeliği m. 12/2 ile TİTCK Kozmetik Yönetmeliği m. 22 kapsamında zorunlu eleyici güvenlik kapısı.',
    keyRules: [
      'Tanınmış marka adları ve çağrışımları ("muadil", "benzeri", "esinti", "ACQUA GIO", "DYLAN BLUE", "D.G CLASIK", Dior, Chanel vb.) ad, etiket, kartela ve SEO meta etiketlerinde KESİNLİKLE yasaktır.',
      'Özgün, koku profili/duygu temelli isim ve yalnızca `PN {kod}` biçimi kullanılır (SMK m. 7/3, TTK m. 55, L’Oréal v Bellure riski).',
      'Şişe/kutu/etikette iltibas yaratan taklit tasarım SMK m. 30/1 kapsamında cezai yaptırım doğurur.',
      'TİTCK m. 22 6 zorunlu etiket öğesi: Sorumlu Kişi (TR adres), Nominal Hacim (ml, <5 ml hariç), SKT/PAO, Yanıcılık/Güvenlik Uyarıları, Parti/Lot No, INCI + %0,001 eşiği üstü alerjenler (31 Temmuz 2026 kılavuzu).',
      'Piyasaya arz ön koşulları: ÜTS bildirimi, STE ataması, ISO 22716 GMP, ÜBD/PIF (10 yıl), CPSR, MSDS/IFRA. Eksikte karar: REVİZYON ZORUNLU.',
    ],
    promptContext:
      '[MODÜL: HUKUK & TİTCK KAPISI - ELEYİCİ] 6769 SMK m. 7/3 & 30/1, TTK m. 55, Reklam Yön. m. 12/2 gereği hiçbir rakip/tasarım parfüm adı, kısaltması veya "muadil/esinti/benzeri" ifadesi kullanılamaz; yalnızca `PN {kod}` ve nötr koku/duygu adları geçerlidir. TİTCK m. 22 (Sorumlu Kişi, Hacim, PAO/SKT, Yanıcılık Uyarısı, Lot No, INCI/Alerjen %0,001 eşiği) ve ÜTS/PIF/CPSR/IFRA eksikse öneriyi "ONAYLANMADI – REVİZYON ZORUNLU" olarak işaretle.',
    keywords: [
      'hukuk',
      'yasal',
      'mevzuat',
      'smk',
      'titck',
      'ttk',
      'etiket',
      'isim',
      'ad',
      'marka',
      'reklam',
      'telif',
      'taklit',
      'muadil',
      'esinti',
      'benzeri',
      'inci',
      'alerjen',
      'uts',
      'pif',
      'cpsr',
      'ifra',
      'lot',
      'pao',
      'sorumlu',
      'guvenlik',
    ],
  },
  {
    id: 'ambalaj',
    title: 'Ambalaj, Şişe, Kapak ve DBA Mimarisi',
    category: 'Ürün & Tasarım',
    summary:
      'Tek tip ikonik cam gövde ekonomisi, katmanlı kapak mühendisliği, sade ön etiket ve Berger uyumlu unboxing deneyimi.',
    keyRules: [
      'Dossier ekonomisi & Sharp DBA: Yüzlerce kalıp yerine tek tip yüksek kaliteli ikonik cam şişe gövdesi kullanılır.',
      'Katmanlı kapak: Giriş/keşif serilerinde sağlam standart kapak; yalnızca Hero SKU ve Extrait serilerde manyetik Zamac kapak.',
      '6 farklı renk paleti dağınıklığından 1 ana renk + 1 ikincil ton kurumsal standardına geçilir.',
      'Ön etiket: Sade tipografi, PN logosu, özgün ad/kod, koku ailesi ve en fazla 3 çekirdek nota; arka/kutu tabanında TİTCK m. 22 tam bloğu.',
      'Unboxing (Berger): Sert mukavva kutu, koku piramidi ve hikâye kartı, 2 ml komşu numune ve CEP kullanım kılavuzu kartı.',
    ],
    promptContext:
      '[MODÜL: AMBALAJ & DBA] Dossier/Sharp ilkesiyle tek tip ikonik cam şişe gövdesi öner; Hero/Extrait dışında manyetik Zamac kapak maliyetine girme. 6 dağınık renk paletini 1 ana + 1 ikincil tona indir. Ön etikette sadece PN logosu, özgün kod/ad, aile ve max 3 nota; arkada TİTCK m.22 bloğu. Kutu içine koku piramidi kartı, 2 ml komşu numune ve CEP kartı koy.',
    keywords: [
      'ambalaj',
      'sise',
      'kapak',
      'zamac',
      'kutu',
      'dba',
      'renk',
      'tasarim',
      'unboxing',
      'etiket',
      'tipografi',
      'palet',
      'cam',
      'kart',
      'numune',
    ],
  },
  {
    id: 'fiyat',
    title: 'Fiyatlandırma, Birim Ekonomi & Portföy Mimarisi',
    category: 'Finans & Portföy',
    summary:
      'Çift boyutlu birim fiyat (TL/ml ve TL/saf esans ml), fiyat-yoğunluk hiyerarşisi, Keşif Kutusu marj tuzağı önlemi ve kanal koruma.',
    keyRules: [
      'Çift metrik zorunlu: TL/ml ve TL/(saf esans ml) birlikte hesaplanır.',
      'Yoğunluk arttıkça (EDP %20 → Extrait %30) TL/ml düşemez; Pien Intense 60 ml 749 TL (12,48 TL/ml) vs PN 50 ml 699 TL (13,98 TL/ml) fiyat tersine dönmesi yasaktır.',
      'COGS (cam, kapak, kutu, esans/alkol, kargo, pazaryeri komisyonu) doğrulanmadan fiyat/kampanya onaylanmaz.',
      '690 TL Keşif Kutusu kuponunun 699 TL standart 50 ml şişede koşulsuz mahsubu marj tuzağıdır; sadece min. sepet, 100 ml, Extrait veya ikili setlerde geçerli kılınır.',
      'Sürekli "2. ürün %50 indirim" yerine "Koku Gardırobu" set mimarisi uygulanır; bayi/B2B ("A PN SERIES") fiyat koruma marjı gözetilir.',
    ],
    promptContext:
      '[MODÜL: FİYAT & BİRİM EKONOMİ] Her fiyat kararında TL/ml ve TL/(saf esans ml) hesapla. PN Ana Seri (699 TL/50ml = 13,98 TL/ml) ve Pien Intense (749 TL/60ml = 12,48 TL/ml) anomalisini tekrarlama; Extrait (%25+) fiyatını daha düşük tutma. 690 TL Keşif Kutusu kuponunu 750 TL altı ürünlere koşulsuz açma (marj tuzağı). Sürekli %50 indirim yerine Koku Gardırobu setleri kur; B2B/bayi fiyat korumasını kontrol et.',
    keywords: [
      'fiyat',
      'fiyatlandirma',
      'marj',
      'cogs',
      'maliyet',
      'ml',
      'esans',
      'yogunluk',
      'extrait',
      'edp',
      'kupon',
      'kesif',
      'indirim',
      'kampanya',
      'set',
      'gardirop',
      'bayi',
      'b2b',
      'exw',
      'anomali',
      'karlilik',
    ],
  },
  {
    id: 'butce',
    title: 'Bütçe Dağılımı, CEP & Kanal Disiplini',
    category: 'Büyüme & Medya',
    summary:
      'Binet & Field bağlamsal Marka:Aktivasyon oranları, kör 60:40 yasağı, CEP haritalama ve D2C trafik sızıntısı önleme.',
    keyRules: [
      'Kör 60:40 yasağı: Lansman 1–2. yıl %35 Marka : %65 Aktivasyon (yılda 5–10 puan markaya kayar); Genel %60:40; Olgun D2C %74:26; Yerleşik Küçük Marka %75:25.',
      'Performans sadece son-tık ROAS ile ölçülmez; ESOV, Share of Search (SoS) ve fiyat esnekliği birlikte izlenir.',
      '4 Ana CEP: Ofis/Günlük Kullanım, Akşam Daveti/Özel Gece, Yaz/Ferahlık, Hediye/Keşif.',
      'Soğuk keşif paradoksu rakip adı anmadan Aura AI / Koku Bulucu testi, nota aileleri ve UGC ile çözülür.',
      'D2C siteden (pnparfume.com) Trendyol vb. pazaryerlerine dış link çıkışı yasaktır (trafik kaçağı ve marj erimesi).',
    ],
    promptContext:
      '[MODÜL: BÜTÇE & KANAL DİSİPLİNİ] Kör 60:40 bütçe önerme: yeni lansmanda 35:65, olgun D2C’de 74:26, yerleşik küçük markada 75:25 bağlamsal Marka:Aktivasyon oranı ver. ESOV ve Share of Search izle. İletişimi 4 CEP’e (Ofis, Akşam, Yaz, Hediye) bağla. Soğuk keşfi Aura AI / Koku Bulucu ile çöz; D2C siteden Trendyol’a link çıkışını kesinlikle engelle.',
    keywords: [
      'butce',
      'medya',
      'reklam',
      'roas',
      'aktivasyon',
      'marka',
      'kanal',
      'd2c',
      'trendyol',
      'pazaryeri',
      'trafik',
      'aura',
      'koku bulucu',
      'cep',
      'sos',
      'esov',
      '60:40',
      '35:65',
      '74:26',
    ],
  },
  {
    id: 'marka-dili',
    title: 'Marka Dili, STEPPS & Sosyal Kanıt',
    category: 'İletişim & İçerik',
    summary:
      'Zara/Dossier/Oakcha kıyasından çıkan özgün marka sesi, Berger STEPPS virallik unsurları ve D2C sosyal kanıt otomasyonu.',
    keyRules: [
      'Nötr koku piramidi ve duygu/konsept temelli özgün anlatım; asla "esinti/muadil" dili yok, yalnızca `PN {kod}` ve nota hikayesi.',
      'Berger STEPPS: Sosyal Para (şık keşif), Tetikleyiciler (sabah/akşam rutini), Duygu (özgüven), Görünürlük (sergilenebilir şişe), Pratik Değer (şeffaf % esans/fiyat), Hikâye + Davranışsal Kalıntı.',
      'Oakcha & Dossier öğrenimi: Kalıcılık/esans oranı şeffaflığı ve sade lüks tipografi ile ucuz alternatif algısı kırılır.',
      'D2C sitede doğrulanmış müşteri yorumları ve UGC akışı otomatikleştirilerek soğuk trafik güveni tesis edilir.',
    ],
    promptContext:
      '[MODÜL: MARKA DİLİ & STEPPS] Rakip marka atfı olmadan duygu, nota piramidi ve zanaat odaklı rafine bir dil kur. Berger STEPPS (Sosyal Para, Tetikleyici, Duygu, Görünürlük, Pratik Değer, Hikaye) ve kutu içi davranışsal kalıntıyı güçlendir. D2C sitede UGC/yorum otomasyonu ile soğuk keşif güvenini artır.',
    keywords: [
      'dil',
      'marka dili',
      'icerik',
      'metin',
      'hikaye',
      'ugc',
      'yorum',
      'sosyal kanit',
      'stepps',
      'viral',
      'paylasim',
      'sosyal medya',
      'reels',
      'tiktok',
      'nota',
      'piramit',
      'ton',
      'koku',
    ],
  },
]

export const PN_DIAGNOSIS_SUMMARY: DiagnosisSummary = {
  brand: 'PN Parfüm (pnparfume.com)',
  foundedYear: 2002,
  facility: 'Silivri Laboratuvar Altyapısı',
  sourceOfTruth: '240826_guncellenmis-gruplamaile_9.xlsx',
  metrics: [
    {
      label: 'Üretim & Kuruluş Altyapısı',
      value: '2002 kuruluş, Silivri laboratuvarı, D2C + Bayi + B2B + Pazaryeri',
      status: 'ok',
    },
    {
      label: 'SKU & Katalog Dağınıklığı',
      value: '733 katalog / 400 tanıtım / 338 keşif havuzu (15–85 modele sadeleşmeli)',
      status: 'warn',
    },
    {
      label: 'Fiyat-Yoğunluk Anomalisi',
      value: 'PN 50 ml 13,98 TL/ml vs Pien Intense 60 ml 12,48 TL/ml (ters hiyerarşi)',
      status: 'risk',
    },
    {
      label: 'Keşif Kutusu Marj Tuzağı Riski',
      value: '690 TL (5×10 ml + 690 TL kupon) 699 TL şişede koşulsuz kullanılırsa marj erir',
      status: 'risk',
    },
    {
      label: 'Hukuki İsim & Etiket Kalıntıları',
      value: 'SMK m.7/3 marka atfı ve TİTCK m.22 / 2026 alerjen eşiği denetimi şart',
      status: 'risk',
    },
    {
      label: 'Ambalaj & Kimlik Dağınıklığı',
      value: '6 farklı renk paleti, standart dışı şişe/kapak, eksik HEX & tipografi kılavuzu',
      status: 'warn',
    },
    {
      label: 'D2C Sosyal Kanıt & Trafik Kaçağı',
      value: 'Yorum otomasyonu eksik; D2C siteden Trendyol’a çıkış linki trafiği sızdırıyor',
      status: 'risk',
    },
    {
      label: 'Pien Creative Hacim Belirsizliği',
      value: '1.490 TL fiyatlı serinin ml hacmi netleştirilmeli',
      status: 'warn',
    },
  ],
  series: [
    {
      name: 'Pien Serisi',
      ml: null,
      concentration: 'Standart EDP',
      priceTl: 599,
      tlPerMl: null,
      note: 'Giriş segmenti; hacim ve konumlandırma PN Ana Seri ile net ayrıştırılmalı.',
    },
    {
      name: 'PN Serisi (Ana Seri)',
      ml: 50,
      concentration: '%20 EDP',
      priceTl: 699,
      tlPerMl: 13.98,
      note: 'Çekirdek referans seri (69,90 TL / saf esans ml).',
    },
    {
      name: 'Pien Intense Serisi',
      ml: 60,
      concentration: '+%20 Yoğunluk',
      priceTl: 749,
      tlPerMl: 12.48,
      note: 'FİYAT ANOMALİSİ: Daha yüksek hacim/yoğunlukta TL/ml ana serinin altına düşüyor.',
    },
    {
      name: 'Pien Creative Serisi',
      ml: null,
      concentration: 'Niş / Özel',
      priceTl: 1490,
      tlPerMl: null,
      note: 'Hacim (ml) ve esans oranı katalogda acilen netleştirilmeli.',
    },
    {
      name: 'Pien Luxury Extrait Serisi',
      ml: 100,
      concentration: '%30 Extrait',
      priceTl: 2300,
      tlPerMl: 23.0,
      note: 'Üst segment Extrait (76,67 TL / saf esans ml); manyetik Zamac kapak hakkı taşır.',
    },
    {
      name: 'Keşif Kutusu',
      ml: 50,
      concentration: '5 × 10 ml Seçki',
      priceTl: 690,
      tlPerMl: 13.8,
      note: '690 TL kupon yalnızca min. sepet / 100 ml / Extrait / ikili setlerde geçerli olmalı.',
    },
  ],
}

export const COMPETITOR_BENCHMARKS: CompetitorBenchmark[] = [
  {
    brand: 'Dossier',
    market: 'Küresel D2C / ABD',
    format: '50 ml EDP (40–50 Hero SKU)',
    priceBand: '$39–$49 (Orta-Üst)',
    strategy: 'Tek tip şişe ekonomisi, şeffaf esans piramidi, temiz tasarım ve güçlü DBA.',
  },
  {
    brand: 'Oakcha',
    market: 'Niş / Bağımsız D2C',
    format: '50 ml / Extrait (80–100 SKU)',
    priceBand: 'Orta-Üst',
    strategy: 'Yüksek esans yoğunluğu (Extrait) şeffaflığı ve sosyal medya topluluğu.',
  },
  {
    brand: 'Zara',
    market: 'Küresel Hızlı Moda',
    format: '30–100 ml (Çok Geniş)',
    priceBand: 'Düşük-Orta',
    strategy: 'Ünlü parfümör işbirlikleri, tamamen yasal/özgün isimler, dev mağaza ağı.',
  },
  {
    brand: 'Mad Parfüm',
    market: 'Fiziksel Zincir / TR',
    format: '50 ml / 100 ml (300+ SKU)',
    priceBand: 'Ekonomik',
    strategy: 'Yüksek mağaza penetrasyonu ve fiziksel erişilebilirlik.',
  },
  {
    brand: 'Bargello',
    market: 'Kitle / Pazar / TR',
    format: '50 ml EDP (400+ SKU)',
    priceBand: 'Ekonomik',
    strategy: 'Kodlu satış sistemi, yaygın bayilik ve AVM kiosk ağı.',
  },
  {
    brand: 'Muscent',
    market: 'Niş / D2C / TR',
    format: '50 ml / 100 ml (Geniş)',
    priceBand: 'Orta',
    strategy: 'E-ticaret odaklı sadakat kurguları ve numune setleri.',
  },
]

function normalizeTr(text: string): string {
  return text
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
}

const LEGAL_TRIGGER_KEYWORDS = [
  'isim',
  'ad',
  'etiket',
  'reklam',
  'hukuk',
  'yasal',
  'mevzuat',
  'smk',
  'titck',
  'ttk',
  'telif',
  'marka',
  'muadil',
  'esinti',
  'benzeri',
  'taklit',
  'uts',
  'inci',
  'alerjen',
  'pif',
  'cpsr',
  'ifra',
  'kartela',
  'seo',
]

export function selectRelevantModules(query: string): BrandAdvisorModule[] {
  const normalized = normalizeTr(query || '')
  const mustIncludeHukuk = LEGAL_TRIGGER_KEYWORDS.some((kw) => {
    const pattern = new RegExp(`(^|[^a-z0-9])${kw}([^a-z0-9]|$)`, 'i')
    return pattern.test(normalized) || normalized.includes(kw)
  })

  const scored = BRAND_ADVISOR_MODULES.map((mod) => {
    let score = 0
    for (const kw of mod.keywords) {
      const normKw = normalizeTr(kw)
      if (normalized.includes(normKw)) {
        score += normKw.length >= 5 ? 2 : 1
      }
    }
    return { mod, score }
  })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)

  const selected: BrandAdvisorModule[] = scored.slice(0, 3).map((s) => s.mod)

  if (mustIncludeHukuk) {
    const hukukModule = BRAND_ADVISOR_MODULES.find((m) => m.id === 'hukuk')
    if (hukukModule && !selected.some((m) => m.id === 'hukuk')) {
      if (selected.length >= 3) {
        selected[selected.length - 1] = hukukModule
      } else {
        selected.push(hukukModule)
      }
    }
  }

  if (selected.length === 0) {
    const defaults = BRAND_ADVISOR_MODULES.filter(
      (m) => m.id === 'ekoller' || m.id === 'hukuk' || m.id === 'fiyat'
    )
    return defaults
  }

  return selected
}

const FORBIDDEN_MARKETING_AND_LUXURY_TERMS: Array<{
  term: string
  label: string
}> = [
  { term: 'muadil', label: 'muadil' },
  { term: 'muadili', label: 'muadili' },
  { term: 'benzeri', label: 'benzeri' },
  { term: 'esinti', label: 'esinti' },
  { term: 'esintisi', label: 'esintisi' },
  { term: 'ilham', label: 'ilham (tasarım atfı riski)' },
  { term: 'inspired', label: 'inspired' },
  { term: 'clone', label: 'clone' },
  { term: 'dupe', label: 'dupe' },
  { term: 'taklit', label: 'taklit' },
  { term: 'kopya', label: 'kopya' },
  { term: 'acqua gio', label: 'Acqua Gio' },
  { term: 'acqua di gio', label: 'Acqua di Giò' },
  { term: 'dylan blue', label: 'Dylan Blue' },
  { term: 'd.g', label: 'D.G' },
  { term: 'd&g', label: 'D&G' },
  { term: 'dolce gabbana', label: 'Dolce & Gabbana' },
  { term: 'sauvage', label: 'Sauvage' },
  { term: 'aventus', label: 'Aventus' },
  { term: 'baccarat', label: 'Baccarat' },
  { term: 'rouge 540', label: 'Rouge 540' },
  { term: 'creed', label: 'Creed' },
  { term: 'dior', label: 'Dior' },
  { term: 'chanel', label: 'Chanel' },
  { term: 'versace', label: 'Versace' },
  { term: 'tom ford', label: 'Tom Ford' },
  { term: 'ysl', label: 'YSL' },
  { term: 'yves saint laurent', label: 'Yves Saint Laurent' },
  { term: 'armani', label: 'Armani' },
  { term: 'gucci', label: 'Gucci' },
  { term: 'jo malone', label: 'Jo Malone' },
  { term: 'clasik', label: 'Clasik' },
  { term: 'bleu de', label: 'Bleu de' },
  { term: 'jadore', label: "J'adore" },
  { term: "j'adore", label: "J'adore" },
  { term: 'la vie est belle', label: 'La Vie Est Belle' },
  { term: 'lancome', label: 'Lancôme' },
  { term: 'paco rabanne', label: 'Paco Rabanne' },
  { term: 'one million', label: 'One Million' },
  { term: '1 million', label: '1 Million' },
  { term: 'invictus', label: 'Invictus' },
  { term: 'black opium', label: 'Black Opium' },
  { term: 'lost cherry', label: 'Lost Cherry' },
  { term: 'oud wood', label: 'Oud Wood' },
  { term: 'tobacco vanille', label: 'Tobacco Vanille' },
  { term: 'good girl', label: 'Good Girl' },
  { term: 'carolina herrera', label: 'Carolina Herrera' },
  { term: 'parfums de marly', label: 'Parfums de Marly' },
  { term: 'xerjoff', label: 'Xerjoff' },
  { term: 'erba pura', label: 'Erba Pura' },
  { term: 'kirke', label: 'Kirke' },
  { term: 'tiziana terenzi', label: 'Tiziana Terenzi' },
  { term: 'byredo', label: 'Byredo' },
  { term: 'le labo', label: 'Le Labo' },
  { term: 'santal 33', label: 'Santal 33' },
  { term: 'hermes', label: 'Hermès' },
  { term: 'burberry', label: 'Burberry' },
  { term: 'givenchy', label: 'Givenchy' },
  { term: 'jean paul gaultier', label: 'Jean Paul Gaultier' },
  { term: 'scandal', label: 'Scandal' },
  { term: 'montblanc', label: 'Montblanc' },
  { term: 'mugler', label: 'Mugler' },
  { term: 'kilian', label: 'Kilian' },
  { term: 'nishane', label: 'Nishane' },
  { term: 'hacivat', label: 'Hacivat' },
  { term: 'bvlgari', label: 'Bvlgari' },
  { term: 'delina', label: 'Delina' },
  { term: 'diptyque', label: 'Diptyque' },
  { term: 'amouage', label: 'Amouage' },
  { term: 'prada', label: 'Prada' },
  { term: 'valentino', label: 'Valentino' },
  { term: 'calvin klein', label: 'Calvin Klein' },
  { term: 'hugo boss', label: 'Hugo Boss' },
  { term: 'issey miyake', label: 'Issey Miyake' },
  { term: 'narciso rodriguez', label: 'Narciso Rodriguez' },
  { term: 'victoria secret', label: "Victoria's Secret" },
  { term: "victoria's secret", label: "Victoria's Secret" },
  { term: 'mfk', label: 'MFK' },
]

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function findForbiddenTerms(fields: Array<string | undefined>): string[] {
  const combinedRaw = fields.filter(Boolean).join(' ')
  const combinedNorm = normalizeTr(combinedRaw)
  const found = new Set<string>()

  for (const entry of FORBIDDEN_MARKETING_AND_LUXURY_TERMS) {
    const normTerm = normalizeTr(entry.term)
    const boundaryPattern = new RegExp(
      `(^|[^a-z0-9])${escapeRegex(normTerm)}([^a-z0-9]|$)`,
      'i'
    )
    if (boundaryPattern.test(combinedRaw.toLocaleLowerCase('tr-TR')) || boundaryPattern.test(combinedNorm)) {
      found.add(entry.label)
    }
  }

  return Array.from(found)
}

function round2(n: number): number {
  return Math.round(n * 100) / 100
}

export function runDeterministicAudit(input: AuditInput): DeterministicAuditResult {
  // 1. Hukuki Güvenlik Kapısı (Eleyici)
  const matchedForbiddenTerms = findForbiddenTerms([
    input.productName,
    input.seriesName,
    input.labelText,
    input.scentNotes,
  ])

  const titckChecks: Array<{ ok: boolean; label: string }> = [
    { ok: input.hasResponsiblePerson, label: 'Sorumlu Kişi adı/unvanı ve Türkiye adresi' },
    { ok: input.hasVolumeLabel, label: 'Nominal hacim (ml) ibaresi' },
    { ok: input.hasPaoOrExp, label: 'Minimum dayanma tarihi (SKT) veya PAO amblemi' },
    { ok: input.hasWarnings, label: 'Yanıcılık ve güvenlik uyarıları' },
    { ok: input.hasLotNumber, label: 'Parti / Lot numarası' },
    { ok: input.hasInciAllergens, label: 'INCI tam içerik listesi ve %0,001 eşiği üstü alerjenler' },
  ]

  const missingTitckFields = titckChecks.filter((c) => !c.ok).map((c) => c.label)
  const legalPassed = matchedForbiddenTerms.length === 0 && missingTitckFields.length === 0

  const legalNotes: string[] = []
  if (matchedForbiddenTerms.length > 0) {
    legalNotes.push(
      `6769 SMK m. 7/3, TTK m. 55 ve Reklam Yön. m. 12/2 ihlali riski: Tespit edilen yasaklı marka/çağrışım terimleri -> ${matchedForbiddenTerms.join(', ')}.`
    )
  }
  if (missingTitckFields.length > 0) {
    legalNotes.push(
      `TİTCK Kozmetik Yönetmeliği m. 22 eksik alanlar (${missingTitckFields.length}/6): ${missingTitckFields.join('; ')}.`
    )
  }
  if (legalPassed) {
    legalNotes.push(
      'SMK marka atfı ve TİTCK m. 22 etiket kapısından geçti; piyasaya arz öncesi ÜTS, PIF/ÜBD, CPSR ve IFRA dosyaları teyit edilmelidir.'
    )
  }

  const legalGate: LegalGateResult = {
    passed: legalPassed,
    status: legalPassed ? 'GEÇTİ' : 'REVİZYON ZORUNLU',
    matchedForbiddenTerms,
    missingTitckFields,
    notes: legalNotes,
  }

  // 2. Birim Ekonomi & Fiyat Anomalisi
  const PN_MAIN_TL_PER_ML = 13.98
  const PIEN_INTENSE_TL_PER_ML = 12.48

  const safeVolume = input.volumeMl > 0 ? input.volumeMl : 1
  const safeConcentration = input.concentrationPct > 0 ? input.concentrationPct : 1
  const tlPerMl = round2(input.priceTl / safeVolume)
  const pureEssenceMl = round2(safeVolume * (safeConcentration / 100))
  const tlPerPureEssenceMl = round2(input.priceTl / (pureEssenceMl > 0 ? pureEssenceMl : 1))

  const deltaVsPnMainPct = round2(((tlPerMl - PN_MAIN_TL_PER_ML) / PN_MAIN_TL_PER_ML) * 100)
  const deltaVsPienIntensePct = round2(
    ((tlPerMl - PIEN_INTENSE_TL_PER_ML) / PIEN_INTENSE_TL_PER_ML) * 100
  )

  const priceInversionRisk =
    (input.concentrationPct >= 25 && tlPerMl < 14) ||
    (input.concentrationPct > 20 && tlPerMl < PN_MAIN_TL_PER_ML)

  const marginTrapRisk = input.priceTl <= 750 && input.allowsDiscoveryCoupon === true

  const unitWarnings: string[] = []
  if (input.concentrationPct >= 25 && tlPerMl < 14) {
    unitWarnings.push(
      `FİYAT TERSİNE DÖNMESİ (KRİTİK): Extrait (%${input.concentrationPct}) yoğunluğunda birim fiyat ${tlPerMl} TL/ml (< 14 TL/ml); PN Ana Seri (13,98 TL/ml) ile yoğunluk-fiyat hiyerarşisi bozuluyor.`
    )
  } else if (input.concentrationPct > 20 && tlPerMl < PN_MAIN_TL_PER_ML) {
    unitWarnings.push(
      `Yoğunluk-fiyat uyarısı: %${input.concentrationPct} yoğunlukta ${tlPerMl} TL/ml fiyatı PN Ana Seri (13,98 TL/ml) altında kalıyor.`
    )
  }

  if (tlPerMl <= PIEN_INTENSE_TL_PER_ML) {
    unitWarnings.push(
      `Birim fiyat (${tlPerMl} TL/ml), sorunlu Pien Intense referansının (12,48 TL/ml) altında veya eşit; değer erozyonu riski var.`
    )
  }

  if (input.priceTl <= 750) {
    if (input.allowsDiscoveryCoupon === true) {
      unitWarnings.push(
        `MARJ TUZAĞI (KRİTİK): ${input.priceTl} TL fiyatlı üründe 690 TL Keşif Kutusu kuponunun koşulsuz uygulanması brüt marjı yok eder.`
      )
    } else if (input.allowsDiscoveryCoupon === undefined) {
      unitWarnings.push(
        `Marj tuzağı önlemi: ${input.priceTl} TL (≤ 750 TL) fiyat seviyesinde 690 TL Keşif Kutusu kuponu kesinlikle devre dışı bırakılmalı; kupon yalnızca min. sepet / 100 ml / Extrait / ikili setlere bağlanmalıdır.`
      )
    }
  }

  let estimatedGrossMarginPct: number | null = null
  if (typeof input.cogsTl === 'number' && input.cogsTl >= 0 && input.priceTl > 0) {
    estimatedGrossMarginPct = round2(((input.priceTl - input.cogsTl) / input.priceTl) * 100)
    if (estimatedGrossMarginPct < 45) {
      unitWarnings.push(
        `Düşük brüt marj (%${estimatedGrossMarginPct}): Kargo, ödeme komisyonu ve pazaryeri kesintileri sonrası net kârlılık tehlikede.`
      )
    }
  }

  const unitEconomics: UnitEconomicsResult = {
    volumeMl: input.volumeMl,
    concentrationPct: input.concentrationPct,
    priceTl: input.priceTl,
    tlPerMl,
    pureEssenceMl,
    tlPerPureEssenceMl,
    pnMainSeriesTlPerMl: PN_MAIN_TL_PER_ML,
    pienIntenseTlPerMl: PIEN_INTENSE_TL_PER_ML,
    deltaVsPnMainPct,
    deltaVsPienIntensePct,
    priceInversionRisk,
    marginTrapRisk,
    estimatedGrossMarginPct,
    warnings: unitWarnings,
  }

  // 3. 4 Boyutlu Sabit Rubrik
  // 3.1 DBA & CEP Uyumu (Sharp)
  const dbaFindings: string[] = []
  let dbaGrade: RubricGrade = 'GEÇTİ'
  if (matchedForbiddenTerms.length > 0) {
    dbaGrade = 'KRİTİK RİSK'
    dbaFindings.push(
      'Ürün/seri adı rakip marka çağrışımı taşıdığı için özgün PN DBA’sı oluşturamıyor.'
    )
  }
  if (input.bottleType === 'custom-mold') {
    if (dbaGrade === 'GEÇTİ') dbaGrade = 'İYİLEŞTİRME GEREKLİ'
    dbaFindings.push(
      'Farklı cam kalıbı yerine tüm portföyde tek tip ikonik PN cam gövdesi kullanılmalı (DBA bütünlüğü).'
    )
  } else if (!input.bottleType || input.bottleType === 'unknown') {
    if (dbaGrade === 'GEÇTİ') dbaGrade = 'İYİLEŞTİRME GEREKLİ'
    dbaFindings.push(
      'Şişe formu belirtilmedi; tek tip ikonik PN cam gövde standardı doğrulanmalı.'
    )
  } else {
    dbaFindings.push('Tek tip ikonik cam gövde ile Sharp DBA tutarlılığı korunuyor.')
  }
  if (!input.scentNotes || input.scentNotes.trim().length < 5) {
    if (dbaGrade === 'GEÇTİ') dbaGrade = 'İYİLEŞTİRME GEREKLİ'
    dbaFindings.push(
      'CEP (Ofis, Akşam, Yaz, Hediye) ve koku ailesi eşleştirmesi için en az 3 çekirdek nota tanımlanmalı.'
    )
  }

  // 3.2 Blockbuster & Maliyet Disiplini (Elberse & Dossier)
  const blockbusterFindings: string[] = []
  let blockbusterGrade: RubricGrade = 'GEÇTİ'
  const isExtraitOrHero = Boolean(input.isHeroSku) || input.concentrationPct >= 25
  if (input.capType === 'magnetic-zamac' && !isExtraitOrHero) {
    blockbusterGrade = 'İYİLEŞTİRME GEREKLİ'
    blockbusterFindings.push(
      'Katmanlı kapak kuralı: Manyetik Zamac kapak yalnızca kanıtlanmış Hero SKU ve Extrait serilerde kullanılmalı.'
    )
  } else if (isExtraitOrHero && input.capType && input.capType !== 'magnetic-zamac') {
    blockbusterGrade = 'İYİLEŞTİRME GEREKLİ'
    blockbusterFindings.push(
      'Hero SKU / Extrait segmenti için algılanan değeri artıran manyetik Zamac kapak önerilir.'
    )
  }
  if (input.bottleType === 'custom-mold') {
    blockbusterGrade = 'KRİTİK RİSK'
    blockbusterFindings.push(
      'Özel şişe kalıbı Dossier ölçek ekonomisini bozar ve COGS/stok maliyetini gereksiz yükseltir.'
    )
  }
  if (estimatedGrossMarginPct !== null && estimatedGrossMarginPct < 45) {
    blockbusterGrade = 'KRİTİK RİSK'
    blockbusterFindings.push(
      `COGS sonrası brüt marj (%${estimatedGrossMarginPct}) ölçeklenebilir operasyon için yetersiz.`
    )
  }
  if (blockbusterFindings.length === 0) {
    blockbusterFindings.push(
      'Katmanlı kapak ve tek tip şişe maliyeti Elberse/Dossier disipliniyle uyumlu.'
    )
  }

  // 3.3 Fiyat Mimarisi & Birim Ekonomi (Ritson & Binet/Field)
  const pricingFindings: string[] = [...unitWarnings]
  let pricingGrade: RubricGrade = 'GEÇTİ'
  if (priceInversionRisk || marginTrapRisk || (estimatedGrossMarginPct !== null && estimatedGrossMarginPct < 45)) {
    pricingGrade = 'KRİTİK RİSK'
  } else if (unitWarnings.length > 0 || typeof input.cogsTl !== 'number') {
    pricingGrade = 'İYİLEŞTİRME GEREKLİ'
    if (typeof input.cogsTl !== 'number') {
      pricingFindings.push(
        'COGS (şişe+kapak+kutu+esans+kargo) girilmedi; onay öncesi net birim marj doğrulanmalıdır.'
      )
    }
  } else {
    pricingFindings.push(
      `${tlPerMl} TL/ml ve ${tlPerPureEssenceMl} TL/saf esans ml oranı seri hiyerarşisiyle uyumlu.`
    )
  }

  // 3.4 Viral Paylaşılabilirlik & Marka Dili (Berger STEPPS)
  const viralFindings: string[] = []
  let viralGrade: RubricGrade = 'GEÇTİ'
  if (matchedForbiddenTerms.length > 0) {
    viralGrade = 'KRİTİK RİSK'
    viralFindings.push(
      'Rakip çağrışımlı dil Sosyal Para yaratmaz; aksine ucuz taklit algısı ve yasal risk oluşturur.'
    )
  }
  if (!/^PN\s+[A-Z0-9-]+/i.test(input.productName.trim()) && !/pn/i.test(input.seriesName)) {
    if (viralGrade === 'GEÇTİ') viralGrade = 'İYİLEŞTİRME GEREKLİ'
    viralFindings.push(
      'Marka dili disiplini için ürün adı `PN {kod}` veya onaylı seri adlandırma standardıyla hizalanmalıdır.'
    )
  }
  if (input.boxType !== 'rigid-luxury-unboxing') {
    if (viralGrade === 'GEÇTİ') viralGrade = 'İYİLEŞTİRME GEREKLİ'
    viralFindings.push(
      'Berger STEPPS & Davranışsal Kalıntı: Sert mukavva kutu, koku piramidi kartı, 2 ml komşu numune ve CEP kartı eklenmelidir.'
    )
  }
  if (!input.labelText || input.labelText.trim().length < 10) {
    if (viralGrade === 'GEÇTİ') viralGrade = 'İYİLEŞTİRME GEREKLİ'
    viralFindings.push(
      'Ön etiket taslağı sade PN logosu, koku ailesi ve max 3 çekirdek nota içerecek şekilde netleştirilmelidir.'
    )
  }
  if (viralFindings.length === 0) {
    viralFindings.push(
      'Özgün marka dili ve kutu içi deneyim Berger STEPPS paylaşılabilirlik kriterlerini karşılıyor.'
    )
  }

  const rubric: RubricDimension[] = [
    {
      key: 'dba-cep',
      title: 'DBA & CEP Uyumu',
      framework: 'Byron Sharp',
      grade: dbaGrade,
      findings: dbaFindings,
    },
    {
      key: 'blockbuster-cost',
      title: 'Blockbuster & Maliyet Disiplini',
      framework: 'Anita Elberse & Dossier',
      grade: blockbusterGrade,
      findings: blockbusterFindings,
    },
    {
      key: 'pricing-economics',
      title: 'Fiyat Mimarisi & Birim Ekonomi',
      framework: 'Mark Ritson & Binet/Field',
      grade: pricingGrade,
      findings: pricingFindings,
    },
    {
      key: 'viral-brand-voice',
      title: 'Viral Paylaşılabilirlik & Marka Dili',
      framework: 'Jonah Berger STEPPS',
      grade: viralGrade,
      findings: viralFindings,
    },
  ]

  // 4. İlk 3 Kritik Aksiyon
  const actionCandidates: string[] = []
  if (matchedForbiddenTerms.length > 0) {
    actionCandidates.push(
      `İsim, etiket ve notalardaki marka çağrışımlarını (${matchedForbiddenTerms.join(', ')}) derhal kaldır; yalnızca \`PN {kod}\` ve nötr koku profili kullan.`
    )
  }
  if (missingTitckFields.length > 0) {
    actionCandidates.push(
      `TİTCK m. 22 eksik etiket öğelerini (${missingTitckFields.slice(0, 3).join(', ')}) arka/kutu etiketine ekle ve ÜTS/PIF/IFRA dosyalarını tamamla.`
    )
  }
  if (priceInversionRisk) {
    actionCandidates.push(
      `Fiyat-yoğunluk tersine dönmesini düzelt: %${input.concentrationPct} yoğunlukta ${tlPerMl} TL/ml seviyesini PN Ana Seri (13,98 TL/ml) üzerine çıkar.`
    )
  }
  if (marginTrapRisk || (input.priceTl <= 750 && input.allowsDiscoveryCoupon !== false)) {
    actionCandidates.push(
      `690 TL Keşif Kutusu kuponunu ${input.priceTl} TL fiyatlı bu SKU'da kapat; yalnızca min. sepet, 100 ml, Extrait veya ikili setlere bağla.`
    )
  }
  if (input.bottleType !== 'standard-iconic') {
    actionCandidates.push(
      'Dossier ölçek ekonomisi için tek tip ikonik PN cam şişe gövdesine ve 1 ana + 1 ikincil ton palet standardına geç.'
    )
  }
  if (input.boxType !== 'rigid-luxury-unboxing') {
    actionCandidates.push(
      'Kutu içine koku piramidi hikâye kartı, 2 ml komşu numune ve CEP kullanım kılavuzu ekleyerek STEPPS davranışsal kalıntısı oluştur.'
    )
  }
  if (typeof input.cogsTl !== 'number') {
    actionCandidates.push(
      'Şişe, kapak, kutu, esans/alkol ve kargo/komisyon dahil tam COGS maliyetini girerek net brüt marjı teyit et.'
    )
  }

  const fallbackActions = [
    'Ürünü 15–85 portföy matrisinde Hero (tam yatırım) veya Arşiv/Keşif (dijital/B2B) katmanına ata.',
    'Aura AI / Koku Bulucu veritabanında 4 CEP (Ofis, Akşam, Yaz, Hediye) etiketlemesini tamamla.',
    'D2C sayfasında UGC ve doğrulanmış yorum akışını aktif et; Trendyol dış yönlendirmesi olmadığından emin ol.',
  ]

  for (const fb of fallbackActions) {
    if (actionCandidates.length >= 3) break
    actionCandidates.push(fb)
  }

  const hasCriticalRisk = rubric.some((r) => r.grade === 'KRİTİK RİSK')
  const overallPassed = legalGate.passed && !hasCriticalRisk

  return {
    passed: overallPassed,
    status: overallPassed ? 'GEÇTİ' : 'REVİZYON ZORUNLU',
    legalGate,
    unitEconomics,
    rubric,
    topActions: actionCandidates.slice(0, 3),
  }
}
