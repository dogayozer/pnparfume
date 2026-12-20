'use client'

import { useMemo, useState } from 'react'
import { Check, Search, X, ArrowDown } from 'lucide-react'
import {
  B2B_BOTTLES,
  B2B_BOTTLE_CATEGORIES,
  getB2BBottleImageUrl,
  type B2BBottleCategory,
  type B2BBottleItem,
} from '@/data/b2bBottles'
import B2BLeadForm from '@/components/b2b/B2BLeadForm'

type GalleryLang = 'tr' | 'en' | 'ar'

const STRINGS: Record<GalleryLang, {
  eyebrow: string
  heading: string
  subtitle: string
  noteLabel: string
  noteBody: string
  selectedGoSuffix: string
  searchPh: string
  clearSearch: string
  selectedLabel: string
  clearAll: string
  empty: string
  newBadge: string
  setBadge: string
  altSuffix: string
  categories: Record<B2BBottleCategory, string>
  finishMap: Record<string, string>
}> = {
  tr: {
    eyebrow: 'Ambalaj & Şişe Kataloğu',
    heading: 'Öne Çıkan Şişe & Set Seçenekleri',
    subtitle: 'Kendi markanız için beğendiğiniz 50 ml / 100 ml şişe veya hazır set (şişe + valf + yaka + kapak) modellerini seçin; seçimleriniz aşağıdaki teklif formuna otomatik eklensin.',
    noteLabel: 'Not:',
    noteBody: 'Şişe tedariği ve güncel fiyat bilgisi alabilmeniz için talep formunda istediğiniz adet ve model bilgilerini belirtmeniz önemlidir.',
    selectedGoSuffix: 'model seçildi — Teklife Git',
    searchPh: 'Model adı veya kod ara...',
    clearSearch: 'Aramayı temizle',
    selectedLabel: 'Seçili',
    clearAll: 'Temizle',
    empty: 'Aramanızla eşleşen şişe modeli bulunamadı.',
    newBadge: 'Yeni',
    setBadge: 'Set',
    altSuffix: 'parfüm şişesi',
    categories: {
      all: 'Tümü',
      '100ml-sise': '100 ml Şişe',
      '100ml-set': '100 ml Set (Şişe+Valf+Kapak)',
      '50ml-sise': '50 ml Şişe',
      '50ml-set': '50 ml Set (Şişe+Valf+Kapak)',
    },
    finishMap: {},
  },
  en: {
    eyebrow: 'Packaging & Bottle Catalog',
    heading: 'Featured Bottle & Set Options',
    subtitle: 'Select the 50 ml / 100 ml bottles or ready sets (bottle + pump + collar + cap) you like for your private-label brand; your selections are automatically attached to the quote form below.',
    noteLabel: 'Note:',
    noteBody: 'To receive accurate bottle availability and up-to-date pricing, please include your target quantity and preferred model details in the quote form.',
    selectedGoSuffix: 'selected — Go to Quote',
    searchPh: 'Search model name or code...',
    clearSearch: 'Clear search',
    selectedLabel: 'Selected',
    clearAll: 'Clear',
    empty: 'No bottle models matched your search.',
    newBadge: 'New',
    setBadge: 'Set',
    altSuffix: 'perfume bottle',
    categories: {
      all: 'All',
      '100ml-sise': '100 ml Bottle',
      '100ml-set': '100 ml Set (Bottle+Pump+Cap)',
      '50ml-sise': '50 ml Bottle',
      '50ml-set': '50 ml Set (Bottle+Pump+Cap)',
    },
    finishMap: {
      'Şeffaf': 'Clear',
      'Renkli': 'Colored',
      'Şeffaf & Renkli': 'Clear & Colored',
      'Buzlu Cam': 'Frosted',
    },
  },
  ar: {
    eyebrow: 'كتالوج الزجاجات والتغليف',
    heading: 'أبرز خيارات الزجاجات والأطقم',
    subtitle: 'اختر نماذج زجاجات 50 مل / 100 مل أو الأطقم الجاهزة (زجاجة + مضخة + طوق + غطاء) لعلامتك الخاصة؛ تُضاف اختياراتك تلقائيًا إلى نموذج عرض السعر أدناه.',
    noteLabel: 'ملاحظة:',
    noteBody: 'للحصول على معلومات دقيقة عن التوفر والأسعار الحالية، يُرجى تحديد الكمية المطلوبة وأرقام/أسماء النماذج في نموذج الطلب.',
    selectedGoSuffix: 'نماذج مختارة — الانتقال للطلب',
    searchPh: 'ابحث باسم النموذج أو الرمز...',
    clearSearch: 'مسح البحث',
    selectedLabel: 'المختار',
    clearAll: 'مسح الكل',
    empty: 'لم يتم العثور على نماذج مطابقة لبحثك.',
    newBadge: 'جديد',
    setBadge: 'طقم',
    altSuffix: 'زجاجة عطر',
    categories: {
      all: 'الكل',
      '100ml-sise': 'زجاجة 100 مل',
      '100ml-set': 'طقم 100 مل (زجاجة+مضخة+غطاء)',
      '50ml-sise': 'زجاجة 50 مل',
      '50ml-set': 'طقم 50 مل (زجاجة+مضخة+غطاء)',
    },
    finishMap: {
      'Şeffaf': 'شفاف',
      'Renkli': 'ملوّن',
      'Şeffaf & Renkli': 'شفاف وملوّن',
      'Buzlu Cam': 'زجاج مصنفر',
    },
  },
}

function formatDimensions(item: B2BBottleItem): string | null {
  if (item.heightMm && item.widthMm && item.depthMm) {
    return `${item.heightMm}×${item.widthMm}×${item.depthMm} mm`
  }
  return null
}

export default function B2BBottleGallery({
  lang = 'tr',
  formId = 'teklif-formu',
}: {
  lang?: GalleryLang
  formId?: string
}) {
  const t = STRINGS[lang]
  const [category, setCategory] = useState<B2BBottleCategory>('all')
  const [query, setQuery] = useState('')
  const [selectedCodes, setSelectedCodes] = useState<string[]>([])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return B2B_BOTTLES.filter((item) => {
      if (category !== 'all' && item.category !== category) return false
      if (!q) return true
      const finishLabel = (t.finishMap[item.finish] ?? item.finish).toLowerCase()
      return (
        item.name.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.finish.toLowerCase().includes(q) ||
        finishLabel.includes(q) ||
        item.neck.toLowerCase().includes(q) ||
        `${item.volumeMl}ml`.includes(q)
      )
    })
  }, [category, query, t.finishMap])

  const selectedLabels = useMemo(() => {
    return selectedCodes
      .map((code) => {
        const found = B2B_BOTTLES.find((b) => b.code === code)
        if (!found) return null
        return `${found.name} (${found.volumeMl} ml${found.isSet ? ` ${t.setBadge}` : ''})`
      })
      .filter((v): v is string => Boolean(v))
  }, [selectedCodes, t.setBadge])

  const toggleSelect = (code: string) => {
    setSelectedCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code],
    )
  }

  const scrollToForm = () => {
    document.getElementById(formId)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <>
      <section id="sise-secenekleri" className="mb-16 scroll-mt-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <span className="text-xs font-medium uppercase tracking-widest text-accent-gold">
              {t.eyebrow}
            </span>
            <h2 className="text-2xl md:text-3xl font-light mt-2">
              {t.heading}
            </h2>
            <p className="text-sm text-foreground/60 mt-2 max-w-2xl">
              {t.subtitle}
            </p>
            <p className="text-xs text-foreground/70 mt-2.5 inline-block px-3.5 py-2 rounded-xl bg-foreground/[0.03] border border-foreground/10 max-w-2xl">
              <strong className="text-foreground/85 font-medium">{t.noteLabel}</strong> {t.noteBody}
            </p>
          </div>
          {selectedCodes.length > 0 && (
            <button
              type="button"
              onClick={scrollToForm}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-accent-gold text-white text-sm font-medium hover:opacity-90 transition-opacity shrink-0 self-start md:self-auto"
            >
              <span>{selectedCodes.length} {t.selectedGoSuffix}</span>
              <ArrowDown size={15} />
            </button>
          )}
        </div>

        {/* Filtre & Arama */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
          <div className="flex flex-wrap gap-2">
            {B2B_BOTTLE_CATEGORIES.map((cat) => {
              const active = category === cat.id
              const count =
                cat.id === 'all'
                  ? B2B_BOTTLES.length
                  : B2B_BOTTLES.filter((b) => b.category === cat.id).length
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`px-4 py-2 rounded-full text-xs font-medium border transition-colors ${
                    active
                      ? 'bg-foreground text-background border-foreground'
                      : 'bg-background text-foreground/70 border-foreground/15 hover:border-accent-gold hover:text-foreground'
                  }`}
                >
                  {t.categories[cat.id]} ({count})
                </button>
              )
            })}
          </div>

          <div className="relative w-full lg:w-64 shrink-0">
            <Search size={15} className={`absolute top-1/2 -translate-y-1/2 text-foreground/40 ${lang === 'ar' ? 'right-3.5' : 'left-3.5'}`} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchPh}
              className={`w-full py-2 rounded-full text-sm bg-background border border-foreground/15 focus:outline-none focus:border-accent-gold transition-colors ${lang === 'ar' ? 'pr-9 pl-8' : 'pl-9 pr-8'}`}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className={`absolute top-1/2 -translate-y-1/2 text-foreground/40 hover:text-foreground ${lang === 'ar' ? 'left-3' : 'right-3'}`}
                aria-label={t.clearSearch}
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        {/* Seçilenler çubuğu */}
        {selectedCodes.length > 0 && (
          <div className="mb-6 flex flex-wrap items-center gap-2 p-3.5 rounded-2xl bg-accent-gold/10 border border-accent-gold/25">
            <span className="text-xs font-medium text-accent-gold">
              {t.selectedLabel} ({selectedCodes.length}):
            </span>
            {selectedCodes.map((code) => {
              const item = B2B_BOTTLES.find((b) => b.code === code)
              if (!item) return null
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => toggleSelect(code)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-background border border-accent-gold/40 text-xs text-foreground/80 hover:border-red-400 hover:text-red-600 transition-colors"
                >
                  <span>{item.name} · {item.volumeMl}ml</span>
                  <X size={12} />
                </button>
              )
            })}
            <button
              type="button"
              onClick={() => setSelectedCodes([])}
              className={`${lang === 'ar' ? 'mr-auto' : 'ml-auto'} text-xs text-foreground/50 hover:text-foreground underline`}
            >
              {t.clearAll}
            </button>
          </div>
        )}

        {/* Galeri Grid */}
        {filtered.length === 0 ? (
          <div className="py-12 text-center border border-dashed border-foreground/15 rounded-2xl text-sm text-foreground/50">
            {t.empty}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {filtered.map((item) => {
              const selected = selectedCodes.includes(item.code)
              const dims = formatDimensions(item)
              const finishLabel = t.finishMap[item.finish] ?? item.finish
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => toggleSelect(item.code)}
                  className={`group flex flex-col rounded-2xl border overflow-hidden bg-white transition-all ${
                    lang === 'ar' ? 'text-right' : 'text-left'
                  } ${
                    selected
                      ? 'border-accent-gold ring-2 ring-accent-gold/25 shadow-sm'
                      : 'border-foreground/10 hover:border-accent-gold/60'
                  }`}
                >
                  <div className="relative aspect-[4/3] w-full bg-white flex items-center justify-center p-3 overflow-hidden">
                    <img
                      src={getB2BBottleImageUrl(item.filename)}
                      alt={`${item.name} ${item.volumeMl} ml ${t.altSuffix}`}
                      loading="lazy"
                      className="w-full h-full object-contain group-hover:scale-[1.03] transition-transform duration-300"
                    />
                    <div className={`absolute top-2 flex gap-1 ${lang === 'ar' ? 'right-2' : 'left-2'}`}>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-foreground/85 text-white">
                        {item.volumeMl} ml
                      </span>
                      {item.isSet && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-accent-gold text-white">
                          {t.setBadge}
                        </span>
                      )}
                      {item.isNew && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-600 text-white">
                          {t.newBadge}
                        </span>
                      )}
                    </div>
                    <div
                      className={`absolute top-2 w-6 h-6 rounded-full flex items-center justify-center border transition-colors ${
                        lang === 'ar' ? 'left-2' : 'right-2'
                      } ${
                        selected
                          ? 'bg-accent-gold border-accent-gold text-white'
                          : 'bg-white/90 border-foreground/20 text-transparent group-hover:border-accent-gold/60'
                      }`}
                    >
                      <Check size={13} strokeWidth={3} />
                    </div>
                  </div>

                  <div className="p-3.5 border-t border-foreground/5 bg-background/60 flex-1 flex flex-col justify-between gap-2">
                    <div>
                      <div className="text-sm font-medium text-foreground leading-snug">
                        {item.name}
                      </div>
                      <div className="text-[11px] text-foreground/45 font-mono mt-0.5">
                        {item.code}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-x-2 gap-y-1 text-[11px] text-foreground/60">
                      <span>{finishLabel}</span>
                      <span>· {item.neck}</span>
                      {item.weightG && <span>· {item.weightG}g</span>}
                      {dims && <span className="w-full text-[10px] text-foreground/45">{dims}</span>}
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </section>

      <div id={formId} className="scroll-mt-24">
        <B2BLeadForm
          defaultInterest="Private Label"
          lang={lang}
          selectedBottles={selectedLabels}
        />
      </div>
    </>
  )
}
