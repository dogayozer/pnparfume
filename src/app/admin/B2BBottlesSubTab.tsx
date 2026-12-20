'use client'

import { useMemo, useState } from 'react'
import { Search, X, Copy, Check, ExternalLink, Package } from 'lucide-react'
import {
  B2B_BOTTLES,
  B2B_BOTTLE_CATEGORIES,
  B2B_BOTTLE_IMAGE_BASE_URL,
  getB2BBottleImageUrl,
  type B2BBottleCategory,
} from '@/data/b2bBottles'

type ShowMsg = (type: 'success' | 'error', text: string) => void

export default function B2BBottlesSubTab({
  showMsg,
  onGoToFason,
}: {
  showMsg: ShowMsg
  onGoToFason?: () => void
}) {
  const [category, setCategory] = useState<B2BBottleCategory>('all')
  const [query, setQuery] = useState('')
  const [copiedCode, setCopiedCode] = useState<string | null>(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return B2B_BOTTLES.filter((item) => {
      if (category !== 'all' && item.category !== category) return false
      if (!q) return true
      return (
        item.name.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.filename.toLowerCase().includes(q) ||
        item.finish.toLowerCase().includes(q) ||
        item.neck.toLowerCase().includes(q)
      )
    })
  }, [category, query])

  const copyText = async (code: string, text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedCode(code)
      showMsg('success', `${label} panoya kopyalandı.`)
      setTimeout(() => setCopiedCode((prev) => (prev === code ? null : prev)), 1800)
    } catch {
      showMsg('error', 'Panoya kopyalanamadı.')
    }
  }

  return (
    <div className="space-y-5">
      {/* Üst Bilgi Bandı */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Package size={18} className="text-indigo-600" />
            <h3 className="text-base font-bold text-gray-900">
              B2B Şişe &amp; Set Kataloğu ({B2B_BOTTLES.length} Model)
            </h3>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Canlı kaynak: <span className="font-mono text-gray-700">{B2B_BOTTLE_IMAGE_BASE_URL}/</span> — Bu modeller{' '}
            <a
              href="/kendi-parfum-markani-yarat#sise-secenekleri"
              target="_blank"
              rel="noreferrer"
              className="text-indigo-600 hover:underline inline-flex items-center gap-0.5 font-medium"
            >
              Kendi Markanı Yarat <ExternalLink size={11} />
            </a>{' '}
            sayfasında ve Fason Üretim Teklifleri seçicisinde kullanılır.
          </p>
        </div>

        {onGoToFason && (
          <button
            type="button"
            onClick={onGoToFason}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shrink-0 self-start lg:self-auto"
          >
            Fason Teklifinde Kullan →
          </button>
        )}
      </div>

      {/* Filtre & Arama */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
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
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                  active
                    ? 'bg-gray-900 text-white border-gray-900'
                    : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                }`}
              >
                {cat.label} ({count})
              </button>
            )
          })}
        </div>

        <div className="relative w-full lg:w-64 shrink-0">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Model, kod veya dosya ara..."
            className="w-full pl-8 pr-8 py-1.5 rounded-xl text-xs bg-white border border-gray-200 focus:outline-none focus:border-indigo-500"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
              aria-label="Aramayı temizle"
            >
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
        {filtered.map((item) => {
          const directUrl = `${B2B_BOTTLE_IMAGE_BASE_URL}/${item.filename}`
          const isCopied = copiedCode === item.code
          return (
            <div
              key={item.code}
              className="bg-white rounded-2xl border border-gray-200 overflow-hidden flex flex-col hover:border-indigo-300 transition-colors"
            >
              <div className="relative aspect-[4/3] bg-white p-2 flex items-center justify-center border-b border-gray-100">
                <img
                  src={getB2BBottleImageUrl(item.filename)}
                  alt={item.name}
                  loading="lazy"
                  className="w-full h-full object-contain"
                />
                <div className="absolute top-1.5 left-1.5 flex gap-1">
                  <span className="px-1.5 py-0.5 rounded bg-gray-900/85 text-white text-[10px] font-bold">
                    {item.volumeMl} ml
                  </span>
                  {item.isSet && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-500 text-white text-[10px] font-bold">
                      Set
                    </span>
                  )}
                </div>
              </div>

              <div className="p-3 flex-1 flex flex-col justify-between gap-2 text-xs">
                <div>
                  <div className="font-bold text-gray-900">{item.name}</div>
                  <div className="text-[10px] text-gray-400 font-mono truncate mt-0.5">{item.code}</div>
                  <div className="text-[11px] text-gray-600 mt-1">
                    {item.finish} · {item.neck}
                    {item.weightG ? ` · ${item.weightG}g` : ''}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 pt-2 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => copyText(item.code, directUrl, `${item.name} görsel linki`)}
                    className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 text-[11px] font-semibold transition-colors"
                  >
                    {isCopied ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                    {isCopied ? 'Kopyalandı' : 'Linki Kopyala'}
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
