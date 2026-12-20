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

function formatDimensions(item: B2BBottleItem): string | null {
  if (item.heightMm && item.widthMm && item.depthMm) {
    return `${item.heightMm}×${item.widthMm}×${item.depthMm} mm`
  }
  return null
}

export default function B2BBottleGallery() {
  const [category, setCategory] = useState<B2BBottleCategory>('all')
  const [query, setQuery] = useState('')
  const [selectedCodes, setSelectedCodes] = useState<string[]>([])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return B2B_BOTTLES.filter((item) => {
      if (category !== 'all' && item.category !== category) return false
      if (!q) return true
      return (
        item.name.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.finish.toLowerCase().includes(q) ||
        item.neck.toLowerCase().includes(q) ||
        `${item.volumeMl}ml`.includes(q)
      )
    })
  }, [category, query])

  const selectedLabels = useMemo(() => {
    return selectedCodes
      .map((code) => {
        const found = B2B_BOTTLES.find((b) => b.code === code)
        if (!found) return null
        return `${found.name} (${found.volumeMl} ml${found.isSet ? ' Set' : ''})`
      })
      .filter((v): v is string => Boolean(v))
  }, [selectedCodes])

  const toggleSelect = (code: string) => {
    setSelectedCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code],
    )
  }

  const scrollToForm = () => {
    document.getElementById('teklif-formu')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <>
      <section id="sise-secenekleri" className="mb-16 scroll-mt-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <span className="text-xs font-medium uppercase tracking-widest text-accent-gold">
              Ambalaj &amp; Şişe Kataloğu
            </span>
            <h2 className="text-2xl md:text-3xl font-light mt-2">
              Öne Çıkan Şişe &amp; Set Seçenekleri
            </h2>
            <p className="text-sm text-foreground/60 mt-2 max-w-2xl">
              Kendi markanız için beğendiğiniz 50 ml / 100 ml şişe veya hazır set (şişe + valf + yaka + kapak) modellerini seçin; seçimleriniz aşağıdaki teklif formuna otomatik eklensin.
            </p>
            <p className="text-xs text-foreground/70 mt-2.5 inline-block px-3.5 py-2 rounded-xl bg-foreground/[0.03] border border-foreground/10 max-w-2xl">
              <strong className="text-foreground/85 font-medium">Not:</strong> Şişe tedariği ve güncel fiyat bilgisi alabilmeniz için talep formunda istediğiniz <strong className="text-foreground/85 font-medium">adet</strong> ve <strong className="text-foreground/85 font-medium">model</strong> bilgilerini belirtmeniz önemlidir.
            </p>
          </div>
          {selectedCodes.length > 0 && (
            <button
              type="button"
              onClick={scrollToForm}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-accent-gold text-white text-sm font-medium hover:opacity-90 transition-opacity shrink-0 self-start md:self-auto"
            >
              <span>{selectedCodes.length} model seçildi — Teklife Git</span>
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
                  {cat.label} ({count})
                </button>
              )
            })}
          </div>

          <div className="relative w-full lg:w-64 shrink-0">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-foreground/40" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Model adı veya kod ara..."
              className="w-full pl-9 pr-8 py-2 rounded-full text-sm bg-background border border-foreground/15 focus:outline-none focus:border-accent-gold transition-colors"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-foreground/40 hover:text-foreground"
                aria-label="Aramayı temizle"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        {/* Seçilenler çubuğu */}
        {selectedCodes.length > 0 && (
          <div className="mb-6 flex flex-wrap items-center gap-2 p-3.5 rounded-2xl bg-accent-gold/10 border border-accent-gold/25">
            <span className="text-xs font-medium text-accent-gold mr-1">
              Seçili ({selectedCodes.length}):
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
              className="ml-auto text-xs text-foreground/50 hover:text-foreground underline"
            >
              Temizle
            </button>
          </div>
        )}

        {/* Galeri Grid */}
        {filtered.length === 0 ? (
          <div className="py-12 text-center border border-dashed border-foreground/15 rounded-2xl text-sm text-foreground/50">
            Aramanızla eşleşen şişe modeli bulunamadı.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {filtered.map((item) => {
              const selected = selectedCodes.includes(item.code)
              const dims = formatDimensions(item)
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => toggleSelect(item.code)}
                  className={`group text-left flex flex-col rounded-2xl border overflow-hidden bg-white transition-all ${
                    selected
                      ? 'border-accent-gold ring-2 ring-accent-gold/25 shadow-sm'
                      : 'border-foreground/10 hover:border-accent-gold/60'
                  }`}
                >
                  <div className="relative aspect-[4/3] w-full bg-white flex items-center justify-center p-3 overflow-hidden">
                    <img
                      src={getB2BBottleImageUrl(item.filename)}
                      alt={`${item.name} ${item.volumeMl} ml parfüm şişesi`}
                      loading="lazy"
                      className="w-full h-full object-contain group-hover:scale-[1.03] transition-transform duration-300"
                    />
                    <div className="absolute top-2 left-2 flex gap-1">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-foreground/85 text-white">
                        {item.volumeMl} ml
                      </span>
                      {item.isSet && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-accent-gold text-white">
                          Set
                        </span>
                      )}
                      {item.isNew && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-600 text-white">
                          Yeni
                        </span>
                      )}
                    </div>
                    <div
                      className={`absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center border transition-colors ${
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
                      <span>{item.finish}</span>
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

      <div id="teklif-formu" className="scroll-mt-24">
        <B2BLeadForm
          defaultInterest="Private Label"
          lang="tr"
          selectedBottles={selectedLabels}
        />
      </div>
    </>
  )
}
