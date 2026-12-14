'use client'

import { useEffect, useMemo, useState } from 'react'
import { Plus, Trash2, Save, Copy, Calculator, RefreshCw } from 'lucide-react'
import type { CostCollection, CostCustomItem, LaborSettings } from '@/lib/costCalculator'

type AdminFetch = (url: string, options?: RequestInit) => Promise<Response>
type ShowMsg = (type: 'success' | 'error', text: string) => void

const fmtTL = (n: number) => '₺' + n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const fmtUSD = (n: number) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export function computeCollection(c: CostCollection, labor: LaborSettings) {
  const kur = c.usdKuru > 0 ? c.usdKuru : 1
  const totalFixedLaborTL = (labor.personelSayisi * labor.maas) + labor.elektrik + labor.diger
  const laborPerUnitTL = labor.aylikUretimAdedi > 0 ? totalFixedLaborTL / labor.aylikUretimAdedi : 0
  const laborPerUnitUSD = laborPerUnitTL / kur

  const esansUSD = (c.esansOrani * c.esansKgFiyati * c.ml) / 100000
  const esansTL = esansUSD * kur

  const alkolMl = Math.max(0, c.ml * (1 - c.esansOrani / 100))
  const alkolUSD = (c.alkolLtFiyati * alkolMl) / 1000
  const alkolTL = alkolUSD * kur

  const koliUSD = c.koliFiyati / 80
  const koliTL = koliUSD * kur

  const customRows = c.items.map((it) => {
    const usd = it.currency === 'USD' ? it.amount : it.amount / kur
    const tl = it.currency === 'TL' ? it.amount : it.amount * kur
    return { ...it, usd, tl }
  })

  const customUSD = customRows.reduce((s, r) => s + r.usd, 0)
  const customTL = customRows.reduce((s, r) => s + r.tl, 0)

  const totalCostUSD = esansUSD + alkolUSD + koliUSD + laborPerUnitUSD + customUSD
  const totalCostTL = esansTL + alkolTL + koliTL + laborPerUnitTL + customTL

  const komisyonTL = c.satisFiyati * (c.komisyonOrani / 100)
  const afterKomisyon = c.satisFiyati - komisyonTL
  const kdvTL = afterKomisyon * (c.kdvOrani / 100)
  const afterKdv = afterKomisyon - kdvTL
  const otvTL = totalCostTL * (c.otvOrani / 100)
  const afterOtv = afterKdv - otvTL
  const afterKargo = afterOtv - c.kargoGideri
  const netProfitTL = afterKargo - totalCostTL
  const marginPct = c.satisFiyati > 0 ? (netProfitTL / c.satisFiyati) * 100 : 0

  return {
    totalFixedLaborTL,
    laborPerUnitTL,
    laborPerUnitUSD,
    esansUSD,
    esansTL,
    alkolMl,
    alkolUSD,
    alkolTL,
    koliUSD,
    koliTL,
    customRows,
    totalCostUSD,
    totalCostTL,
    komisyonTL,
    afterKomisyon,
    kdvTL,
    afterKdv,
    otvTL,
    afterOtv,
    afterKargo,
    netProfitTL,
    marginPct,
  }
}

export default function CostCalculatorTab({ adminFetch, showMsg }: { adminFetch: AdminFetch; showMsg: ShowMsg }) {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [rateMode, setRateMode] = useState<'auto' | 'manual'>('auto')
  const [manualUsdKuru, setManualUsdKuru] = useState<number>(45)
  const [liveUsdKuru, setLiveUsdKuru] = useState<number | null>(null)
  const [liveSource, setLiveSource] = useState<string | null>(null)
  const [refreshingRate, setRefreshingRate] = useState(false)
  const [labor, setLabor] = useState<LaborSettings>({
    personelSayisi: 4,
    maas: 60000,
    elektrik: 7000,
    diger: 100000,
    aylikUretimAdedi: 10000,
  })
  const [collections, setCollections] = useState<CostCollection[]>([])
  const [activeId, setActiveId] = useState<string>('')
  const [newItemName, setNewItemName] = useState('')
  const [newItemCurrency, setNewItemCurrency] = useState<'USD' | 'TL'>('USD')
  const [newItemAmount, setNewItemAmount] = useState('')
  const [newColName, setNewColName] = useState('')
  const [showNewColInput, setShowNewColInput] = useState(false)

  useEffect(() => {
    let alive = true
    adminFetch('/api/admin/cost-collections')
      .then(async (r) => {
        const j = await r.json()
        if (!alive) return
        if (r.ok && Array.isArray(j.collections)) {
          setRateMode(j.rateMode === 'manual' ? 'manual' : 'auto')
          setManualUsdKuru(Number(j.manualUsdKuru) || 45)
          setLiveUsdKuru(j.liveUsdKuru ?? null)
          setLiveSource(j.liveSource ?? null)
          setLabor(j.labor)
          setCollections(j.collections)
          setActiveId(j.collections[0]?.id || '')
        } else {
          showMsg('error', 'Maliyet verileri yüklenemedi')
        }
      })
      .catch(() => { if (alive) showMsg('error', 'Bağlantı hatası oluştu') })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminFetch])

  const refreshLiveRate = async () => {
    setRefreshingRate(true)
    try {
      const r = await adminFetch('/api/admin/cost-collections')
      const j = await r.json()
      if (r.ok && j.liveUsdKuru) {
        setLiveUsdKuru(j.liveUsdKuru)
        setLiveSource(j.liveSource ?? null)
        setRateMode('auto')
        showMsg('success', `Canlı kur güncellendi: ₺${j.liveUsdKuru} (${j.liveSource || 'Canlı'})`)
      } else {
        showMsg('error', 'Canlı kur şu an çekilemedi, manuel değer kullanılıyor')
      }
    } catch {
      showMsg('error', 'Kur çekilirken bağlantı hatası oluştu')
    } finally {
      setRefreshingRate(false)
    }
  }

  const effectiveKur = rateMode === 'auto' && liveUsdKuru && liveUsdKuru > 0 ? liveUsdKuru : manualUsdKuru
  const activeRaw = useMemo(() => collections.find((c) => c.id === activeId) || collections[0] || null, [collections, activeId])
  const active = useMemo(() => (activeRaw ? { ...activeRaw, usdKuru: effectiveKur } : null), [activeRaw, effectiveKur])
  const calc = useMemo(() => (active ? computeCollection(active, labor) : null), [active, labor])

  const updateActive = (patch: Partial<CostCollection>) => {
    if (!active) return
    setCollections((prev) => prev.map((c) => (c.id === active.id ? { ...c, ...patch } : c)))
  }

  const updateItem = (itemId: string, patch: Partial<CostCustomItem>) => {
    if (!active) return
    updateActive({
      items: active.items.map((it) => (it.id === itemId ? { ...it, ...patch } : it)),
    })
  }

  const addItem = (e: React.FormEvent) => {
    e.preventDefault()
    if (!active || !newItemName.trim()) return
    const amt = Number(newItemAmount) || 0
    const id = `item_${Date.now()}`
    updateActive({
      items: [...active.items, { id, name: newItemName.trim().toUpperCase(), currency: newItemCurrency, amount: amt }],
    })
    setNewItemName('')
    setNewItemAmount('')
  }

  const removeItem = (itemId: string) => {
    if (!active) return
    updateActive({ items: active.items.filter((it) => it.id !== itemId) })
  }

  const createCollection = (e: React.FormEvent) => {
    e.preventDefault()
    const name = newColName.trim()
    if (!name) return
    const base = active || collections[0]
    const id = `col_${Date.now()}`
    const created: CostCollection = base
      ? { ...base, id, name, items: base.items.map((it) => ({ ...it })) }
      : {
          id,
          name,
          esansOrani: 20,
          esansKgFiyati: 150,
          ml: 50,
          alkolLtFiyati: 1.35,
          koliFiyati: 1,
          usdKuru: 45,
          satisFiyati: 600,
          komisyonOrani: 22,
          kdvOrani: 20,
          otvOrani: 20,
          kargoGideri: 110,
          items: [
            { id: 'sise', name: 'ŞİŞE', currency: 'USD', amount: 0.65 },
            { id: 'valf', name: 'VALF', currency: 'USD', amount: 0.15 },
            { id: 'kapak', name: 'KAPAK', currency: 'USD', amount: 0.25 },
            { id: 'kutu', name: 'KUTU', currency: 'TL', amount: 7.5 },
            { id: 'etiket', name: 'ETİKET', currency: 'USD', amount: 0.10 },
          ],
        }
    setCollections((prev) => [...prev, created])
    setActiveId(id)
    setNewColName('')
    setShowNewColInput(false)
  }

  const deleteActiveCollection = () => {
    if (!active || collections.length <= 1) return
    if (!confirm(`"${active.name}" koleksiyonunu silmek istediğinize emin misiniz?`)) return
    const next = collections.filter((c) => c.id !== active.id)
    setCollections(next)
    setActiveId(next[0]?.id || '')
  }

  const saveAll = async () => {
    setSaving(true)
    try {
      const res = await adminFetch('/api/admin/cost-collections', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rateMode, manualUsdKuru, labor, collections }),
      })
      if (res.ok) showMsg('success', 'Tüm koleksiyonlar ve maliyet ayarları kaydedildi.')
      else showMsg('error', 'Kaydetme sırasında hata oluştu')
    } catch {
      showMsg('error', 'Bağlantı hatası oluştu')
    } finally {
      setSaving(false)
    }
  }

  if (loading || !active || !calc) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center text-gray-400">
        <RefreshCw size={24} className="animate-spin mx-auto mb-2" /> Maliyet tablosu yükleniyor...
      </div>
    )
  }

  const numInput = (val: number, onChange: (v: number) => void, step = 'any') => (
    <input
      type="number"
      step={step}
      value={Number.isFinite(val) ? val : 0}
      onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
      className="w-full px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-sm font-semibold text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-right"
    />
  )

  return (
    <div className="space-y-6">
      {/* EN ÜST: USD / TRY Kur Çubuğu (Varsayılan Otomatik + Manuel Giriş) */}
      <div className="bg-gradient-to-r from-amber-50 via-white to-indigo-50 rounded-2xl border border-amber-200 shadow-sm p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-amber-800">Ortak USD / TRY Kuru</div>
            <div className="text-[11px] text-gray-600">
              {rateMode === 'auto' && liveUsdKuru
                ? `Otomatik canlı kur (${liveSource || 'Canlı'}): ₺${liveUsdKuru.toFixed(2)}`
                : 'Manuel sabit kur kullanılıyor'}
            </div>
          </div>

          <div className="inline-flex rounded-xl border border-gray-200 bg-white p-0.5">
            <button
              type="button"
              onClick={() => {
                setRateMode('auto')
                if (!liveUsdKuru) refreshLiveRate()
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${rateMode === 'auto' ? 'bg-emerald-600 text-white' : 'text-gray-600 hover:text-gray-900'}`}
            >
              Otomatik {liveUsdKuru ? `(₺${liveUsdKuru.toFixed(2)})` : ''}
            </button>
            <button
              type="button"
              onClick={() => setRateMode('manual')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${rateMode === 'manual' ? 'bg-gray-900 text-white' : 'text-gray-600 hover:text-gray-900'}`}
            >
              Manuel
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold text-gray-600">Manuel Kur (₺):</label>
          <input
            type="number"
            step="0.01"
            value={rateMode === 'auto' && liveUsdKuru ? liveUsdKuru : manualUsdKuru}
            onChange={(e) => {
              setManualUsdKuru(parseFloat(e.target.value) || 0)
              setRateMode('manual')
            }}
            className="w-24 px-2.5 py-1.5 bg-white border border-gray-300 rounded-xl text-sm font-bold text-gray-900 text-right focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
          <button
            type="button"
            onClick={refreshLiveRate}
            disabled={refreshingRate}
            className="px-3 py-1.5 rounded-xl border border-amber-300 bg-white hover:bg-amber-50 text-xs font-bold text-amber-800 inline-flex items-center gap-1.5 disabled:opacity-50"
            title="Canlı kuru yeniden çek"
          >
            <RefreshCw size={13} className={refreshingRate ? 'animate-spin' : ''} /> Canlı Kur Çek
          </button>
        </div>
      </div>

      {/* Üst Koleksiyon Seçici & Kaydet */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {collections.map((c) => (
            <button
              key={c.id}
              onClick={() => setActiveId(c.id)}
              className={`px-4 py-2 rounded-xl text-sm font-bold border transition-all ${
                c.id === active.id
                  ? 'bg-gray-900 text-white border-gray-900 shadow-sm'
                  : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
              }`}
            >
              {c.name}
            </button>
          ))}

          {showNewColInput ? (
            <form onSubmit={createCollection} className="flex items-center gap-1.5">
              <input
                type="text"
                placeholder="Koleksiyon adı..."
                value={newColName}
                onChange={(e) => setNewColName(e.target.value)}
                autoFocus
                className="px-3 py-1.5 bg-white border border-indigo-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button type="submit" className="px-3 py-1.5 bg-indigo-600 text-white rounded-xl text-xs font-bold">Ekle</button>
              <button type="button" onClick={() => setShowNewColInput(false)} className="px-2 py-1.5 text-xs text-gray-500">İptal</button>
            </form>
          ) : (
            <button
              onClick={() => setShowNewColInput(true)}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-dashed border-indigo-300 text-indigo-700 bg-indigo-50/50 hover:bg-indigo-50 inline-flex items-center gap-1"
            >
              <Plus size={14} /> Yeni Koleksiyon
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              const id = `col_${Date.now()}`
              const copy = { ...active, id, name: `${active.name} (Kopya)`, items: active.items.map((it) => ({ ...it })) }
              setCollections((prev) => [...prev, copy])
              setActiveId(id)
            }}
            className="px-3 py-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-xs font-semibold text-gray-700 inline-flex items-center gap-1.5"
            title="Seçili koleksiyonu kopyala"
          >
            <Copy size={14} /> Kopyala
          </button>
          {collections.length > 1 && (
            <button
              onClick={deleteActiveCollection}
              className="px-3 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-700 inline-flex items-center gap-1.5"
            >
              <Trash2 size={14} /> Sil
            </button>
          )}
          <button
            onClick={saveAll}
            disabled={saving}
            className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-sm disabled:opacity-50 inline-flex items-center gap-2"
          >
            <Save size={15} /> {saving ? 'Kaydediliyor...' : 'Değişiklikleri Kaydet'}
          </button>
        </div>
      </div>

      {/* KPI Özet Kartları */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
          <p className="text-xs uppercase tracking-wider text-gray-500 font-semibold">Toplam Üretim Maliyeti</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{fmtTL(calc.totalCostTL)}</p>
          <p className="text-xs text-gray-500 mt-0.5">{fmtUSD(calc.totalCostUSD)} (Kur: {active.usdKuru} TL)</p>
        </div>
        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
          <p className="text-xs uppercase tracking-wider text-gray-500 font-semibold">E-Ticaret Satış Fiyatı</p>
          <p className="text-2xl font-bold text-indigo-700 mt-1">{fmtTL(active.satisFiyati)}</p>
          <p className="text-xs text-gray-500 mt-0.5">{active.ml} ml · %{active.esansOrani} Esans</p>
        </div>
        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
          <p className="text-xs uppercase tracking-wider text-gray-500 font-semibold">Giderler (Kom+KDV+ÖTV+Kargo)</p>
          <p className="text-2xl font-bold text-amber-700 mt-1">
            {fmtTL(calc.komisyonTL + calc.kdvTL + calc.otvTL + active.kargoGideri)}
          </p>
          <p className="text-xs text-gray-500 mt-0.5">Kargo sonrası kalan: {fmtTL(calc.afterKargo)}</p>
        </div>
        <div className={`rounded-2xl border p-5 shadow-sm ${calc.netProfitTL >= 0 ? 'bg-emerald-50 border-emerald-200' : 'bg-rose-50 border-rose-200'}`}>
          <p className={`text-xs uppercase tracking-wider font-semibold ${calc.netProfitTL >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>Net Kâr (Adet Başı)</p>
          <p className={`text-2xl font-bold mt-1 ${calc.netProfitTL >= 0 ? 'text-emerald-800' : 'text-rose-800'}`}>{fmtTL(calc.netProfitTL)}</p>
          <p className={`text-xs font-semibold mt-0.5 ${calc.netProfitTL >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>Kâr Marjı: %{calc.marginPct.toFixed(1)}</p>
        </div>
      </div>

      {/* 3 Sütunlu Çalışma Alanı */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* SOL SÜTUN: Üretim Parametreleri & İşçilik */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 space-y-3">
            <h3 className="font-bold text-gray-900 text-sm flex items-center gap-2 border-b border-gray-100 pb-2.5">
              <Calculator size={16} className="text-indigo-600" /> Koleksiyon & Üretim Girdileri
            </h3>
            <div className="space-y-2.5 text-sm">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Koleksiyon İsmi</label>
                <input
                  type="text"
                  value={active.name}
                  onChange={(e) => updateActive({ name: e.target.value })}
                  className="w-full px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg font-bold text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Esans Oranı (%)</label>
                  {numInput(active.esansOrani, (v) => updateActive({ esansOrani: v }))}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Esans KG Fiyatı (USD)</label>
                  {numInput(active.esansKgFiyati, (v) => updateActive({ esansKgFiyati: v }))}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Şişe Hacmi (ML)</label>
                  {numInput(active.ml, (v) => updateActive({ ml: v }))}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Alkol LT Fiyatı (USD)</label>
                  {numInput(active.alkolLtFiyati, (v) => updateActive({ alkolLtFiyati: v }))}
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Koli Fiyatı (USD / 80 ad)</label>
                  {numInput(active.koliFiyati, (v) => updateActive({ koliFiyati: v }))}
                </div>
              </div>
            </div>
          </div>

          {/* İŞÇİLİK & SABİT GİDERLER */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 space-y-3">
            <h3 className="font-bold text-gray-900 text-sm border-b border-gray-100 pb-2.5">
              İşçilik & Sabit Giderler (Ortak)
            </h3>
            <div className="grid grid-cols-2 gap-2.5 text-sm">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Personel Sayısı</label>
                {numInput(labor.personelSayisi, (v) => setLabor({ ...labor, personelSayisi: v }))}
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Personel Maaşı (TL)</label>
                {numInput(labor.maas, (v) => setLabor({ ...labor, maas: v }))}
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Elektrik (TL)</label>
                {numInput(labor.elektrik, (v) => setLabor({ ...labor, elektrik: v }))}
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Diğer Giderler (TL)</label>
                {numInput(labor.diger, (v) => setLabor({ ...labor, diger: v }))}
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-gray-600 mb-1">Ay Başına Üretim Adedi</label>
                {numInput(labor.aylikUretimAdedi, (v) => setLabor({ ...labor, aylikUretimAdedi: v }))}
              </div>
            </div>
            <div className="bg-gray-50 rounded-xl p-3 text-xs space-y-1 border border-gray-100">
              <div className="flex justify-between text-gray-600">
                <span>Aylık Sabit Toplam:</span>
                <span className="font-bold text-gray-900">{fmtTL(calc.totalFixedLaborTL)}</span>
              </div>
              <div className="flex justify-between text-indigo-700 font-semibold">
                <span>Ürün Başına İşçilik:</span>
                <span>{fmtTL(calc.laborPerUnitTL)} ({fmtUSD(calc.laborPerUnitUSD)})</span>
              </div>
            </div>
          </div>
        </div>

        {/* ORTA SÜTUN: Maliyet Kalemleri */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-gray-200 shadow-sm p-5 flex flex-col justify-between space-y-4">
          <div>
            <h3 className="font-bold text-gray-900 text-sm border-b border-gray-100 pb-2.5 mb-3">
              Maliyet Kalemleri ({active.name})
            </h3>
            <div className="space-y-2 text-xs">
              <div className="grid grid-cols-12 gap-2 text-[11px] font-bold text-gray-400 uppercase px-1">
                <div className="col-span-4">Kalem</div>
                <div className="col-span-4 text-right">Birim / Giriş</div>
                <div className="col-span-2 text-right">USD</div>
                <div className="col-span-2 text-right">TL</div>
              </div>

              {/* Otomatik formül satırları */}
              {[
                { name: 'ESANS', desc: `%${active.esansOrani} × ${active.ml}ml`, usd: calc.esansUSD, tl: calc.esansTL },
                { name: 'ALKOL', desc: `${Number(calc.alkolMl.toFixed(1))}ml (${active.ml}ml−%${active.esansOrani})`, usd: calc.alkolUSD, tl: calc.alkolTL },
                { name: 'KOLİ', desc: '÷ 80 ad', usd: calc.koliUSD, tl: calc.koliTL },
                { name: 'İŞÇİLİK', desc: 'Otomatik', usd: calc.laborPerUnitUSD, tl: calc.laborPerUnitTL },
              ].map((row) => (
                <div key={row.name} className="grid grid-cols-12 gap-2 items-center bg-emerald-50/50 border border-emerald-100 rounded-lg px-2 py-1.5">
                  <div className="col-span-4 font-bold text-gray-800">{row.name}</div>
                  <div className="col-span-4 text-right text-[11px] text-emerald-700 font-medium">{row.desc}</div>
                  <div className="col-span-2 text-right font-mono">{fmtUSD(row.usd)}</div>
                  <div className="col-span-2 text-right font-mono font-semibold">{fmtTL(row.tl)}</div>
                </div>
              ))}

              {/* Düzenlenebilir & Eklenebilir Kalemler */}
              {calc.customRows.map((it) => (
                <div key={it.id} className="grid grid-cols-12 gap-1.5 items-center bg-gray-50 border border-gray-100 rounded-lg px-2 py-1">
                  <div className="col-span-4 flex items-center gap-1 min-w-0">
                    <button onClick={() => removeItem(it.id)} className="text-gray-400 hover:text-rose-600 shrink-0" title="Kalemi Sil">
                      <Trash2 size={12} />
                    </button>
                    <input
                      type="text"
                      value={it.name}
                      onChange={(e) => updateItem(it.id, { name: e.target.value })}
                      className="w-full bg-transparent font-semibold text-gray-800 focus:outline-none truncate"
                    />
                  </div>
                  <div className="col-span-4 flex items-center gap-1">
                    <select
                      value={it.currency}
                      onChange={(e) => updateItem(it.id, { currency: e.target.value as 'USD' | 'TL' })}
                      className="bg-white border border-gray-200 rounded px-1 py-0.5 text-[10px] font-bold"
                    >
                      <option value="USD">USD</option>
                      <option value="TL">TL</option>
                    </select>
                    <input
                      type="number"
                      step="any"
                      value={it.amount}
                      onChange={(e) => updateItem(it.id, { amount: parseFloat(e.target.value) || 0 })}
                      className="w-full bg-white border border-gray-200 rounded px-1.5 py-0.5 text-right font-semibold"
                    />
                  </div>
                  <div className="col-span-2 text-right font-mono text-gray-600">{fmtUSD(it.usd)}</div>
                  <div className="col-span-2 text-right font-mono font-semibold text-gray-900">{fmtTL(it.tl)}</div>
                </div>
              ))}

              {/* Toplam satırı */}
              <div className="grid grid-cols-12 gap-2 items-center bg-gray-900 text-white rounded-xl px-3 py-2.5 mt-2">
                <div className="col-span-8 font-bold text-xs uppercase">Toplam Üretim Maliyeti</div>
                <div className="col-span-2 text-right font-mono text-xs">{fmtUSD(calc.totalCostUSD)}</div>
                <div className="col-span-2 text-right font-mono font-bold text-xs">{fmtTL(calc.totalCostTL)}</div>
              </div>
            </div>
          </div>

          {/* Yeni Kalem Ekle */}
          <form onSubmit={addItem} className="pt-3 border-t border-gray-100 space-y-2">
            <div className="text-[11px] font-bold text-gray-500 uppercase">Yeni Maliyet Kalemi Ekle</div>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                placeholder="Kalem adı (ör. Kapak)"
                value={newItemName}
                onChange={(e) => setNewItemName(e.target.value)}
                className="flex-1 px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs"
              />
              <select
                value={newItemCurrency}
                onChange={(e) => setNewItemCurrency(e.target.value as 'USD' | 'TL')}
                className="px-2 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-bold"
              >
                <option value="USD">USD</option>
                <option value="TL">TL</option>
              </select>
              <input
                type="number"
                step="any"
                placeholder="Tutar"
                value={newItemAmount}
                onChange={(e) => setNewItemAmount(e.target.value)}
                className="w-20 px-2 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs text-right"
              />
              <button type="submit" className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold">
                Ekle
              </button>
            </div>
          </form>
        </div>

        {/* SAĞ SÜTUN: E-Ticaret Kâr Hesaplama */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-gray-200 shadow-sm p-5 space-y-4">
          <h3 className="font-bold text-gray-900 text-sm border-b border-gray-100 pb-2.5">
            E-Ticaret Hesaplama ({active.name})
          </h3>
          <div className="grid grid-cols-2 gap-2.5 text-sm">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-gray-600 mb-1">Satış Fiyatı (TL)</label>
              {numInput(active.satisFiyati, (v) => updateActive({ satisFiyati: v }))}
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Komisyon (%)</label>
              {numInput(active.komisyonOrani, (v) => updateActive({ komisyonOrani: v }))}
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Kargo Gideri (TL)</label>
              {numInput(active.kargoGideri, (v) => updateActive({ kargoGideri: v }))}
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">KDV (%)</label>
              {numInput(active.kdvOrani, (v) => updateActive({ kdvOrani: v }))}
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">ÖTV (% Maliyetten)</label>
              {numInput(active.otvOrani, (v) => updateActive({ otvOrani: v }))}
            </div>
          </div>

          <div className="bg-gray-50 rounded-xl p-3.5 border border-gray-100 space-y-2 text-xs">
            <div className="flex justify-between font-bold text-gray-900">
              <span>Satış Fiyatı</span>
              <span>{fmtTL(active.satisFiyati)}</span>
            </div>
            <div className="flex justify-between text-rose-600">
              <span>(-) Komisyon (%{active.komisyonOrani})</span>
              <span>-{fmtTL(calc.komisyonTL)}</span>
            </div>
            <div className="flex justify-between text-gray-600 border-t border-gray-200 pt-1">
              <span>Kalan Rakam</span>
              <span className="font-semibold">{fmtTL(calc.afterKomisyon)}</span>
            </div>
            <div className="flex justify-between text-rose-600">
              <span>(-) KDV (%{active.kdvOrani})</span>
              <span>-{fmtTL(calc.kdvTL)}</span>
            </div>
            <div className="flex justify-between text-gray-600 border-t border-gray-200 pt-1">
              <span>Kalan Rakam</span>
              <span className="font-semibold">{fmtTL(calc.afterKdv)}</span>
            </div>
            <div className="flex justify-between text-rose-600">
              <span>(-) ÖTV (%{active.otvOrani} × Maliyet)</span>
              <span>-{fmtTL(calc.otvTL)}</span>
            </div>
            <div className="flex justify-between text-gray-600 border-t border-gray-200 pt-1">
              <span>Kalan Rakam</span>
              <span className="font-semibold">{fmtTL(calc.afterOtv)}</span>
            </div>
            <div className="flex justify-between text-rose-600">
              <span>(-) Kargo Gideri</span>
              <span>-{fmtTL(active.kargoGideri)}</span>
            </div>
            <div className="flex justify-between text-gray-600 border-t border-gray-200 pt-1">
              <span>Kargo Sonrası Kalan</span>
              <span className="font-semibold">{fmtTL(calc.afterKargo)}</span>
            </div>
            <div className="flex justify-between text-rose-600">
              <span>(-) Üretim Maliyeti</span>
              <span>-{fmtTL(calc.totalCostTL)}</span>
            </div>
            <div className={`flex justify-between text-sm font-bold border-t-2 pt-2 ${calc.netProfitTL >= 0 ? 'text-emerald-700 border-emerald-200' : 'text-rose-700 border-rose-200'}`}>
              <span>NET KÂR</span>
              <span>{fmtTL(calc.netProfitTL)} (%{calc.marginPct.toFixed(1)})</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tüm Koleksiyonlar Karşılaştırma Özeti */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-x-auto">
        <div className="px-5 py-3.5 border-b border-gray-100 font-bold text-sm text-gray-900">
          Tüm Koleksiyonlar Maliyet & Kâr Özeti
        </div>
        <table className="w-full text-xs text-left">
          <thead className="bg-gray-50 text-gray-500 uppercase">
            <tr>
              <th className="px-4 py-3">Koleksiyon</th>
              <th className="px-4 py-3 text-right">Hacim / Esans</th>
              <th className="px-4 py-3 text-right">Maliyet (USD)</th>
              <th className="px-4 py-3 text-right">Maliyet (TL)</th>
              <th className="px-4 py-3 text-right">Satış Fiyatı</th>
              <th className="px-4 py-3 text-right">Net Kâr</th>
              <th className="px-4 py-3 text-right">Marj</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {collections.map((c) => {
              const r = computeCollection({ ...c, usdKuru: effectiveKur }, labor)
              return (
                <tr key={c.id} onClick={() => setActiveId(c.id)} className={`cursor-pointer hover:bg-gray-50 ${c.id === active.id ? 'bg-indigo-50/50 font-semibold' : ''}`}>
                  <td className="px-4 py-3 font-bold text-gray-900">{c.name}</td>
                  <td className="px-4 py-3 text-right text-gray-600">{c.ml} ml · %{c.esansOrani}</td>
                  <td className="px-4 py-3 text-right font-mono">{fmtUSD(r.totalCostUSD)}</td>
                  <td className="px-4 py-3 text-right font-mono">{fmtTL(r.totalCostTL)}</td>
                  <td className="px-4 py-3 text-right font-mono">{fmtTL(c.satisFiyati)}</td>
                  <td className={`px-4 py-3 text-right font-mono font-bold ${r.netProfitTL >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>{fmtTL(r.netProfitTL)}</td>
                  <td className="px-4 py-3 text-right">%{r.marginPct.toFixed(1)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
