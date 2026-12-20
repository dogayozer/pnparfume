'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  Plus, Trash2, Save, Copy, Calculator, RefreshCw,
  LayoutDashboard, Building2, FlaskConical, TrendingUp, Info, FileText, Package
} from 'lucide-react'
import type {
  CostCollection,
  CostCustomItem,
  FixedExpenseItem,
  LaborSettings,
  MarketingChannel,
} from '@/lib/costCalculator'
import FasonQuotesSubTab from './FasonQuotesSubTab'
import B2BBottlesSubTab from './B2BBottlesSubTab'
import { adminConfirm } from './ConfirmDialog'
import FormattedNumInput from './FormattedNumInput'

type AdminFetch = (url: string, options?: RequestInit) => Promise<Response>
type ShowMsg = (type: 'success' | 'error', text: string) => void
type SubTab = 'kokpit' | 'giderler' | 'maliyet' | 'pazarlama' | 'fason' | 'b2b-sise'

const fmtTL = (n: number) => '₺' + n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const fmtUSD = (n: number) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export function defaultChannelsFor(c: CostCollection): MarketingChannel[] {
  const retail = c.satisFiyati || 600
  return [
    {
      id: 'perakende',
      name: 'Perakende Satış (E-Ticaret)',
      priceTL: retail,
      commissionPct: c.komisyonOrani ?? 22,
      shippingTL: c.kargoGideri ?? 110,
      includeVat: true,
      includeOtv: true,
      note: 'Trendyol / Web mağaza perakende satış fiyatı',
    },
    {
      id: 'bayi',
      name: 'Bayi Fiyatı',
      priceTL: Math.round(retail * 0.7),
      commissionPct: 0,
      shippingTL: 0,
      includeVat: true,
      includeOtv: true,
      note: 'Yetkili bayilere özel (%30 iskontolu) satış fiyatı',
    },
    {
      id: 'toptan',
      name: 'Toptan Satış',
      priceTL: Math.round(retail * 0.5),
      commissionPct: 0,
      shippingTL: 0,
      includeVat: true,
      includeOtv: true,
      note: 'Koli / yüksek adetli toptan satış fiyatı',
    },
  ]
}

export function computeChannelProfit(ch: MarketingChannel, totalCostTL: number, kdvOrani: number, otvOrani: number) {
  const komisyonTL = ch.priceTL * (ch.commissionPct / 100)
  const afterKomisyon = ch.priceTL - komisyonTL
  const kdvTL = ch.includeVat ? afterKomisyon * (kdvOrani / 100) : 0
  const afterKdv = afterKomisyon - kdvTL
  const otvTL = ch.includeOtv ? totalCostTL * (otvOrani / 100) : 0
  const afterOtv = afterKdv - otvTL
  const afterKargo = afterOtv - ch.shippingTL
  const netProfitTL = afterKargo - totalCostTL
  const marginPct = ch.priceTL > 0 ? (netProfitTL / ch.priceTL) * 100 : 0
  return { komisyonTL, afterKomisyon, kdvTL, afterKdv, otvTL, afterOtv, afterKargo, netProfitTL, marginPct }
}

export function computeCollection(c: CostCollection, labor: LaborSettings) {
  const kur = c.usdKuru > 0 ? c.usdKuru : 1
  const extraSumTL = (labor.extraExpenses ?? []).reduce((s, e) => s + (Number(e.amountTL) || 0), 0)
  const totalFixedLaborTL = (labor.personelSayisi * labor.maas) + labor.elektrik + labor.diger + extraSumTL
  const laborPerUnitTL = labor.aylikUretimAdedi > 0 ? totalFixedLaborTL / labor.aylikUretimAdedi : 0
  const laborPerUnitUSD = laborPerUnitTL / kur

  const esansMl = (c.ml * c.esansOrani) / 100
  const esansUSD = (c.esansOrani * c.esansKgFiyati * c.ml) / 100000
  const esansTL = esansUSD * kur

  const alkolMl = Math.max(0, c.ml - esansMl)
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
    extraSumTL,
    totalFixedLaborTL,
    laborPerUnitTL,
    laborPerUnitUSD,
    esansMl,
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
  const [subTab, setSubTab] = useState<SubTab>('kokpit')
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
    extraExpenses: [],
  })
  const [collections, setCollections] = useState<CostCollection[]>([])
  const [activeId, setActiveId] = useState<string>('')

  // Form states: maliyet kalemi
  const [newItemName, setNewItemName] = useState('')
  const [newItemCurrency, setNewItemCurrency] = useState<'USD' | 'TL'>('USD')
  const [newItemAmount, setNewItemAmount] = useState('')

  // Form states: koleksiyon ekle
  const [newColName, setNewColName] = useState('')
  const [showNewColInput, setShowNewColInput] = useState(false)

  // Form states: genel gider kalemi
  const [newExpName, setNewExpName] = useState('')
  const [newExpAmount, setNewExpAmount] = useState('')
  const [newExpNote, setNewExpNote] = useState('')

  // Form states: pazarlama kanalı
  const [newChName, setNewChName] = useState('')
  const [newChPrice, setNewChPrice] = useState('')
  const [newChComm, setNewChComm] = useState('0')
  const [newChShip, setNewChShip] = useState('0')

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
          setLabor({ extraExpenses: [], ...j.labor })
          const normalized = (j.collections as CostCollection[]).map((c) => ({
            ...c,
            channels: Array.isArray(c.channels) && c.channels.length > 0 ? c.channels : defaultChannelsFor(c),
          }))
          setCollections(normalized)
          setActiveId(normalized[0]?.id || '')
        } else {
          showMsg('error', j.error || 'Maliyet verileri yüklenemedi')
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
    setCollections((prev) =>
      prev.map((c) => {
        if (c.id !== active.id) return c
        const next: CostCollection = { ...c, ...patch }
        // Soldaki E-Ticaret alanları değiştiğinde sağdaki "Perakende Satış (E-Ticaret)" kanalını da senkronize et
        if (
          ('satisFiyati' in patch || 'komisyonOrani' in patch || 'kargoGideri' in patch) &&
          Array.isArray(next.channels)
        ) {
          next.channels = next.channels.map((ch) =>
            ch.id === 'perakende'
              ? {
                  ...ch,
                  priceTL: next.satisFiyati,
                  commissionPct: next.komisyonOrani,
                  shippingTL: next.kargoGideri,
                }
              : ch,
          )
        }
        return next
      }),
    )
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
    updateActive({
      items: [...active.items, { id: `item_${Date.now()}`, name: newItemName.trim().toUpperCase(), currency: newItemCurrency, amount: amt }],
    })
    setNewItemName('')
    setNewItemAmount('')
  }

  const removeItem = (itemId: string) => {
    if (!active) return
    updateActive({ items: active.items.filter((it) => it.id !== itemId) })
  }

  const addFixedExpense = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newExpName.trim()) return
    const list: FixedExpenseItem[] = [
      ...(labor.extraExpenses ?? []),
      { id: `exp_${Date.now()}`, name: newExpName.trim(), amountTL: Number(newExpAmount) || 0, note: newExpNote.trim() || undefined },
    ]
    setLabor({ ...labor, extraExpenses: list })
    setNewExpName('')
    setNewExpAmount('')
    setNewExpNote('')
  }

  const updateFixedExpense = (id: string, patch: Partial<FixedExpenseItem>) => {
    setLabor({
      ...labor,
      extraExpenses: (labor.extraExpenses ?? []).map((x) => (x.id === id ? { ...x, ...patch } : x)),
    })
  }

  const removeFixedExpense = (id: string) => {
    setLabor({
      ...labor,
      extraExpenses: (labor.extraExpenses ?? []).filter((x) => x.id !== id),
    })
  }

  const activeChannels: MarketingChannel[] = useMemo(
    () => (active?.channels && active.channels.length > 0 ? active.channels : active ? defaultChannelsFor(active) : []),
    [active],
  )

  const updateChannel = (id: string, patch: Partial<MarketingChannel>) => {
    if (!active) return
    const nextChannels = activeChannels.map((ch) => (ch.id === id ? { ...ch, ...patch } : ch))
    const colPatch: Partial<CostCollection> = { channels: nextChannels }
    if (id === 'perakende') {
      if (patch.priceTL !== undefined) colPatch.satisFiyati = patch.priceTL
      if (patch.commissionPct !== undefined) colPatch.komisyonOrani = patch.commissionPct
      if (patch.shippingTL !== undefined) colPatch.kargoGideri = patch.shippingTL
    }
    updateActive(colPatch)
  }

  const addChannel = (e: React.FormEvent) => {
    e.preventDefault()
    if (!active || !newChName.trim()) return
    const created: MarketingChannel = {
      id: `ch_${Date.now()}`,
      name: newChName.trim(),
      priceTL: Number(newChPrice) || 0,
      commissionPct: Number(newChComm) || 0,
      shippingTL: Number(newChShip) || 0,
      includeVat: true,
      includeOtv: true,
    }
    updateActive({ channels: [...activeChannels, created] })
    setNewChName('')
    setNewChPrice('')
    setNewChComm('0')
    setNewChShip('0')
  }

  const removeChannel = (id: string) => {
    if (!active) return
    updateActive({ channels: activeChannels.filter((ch) => ch.id !== id) })
  }

  const createCollection = (e: React.FormEvent) => {
    e.preventDefault()
    const name = newColName.trim()
    if (!name) return
    const base = active || collections[0]
    const id = `col_${Date.now()}`
    const created: CostCollection = base
      ? {
          ...base,
          id,
          name,
          items: base.items.map((it) => ({ ...it })),
          channels: (base.channels ?? defaultChannelsFor(base)).map((ch) => ({ ...ch })),
        }
      : {
          id,
          name,
          esansOrani: 20,
          esansKgFiyati: 150,
          ml: 50,
          alkolLtFiyati: 1.35,
          koliFiyati: 1,
          usdKuru: effectiveKur,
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
    if (!created.channels) created.channels = defaultChannelsFor(created)
    setCollections((prev) => [...prev, created])
    setActiveId(id)
    setNewColName('')
    setShowNewColInput(false)
  }

  const deleteActiveCollection = async () => {
    if (!active || collections.length <= 1) return
    if (!(await adminConfirm(`"${active.name}" koleksiyonunu silmek istediğinize emin misiniz?`, { title: 'Koleksiyonu Sil', confirmLabel: 'Evet, Sil' }))) return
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
      const json = await res.json().catch(() => ({}))
      if (res.ok) showMsg('success', 'Tüm giderler, koleksiyon maliyetleri ve pazarlama fiyatları kaydedildi.')
      else showMsg('error', json.error || 'Kaydetme sırasında hata oluştu')
    } catch {
      showMsg('error', 'Bağlantı hatası oluştu')
    } finally {
      setSaving(false)
    }
  }

  if (loading || !active || !calc) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center text-gray-400">
        <RefreshCw size={24} className="animate-spin mx-auto mb-2" /> Maliyet kokpiti yükleniyor...
      </div>
    )
  }

  const numInput = (val: number, onChange: (v: number) => void) => (
    <FormattedNumInput
      value={Number.isFinite(val) ? val : 0}
      onChange={onChange}
      className="w-full px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-sm font-semibold text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-right"
    />
  )

  const collectionSelectorBar = (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold uppercase text-gray-400 mr-1">Koleksiyon:</span>
        {collections.map((c) => (
          <button
            key={c.id}
            onClick={() => setActiveId(c.id)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all ${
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
              className="px-3 py-1.5 bg-white border border-indigo-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button type="submit" className="px-3 py-1.5 bg-indigo-600 text-white rounded-xl text-xs font-bold">Ekle</button>
            <button type="button" onClick={() => setShowNewColInput(false)} className="px-2 py-1.5 text-xs text-gray-500">İptal</button>
          </form>
        ) : (
          <button
            onClick={() => setShowNewColInput(true)}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold border border-dashed border-indigo-300 text-indigo-700 bg-indigo-50/50 hover:bg-indigo-50 inline-flex items-center gap-1"
          >
            <Plus size={13} /> Yeni Koleksiyon
          </button>
        )}
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={() => {
            const id = `col_${Date.now()}`
            const copy = {
              ...active,
              id,
              name: `${active.name} (Kopya)`,
              items: active.items.map((it) => ({ ...it })),
              channels: activeChannels.map((ch) => ({ ...ch })),
            }
            setCollections((prev) => [...prev, copy])
            setActiveId(id)
          }}
          className="px-3 py-1.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-xs font-semibold text-gray-700 inline-flex items-center gap-1"
        >
          <Copy size={13} /> Kopyala
        </button>
        {collections.length > 1 && (
          <button
            onClick={deleteActiveCollection}
            className="px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-700 inline-flex items-center gap-1"
          >
            <Trash2 size={13} /> Sil
          </button>
        )}
      </div>
    </div>
  )

  return (
    <div className="space-y-6">
      {/* ÜST SABİT BAR: Alt Menüler + Ortak USD Kuru + Kaydet/Güncelle */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Alt Menüler */}
          <div className="flex flex-wrap items-center gap-1.5 bg-gray-100 p-1 rounded-xl">
            {[
              { key: 'kokpit' as const, label: 'Kokpit (Genel Bakış)', icon: LayoutDashboard },
              { key: 'giderler' as const, label: 'Genel Giderler', icon: Building2 },
              { key: 'maliyet' as const, label: 'Ürün Maliyetleri', icon: FlaskConical },
              { key: 'pazarlama' as const, label: 'Pazarlama & Fiyatlar', icon: TrendingUp },
              { key: 'fason' as const, label: 'Fason Üretim Teklifleri', icon: FileText },
              { key: 'b2b-sise' as const, label: 'B2B Şişe Kataloğu', icon: Package },
            ].map((t) => {
              const Icon = t.icon
              return (
                <button
                  key={t.key}
                  onClick={() => setSubTab(t.key)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-all ${
                    subTab === t.key
                      ? 'bg-gray-900 text-white shadow-sm'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-white/60'
                  }`}
                >
                  <Icon size={14} /> {t.label}
                </button>
              )
            })}
          </div>

          <button
            onClick={saveAll}
            disabled={saving}
            className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm disabled:opacity-50 inline-flex items-center gap-1.5"
          >
            <Save size={14} /> {saving ? 'Kaydediliyor...' : 'Kaydet / Güncelle'}
          </button>
        </div>

        {/* Ortak USD / TRY Kuru Çubuğu */}
        <div className="bg-gradient-to-r from-amber-50 via-white to-indigo-50 rounded-xl border border-amber-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-800">Ortak USD / TRY Kuru</div>
              <div className="text-[11px] text-gray-600">
                {rateMode === 'auto' && liveUsdKuru
                  ? `Otomatik canlı kur (${liveSource || 'Canlı'}): ₺${liveUsdKuru.toFixed(2)} — tüm USD kalemler bu kurla TL'ye çevrilir.`
                  : 'Manuel sabit kur kullanılıyor — tüm USD kalemler bu kurla TL\'ye çevrilir.'}
              </div>
            </div>
            <div className="inline-flex rounded-lg border border-gray-200 bg-white p-0.5">
              <button
                type="button"
                onClick={() => { setRateMode('auto'); if (!liveUsdKuru) refreshLiveRate() }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold ${rateMode === 'auto' ? 'bg-emerald-600 text-white' : 'text-gray-600'}`}
              >
                Otomatik {liveUsdKuru ? `(₺${liveUsdKuru.toFixed(2)})` : ''}
              </button>
              <button
                type="button"
                onClick={() => setRateMode('manual')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold ${rateMode === 'manual' ? 'bg-gray-900 text-white' : 'text-gray-600'}`}
              >
                Manuel
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-[11px] font-semibold text-gray-600">Kur (₺):</label>
            <input
              type="number"
              step="0.01"
              value={rateMode === 'auto' && liveUsdKuru ? liveUsdKuru : manualUsdKuru}
              onChange={(e) => { setManualUsdKuru(parseFloat(e.target.value) || 0); setRateMode('manual') }}
              className="w-20 px-2 py-1 bg-white border border-gray-300 rounded-lg text-xs font-bold text-gray-900 text-right"
            />
            <button
              type="button"
              onClick={refreshLiveRate}
              disabled={refreshingRate}
              className="px-2.5 py-1 rounded-lg border border-amber-300 bg-white hover:bg-amber-50 text-[11px] font-bold text-amber-800 inline-flex items-center gap-1 disabled:opacity-50"
            >
              <RefreshCw size={12} className={refreshingRate ? 'animate-spin' : ''} /> Canlı Kur Çek
            </button>
          </div>
        </div>
      </div>

      {/* ===================== ALT SAYFA 1: KOKPİT ===================== */}
      {subTab === 'kokpit' && (
        <div className="space-y-6">
          {collectionSelectorBar}

          {/* KPI Kartları */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
              <p className="text-xs uppercase tracking-wider text-gray-500 font-semibold">Üretim Maliyeti ({active.name})</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{fmtTL(calc.totalCostTL)}</p>
              <p className="text-[11px] text-gray-500 mt-1">Hammadde + Ambalaj + {fmtTL(calc.laborPerUnitTL)} Genel Gider</p>
            </div>
            <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
              <p className="text-xs uppercase tracking-wider text-gray-500 font-semibold">Genel Gider / İşçilik Payı</p>
              <p className="text-2xl font-bold text-indigo-700 mt-1">{fmtTL(calc.laborPerUnitTL)}</p>
              <p className="text-[11px] text-gray-500 mt-1">Aylık {fmtTL(calc.totalFixedLaborTL)} ÷ {labor.aylikUretimAdedi.toLocaleString('tr-TR')} adet</p>
            </div>
            <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
              <p className="text-xs uppercase tracking-wider text-gray-500 font-semibold">E-Ticaret Satış & Kesinti</p>
              <p className="text-2xl font-bold text-amber-700 mt-1">{fmtTL(active.satisFiyati)}</p>
              <p className="text-[11px] text-gray-500 mt-1">Kesinti (Kom+KDV+ÖTV+Kargo): {fmtTL(calc.komisyonTL + calc.kdvTL + calc.otvTL + active.kargoGideri)}</p>
            </div>
            <div className={`rounded-2xl border p-5 shadow-sm ${calc.netProfitTL >= 0 ? 'bg-emerald-50 border-emerald-200' : 'bg-rose-50 border-rose-200'}`}>
              <p className={`text-xs uppercase tracking-wider font-semibold ${calc.netProfitTL >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>E-Ticaret Net Kâr</p>
              <p className={`text-2xl font-bold mt-1 ${calc.netProfitTL >= 0 ? 'text-emerald-800' : 'text-rose-800'}`}>{fmtTL(calc.netProfitTL)}</p>
              <p className={`text-xs font-semibold mt-1 ${calc.netProfitTL >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>Net Marj: %{calc.marginPct.toFixed(1)}</p>
            </div>
          </div>

          {/* Kokpit Tam Karşılaştırma Tablosu */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-x-auto">
            <div className="px-5 py-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-bold text-sm text-gray-900">Kokpit — Tüm Koleksiyonlar Maliyet & Satış Kanalları Özeti</h3>
                <p className="text-xs text-gray-500">Satıra tıklayarak o koleksiyonu seçebilir, butonlardan ilgili alt sayfaya geçebilirsiniz.</p>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <button onClick={() => setSubTab('giderler')} className="px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 font-semibold text-gray-700">Genel Giderleri Düzenle</button>
                <button onClick={() => setSubTab('maliyet')} className="px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 font-semibold text-indigo-700">Maliyet Kalemleri</button>
                <button onClick={() => setSubTab('pazarlama')} className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 font-semibold text-emerald-700">Pazarlama & Fiyatlar</button>
              </div>
            </div>
            <table className="w-full text-xs text-left">
              <thead className="bg-gray-50 text-gray-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Koleksiyon</th>
                  <th className="px-4 py-3 text-right">Hacim / Esans / Alkol</th>
                  <th className="px-4 py-3 text-right">Üretim Maliyeti</th>
                  <th className="px-4 py-3 text-right">E-Ticaret Satış</th>
                  <th className="px-4 py-3 text-right">E-Ticaret Net Kâr</th>
                  <th className="px-4 py-3 text-left">Diğer Kanallar (Bayi / Toptan vb.)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {collections.map((c) => {
                  const r = computeCollection({ ...c, usdKuru: effectiveKur }, labor)
                  const chs = c.channels && c.channels.length > 0 ? c.channels : defaultChannelsFor(c)
                  return (
                    <tr
                      key={c.id}
                      onClick={() => setActiveId(c.id)}
                      className={`cursor-pointer hover:bg-gray-50 ${c.id === active.id ? 'bg-indigo-50/50' : ''}`}
                    >
                      <td className="px-4 py-3 font-bold text-gray-900">{c.name}</td>
                      <td className="px-4 py-3 text-right text-gray-600">{c.ml} ml · %{c.esansOrani} esans · {Number(r.alkolMl.toFixed(1))} ml alkol</td>
                      <td className="px-4 py-3 text-right font-mono font-semibold">{fmtTL(r.totalCostTL)} <span className="text-gray-400 font-normal">({fmtUSD(r.totalCostUSD)})</span></td>
                      <td className="px-4 py-3 text-right font-mono">{fmtTL(c.satisFiyati)}</td>
                      <td className={`px-4 py-3 text-right font-mono font-bold ${r.netProfitTL >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                        {fmtTL(r.netProfitTL)} <span className="font-normal">(%{r.marginPct.toFixed(1)})</span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          {chs.map((ch) => {
                            const cp = computeChannelProfit(ch, r.totalCostTL, c.kdvOrani, c.otvOrani)
                            return (
                              <span key={ch.id} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-gray-100 text-[11px]">
                                <span className="font-semibold text-gray-700">{ch.name}:</span>
                                <span className="font-mono">{fmtTL(ch.priceTL)}</span>
                                <span className={`font-bold ${cp.netProfitTL >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>({fmtTL(cp.netProfitTL)} kâr)</span>
                              </span>
                            )
                          })}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ===================== ALT SAYFA 2: GENEL GİDERLER ===================== */}
      {subTab === 'giderler' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-4">
            <div className="border-b border-gray-100 pb-3">
              <h3 className="font-bold text-gray-900 text-base">İşçilik & Sabit Giderler (Ortak)</h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Buradaki tüm aylık sabit giderler toplanıp <strong>Ay Başına Üretim Adedi</strong>ne bölünür; çıkan tutar her şişenin üretim maliyetine işçilik/genel gider payı olarak eklenir.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Personel Sayısı</label>
                {numInput(labor.personelSayisi, (v) => setLabor({ ...labor, personelSayisi: v }))}
                <p className="text-[11px] text-gray-400 mt-1">Üretimde çalışan toplam kişi</p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Personel Maaşı (TL / Kişi)</label>
                {numInput(labor.maas, (v) => setLabor({ ...labor, maas: v }))}
                <p className="text-[11px] text-gray-400 mt-1">Toplam personel gideri: {fmtTL(labor.personelSayisi * labor.maas)}</p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Elektrik (TL)</label>
                {numInput(labor.elektrik, (v) => setLabor({ ...labor, elektrik: v }))}
                <p className="text-[11px] text-gray-400 mt-1">Aylık ortalama enerji gideri</p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Diğer Giderler (TL)</label>
                {numInput(labor.diger, (v) => setLabor({ ...labor, diger: v }))}
                <p className="text-[11px] text-gray-400 mt-1">Kira, sarf, bakım vb. genel toplam</p>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-gray-700 mb-1">Ay Başına Üretim Adedi</label>
                {numInput(labor.aylikUretimAdedi, (v) => setLabor({ ...labor, aylikUretimAdedi: v }))}
                <p className="text-[11px] text-gray-400 mt-1">Formül: Aylık Sabit Toplam ÷ Aylık Üretim Adedi = Adet Başı İşçilik</p>
              </div>
            </div>

            <div className="bg-indigo-50/60 border border-indigo-100 rounded-xl p-4 space-y-1.5 text-xs">
              <div className="flex justify-between text-gray-700">
                <span>Personel + Elektrik + Diğer + Ek Kalemler:</span>
                <span className="font-bold text-gray-900">{fmtTL(calc.totalFixedLaborTL)}</span>
              </div>
              <div className="flex justify-between text-indigo-800 font-bold text-sm">
                <span>Ürün Başına Düşen Genel Gider / İşçilik:</span>
                <span>{fmtTL(calc.laborPerUnitTL)} ({fmtUSD(calc.laborPerUnitUSD)})</span>
              </div>
            </div>
          </div>

          {/* Dinamik Sabit Gider Kalemi Ekleme */}
          <div className="lg:col-span-6 bg-white rounded-2xl border border-gray-200 shadow-sm p-6 flex flex-col justify-between space-y-4">
            <div className="space-y-4">
              <div className="border-b border-gray-100 pb-3">
                <h3 className="font-bold text-gray-900 text-base">Ek Genel Gider Kalemleri</h3>
                <p className="text-xs text-gray-500 mt-0.5">Kira, doğalgaz, güvenlik, muhasebe, yazılım vb. ek aylık sabit giderleri kalem kalem ekleyebilirsiniz.</p>
              </div>

              {(labor.extraExpenses ?? []).length === 0 ? (
                <div className="p-6 text-center text-xs text-gray-400 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                  Henüz ek gider kalemi eklenmedi. Aşağıdaki formdan ekleyebilirsiniz.
                </div>
              ) : (
                <div className="space-y-2">
                  {(labor.extraExpenses ?? []).map((exp) => (
                    <div key={exp.id} className="grid grid-cols-12 gap-2 items-center bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-xs">
                      <div className="col-span-5">
                        <input
                          type="text"
                          value={exp.name}
                          onChange={(e) => updateFixedExpense(exp.id, { name: e.target.value })}
                          className="w-full font-bold text-gray-900 bg-transparent focus:outline-none"
                        />
                        {exp.note && <div className="text-[10px] text-gray-500 truncate">{exp.note}</div>}
                      </div>
                      <div className="col-span-5">
                        <input
                          type="number"
                          step="any"
                          value={exp.amountTL}
                          onChange={(e) => updateFixedExpense(exp.id, { amountTL: parseFloat(e.target.value) || 0 })}
                          className="w-full px-2 py-1 bg-white border border-gray-200 rounded-lg text-right font-semibold"
                        />
                      </div>
                      <div className="col-span-2 text-right">
                        <button onClick={() => removeFixedExpense(exp.id)} className="p-1.5 text-gray-400 hover:text-rose-600 rounded-lg">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <form onSubmit={addFixedExpense} className="pt-4 border-t border-gray-100 space-y-2.5">
              <div className="text-xs font-bold text-gray-700">Yeni Genel Gider Kalemi Ekle</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  placeholder="Gider adı (ör. Kira)"
                  value={newExpName}
                  onChange={(e) => setNewExpName(e.target.value)}
                  className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs"
                  required
                />
                <input
                  type="number"
                  step="any"
                  placeholder="Aylık Tutar (TL)"
                  value={newExpAmount}
                  onChange={(e) => setNewExpAmount(e.target.value)}
                  className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs text-right"
                  required
                />
                <input
                  type="text"
                  placeholder="Açıklama (opsiyonel)"
                  value={newExpNote}
                  onChange={(e) => setNewExpNote(e.target.value)}
                  className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs"
                />
              </div>
              <div className="flex items-center justify-between pt-1">
                <button type="submit" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5">
                  <Plus size={14} /> Gider Kalemi Ekle
                </button>
                <button type="button" onClick={saveAll} disabled={saving} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5">
                  <Save size={14} /> {saving ? 'Kaydediliyor...' : 'Değişiklikleri Kaydet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================== ALT SAYFA 3: ÜRÜN MALİYETLERİ (KOLEKSİYONLAR) ===================== */}
      {subTab === 'maliyet' && (
        <div className="space-y-6">
          {collectionSelectorBar}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Üretim Girdileri */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-4">
              <div className="border-b border-gray-100 pb-3">
                <h3 className="font-bold text-gray-900 text-base flex items-center gap-2">
                  <Calculator size={16} className="text-indigo-600" /> Koleksiyon & Üretim Girdileri
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">Esans, şişe hacmi ve alkol değerlerini girin; reçete maliyetleri otomatik hesaplanır.</p>
              </div>

              <div className="space-y-3 text-sm">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Koleksiyon İsmi</label>
                  <input
                    type="text"
                    value={active.name}
                    onChange={(e) => updateActive({ name: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl font-bold text-gray-900"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Esans Oranı (%)</label>
                    {numInput(active.esansOrani, (v) => updateActive({ esansOrani: v }))}
                    <p className="text-[11px] text-gray-400 mt-1">Esans hacmi: {Number(calc.esansMl.toFixed(1))} ml</p>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Esans KG Fiyatı (USD)</label>
                    {numInput(active.esansKgFiyati, (v) => updateActive({ esansKgFiyati: v }))}
                    <p className="text-[11px] text-gray-400 mt-1">1000 gr (1 kg) esans birim fiyatı</p>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Şişe Hacmi (ML)</label>
                    {numInput(active.ml, (v) => updateActive({ ml: v }))}
                    <p className="text-[11px] text-gray-400 mt-1">Toplam dolum hacmi</p>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Alkol LT Fiyatı (USD)</label>
                    {numInput(active.alkolLtFiyati, (v) => updateActive({ alkolLtFiyati: v }))}
                    <p className="text-[11px] text-gray-400 mt-1">Net alkol: {Number(calc.alkolMl.toFixed(1))} ml (Şişe − Esans)</p>
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Koli Fiyatı (USD / 80 adet)</label>
                    {numInput(active.koliFiyati, (v) => updateActive({ koliFiyati: v }))}
                    <p className="text-[11px] text-gray-400 mt-1">Formül: Koli Fiyatı ÷ 80 = Adet başına koli maliyeti</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Maliyet Kalemleri */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-gray-200 shadow-sm p-6 flex flex-col justify-between space-y-4">
              <div>
                <div className="border-b border-gray-100 pb-3 mb-3 flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-gray-900 text-base">Maliyet Kalemleri ({active.name})</h3>
                    <p className="text-xs text-gray-500">Yeşil satırlar formülden otomatik hesaplanır; diğer kalemleri düzenleyebilir veya yeni kalem ekleyebilirsiniz.</p>
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="grid grid-cols-12 gap-2 text-[11px] font-bold text-gray-400 uppercase px-2">
                    <div className="col-span-4">Kalem & Açıklama</div>
                    <div className="col-span-4 text-right">Birim / Formül</div>
                    <div className="col-span-2 text-right">USD</div>
                    <div className="col-span-2 text-right">TL</div>
                  </div>

                  {[
                    {
                      name: 'ESANS',
                      note: `(%${active.esansOrani} × $${active.esansKgFiyati} × ${active.ml}ml) ÷ 100.000`,
                      desc: `${Number(calc.esansMl.toFixed(1))} ml`,
                      usd: calc.esansUSD,
                      tl: calc.esansTL,
                    },
                    {
                      name: 'ALKOL',
                      note: `(${active.ml}ml − ${Number(calc.esansMl.toFixed(1))}ml) × $${active.alkolLtFiyati} ÷ 1000`,
                      desc: `${Number(calc.alkolMl.toFixed(1))} ml`,
                      usd: calc.alkolUSD,
                      tl: calc.alkolTL,
                    },
                    {
                      name: 'KOLİ',
                      note: `$${active.koliFiyati} ÷ 80 adet`,
                      desc: '1/80 koli',
                      usd: calc.koliUSD,
                      tl: calc.koliTL,
                    },
                    {
                      name: 'İŞÇİLİK / GENEL GİDER',
                      note: `${fmtTL(calc.totalFixedLaborTL)} ÷ ${labor.aylikUretimAdedi.toLocaleString('tr-TR')} adet`,
                      desc: 'Otomatik',
                      usd: calc.laborPerUnitUSD,
                      tl: calc.laborPerUnitTL,
                    },
                  ].map((row) => (
                    <div key={row.name} className="grid grid-cols-12 gap-2 items-center bg-emerald-50/50 border border-emerald-100 rounded-xl px-2.5 py-2">
                      <div className="col-span-4">
                        <div className="font-bold text-gray-800">{row.name}</div>
                        <div className="text-[10px] text-emerald-700">{row.note}</div>
                      </div>
                      <div className="col-span-4 text-right text-[11px] text-emerald-700 font-semibold">{row.desc}</div>
                      <div className="col-span-2 text-right font-mono">{fmtUSD(row.usd)}</div>
                      <div className="col-span-2 text-right font-mono font-bold">{fmtTL(row.tl)}</div>
                    </div>
                  ))}

                  {calc.customRows.map((it) => (
                    <div key={it.id} className="grid grid-cols-12 gap-2 items-center bg-gray-50 border border-gray-200 rounded-xl px-2.5 py-1.5">
                      <div className="col-span-4 flex items-center gap-1.5 min-w-0">
                        <button onClick={() => removeItem(it.id)} className="text-gray-400 hover:text-rose-600 shrink-0" title="Kalemi Sil">
                          <Trash2 size={13} />
                        </button>
                        <input
                          type="text"
                          value={it.name}
                          onChange={(e) => updateItem(it.id, { name: e.target.value })}
                          className="w-full bg-transparent font-bold text-gray-800 focus:outline-none truncate"
                        />
                      </div>
                      <div className="col-span-4 flex items-center gap-1 justify-end">
                        <select
                          value={it.currency}
                          onChange={(e) => updateItem(it.id, { currency: e.target.value as 'USD' | 'TL' })}
                          className="bg-white border border-gray-200 rounded px-1.5 py-1 text-[10px] font-bold"
                        >
                          <option value="USD">USD</option>
                          <option value="TL">TL</option>
                        </select>
                        <input
                          type="number"
                          step="any"
                          value={it.amount}
                          onChange={(e) => updateItem(it.id, { amount: parseFloat(e.target.value) || 0 })}
                          className="w-24 bg-white border border-gray-200 rounded px-2 py-1 text-right font-semibold"
                        />
                      </div>
                      <div className="col-span-2 text-right font-mono text-gray-600">{fmtUSD(it.usd)}</div>
                      <div className="col-span-2 text-right font-mono font-semibold text-gray-900">{fmtTL(it.tl)}</div>
                    </div>
                  ))}

                  <div className="grid grid-cols-12 gap-2 items-center bg-gray-900 text-white rounded-xl px-3 py-3 mt-2">
                    <div className="col-span-8 font-bold text-xs uppercase">
                      Toplam Üretim Maliyeti ({active.name}) <span className="normal-case font-normal text-gray-300">(KDV Dahil Değildir)</span>
                    </div>
                    <div className="col-span-2 text-right font-mono text-xs">{fmtUSD(calc.totalCostUSD)}</div>
                    <div className="col-span-2 text-right font-mono font-bold text-sm">{fmtTL(calc.totalCostTL)}</div>
                  </div>

                  {(() => {
                    const costKdvRate = active.costKdvOrani ?? 20
                    const costOtvRate = active.costOtvOrani ?? 20
                    const kdvUSD = calc.totalCostUSD * (costKdvRate / 100)
                    const kdvTL = calc.totalCostTL * (costKdvRate / 100)
                    const otvUSD = calc.totalCostUSD * (costOtvRate / 100)
                    const otvTL = calc.totalCostTL * (costOtvRate / 100)
                    const grandUSD = calc.totalCostUSD + kdvUSD + otvUSD
                    const grandTL = calc.totalCostTL + kdvTL + otvTL
                    return (
                      <>
                        <div className="grid grid-cols-12 gap-2 items-center bg-amber-50/70 border border-amber-200 rounded-xl px-2.5 py-1.5">
                          <div className="col-span-4 font-bold text-gray-800">KDV</div>
                          <div className="col-span-4 flex items-center gap-1 justify-end">
                            <span className="text-[11px] font-bold text-gray-500">%</span>
                            <input
                              type="number"
                              step="any"
                              value={costKdvRate}
                              onChange={(e) => updateActive({ costKdvOrani: parseFloat(e.target.value) || 0 })}
                              className="w-20 bg-white border border-amber-200 rounded px-2 py-1 text-right font-semibold"
                            />
                          </div>
                          <div className="col-span-2 text-right font-mono text-gray-600">{fmtUSD(kdvUSD)}</div>
                          <div className="col-span-2 text-right font-mono font-semibold text-gray-900">{fmtTL(kdvTL)}</div>
                        </div>

                        <div className="grid grid-cols-12 gap-2 items-center bg-amber-50/70 border border-amber-200 rounded-xl px-2.5 py-1.5">
                          <div className="col-span-4 font-bold text-gray-800">ÖTV</div>
                          <div className="col-span-4 flex items-center gap-1 justify-end">
                            <span className="text-[11px] font-bold text-gray-500">%</span>
                            <input
                              type="number"
                              step="any"
                              value={costOtvRate}
                              onChange={(e) => updateActive({ costOtvOrani: parseFloat(e.target.value) || 0 })}
                              className="w-20 bg-white border border-amber-200 rounded px-2 py-1 text-right font-semibold"
                            />
                          </div>
                          <div className="col-span-2 text-right font-mono text-gray-600">{fmtUSD(otvUSD)}</div>
                          <div className="col-span-2 text-right font-mono font-semibold text-gray-900">{fmtTL(otvTL)}</div>
                        </div>

                        <div className="grid grid-cols-12 gap-2 items-center bg-indigo-950 text-white rounded-xl px-3 py-3">
                          <div className="col-span-8 font-bold text-xs uppercase">Maliyet + KDV + ÖTV Toplam Tutar</div>
                          <div className="col-span-2 text-right font-mono text-xs">{fmtUSD(grandUSD)}</div>
                          <div className="col-span-2 text-right font-mono font-bold text-sm">{fmtTL(grandTL)}</div>
                        </div>
                      </>
                    )
                  })()}
                </div>
              </div>

              <form onSubmit={addItem} className="pt-4 border-t border-gray-100 space-y-2">
                <div className="text-xs font-bold text-gray-700">Yeni Maliyet Kalemi Ekle</div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    placeholder="Kalem adı (ör. Kutulama)"
                    value={newItemName}
                    onChange={(e) => setNewItemName(e.target.value)}
                    className="flex-1 min-w-[160px] px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs"
                  />
                  <select
                    value={newItemCurrency}
                    onChange={(e) => setNewItemCurrency(e.target.value as 'USD' | 'TL')}
                    className="px-2.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold"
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
                    className="w-24 px-2.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs text-right"
                  />
                  <button type="submit" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold">
                    Ekle
                  </button>
                  <button type="button" onClick={saveAll} disabled={saving} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold">
                    {saving ? '...' : 'Kaydet'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ===================== ALT SAYFA 4: PAZARLAMA & FİYATLANDIRMA ===================== */}
      {subTab === 'pazarlama' && (
        <div className="space-y-6">
              {collectionSelectorBar}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Sol: E-Ticaret Detaylı Vergi & Kesinti Dökümü */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-4">
              <div className="border-b border-gray-100 pb-3">
                <h3 className="font-bold text-gray-900 text-base">E-Ticaret Hesaplama ({active.name})</h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Üretim Maliyeti: <strong className="text-gray-900">{fmtTL(calc.totalCostTL)}</strong> ({fmtUSD(calc.totalCostUSD)}) baz alınarak adım adım vergi ve komisyon düşülür.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Perakende Satış Fiyatı (TL)</label>
                  {numInput(active.satisFiyati, (v) => updateActive({ satisFiyati: v }))}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Pazaryeri Komisyonu (%)</label>
                  {numInput(active.komisyonOrani, (v) => updateActive({ komisyonOrani: v }))}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Kargo Gideri (TL)</label>
                  {numInput(active.kargoGideri, (v) => updateActive({ kargoGideri: v }))}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">KDV Oranı (%)</label>
                  {numInput(active.kdvOrani, (v) => updateActive({ kdvOrani: v }))}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">ÖTV (% Üretim Maliyetinden)</label>
                  {numInput(active.otvOrani, (v) => updateActive({ otvOrani: v }))}
                </div>
              </div>

              <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 space-y-2 text-xs">
                <div className="flex justify-between font-bold text-gray-900">
                  <span>1. Brüt Satış Fiyatı</span>
                  <span>{fmtTL(active.satisFiyati)}</span>
                </div>
                <div className="flex justify-between text-rose-600">
                  <span>(-) Komisyon (Satış × %{active.komisyonOrani})</span>
                  <span>-{fmtTL(calc.komisyonTL)}</span>
                </div>
                <div className="flex justify-between text-gray-600 border-t border-gray-200 pt-1">
                  <span>Komisyon Sonrası Kalan</span>
                  <span className="font-semibold">{fmtTL(calc.afterKomisyon)}</span>
                </div>
                <div className="flex justify-between text-rose-600">
                  <span>(-) KDV (Kalan × %{active.kdvOrani})</span>
                  <span>-{fmtTL(calc.kdvTL)}</span>
                </div>
                <div className="flex justify-between text-gray-600 border-t border-gray-200 pt-1">
                  <span>KDV Sonrası Kalan</span>
                  <span className="font-semibold">{fmtTL(calc.afterKdv)}</span>
                </div>
                <div className="flex justify-between text-rose-600">
                  <span>(-) ÖTV (Üretim Maliyeti × %{active.otvOrani})</span>
                  <span>-{fmtTL(calc.otvTL)}</span>
                </div>
                <div className="flex justify-between text-gray-600 border-t border-gray-200 pt-1">
                  <span>ÖTV Sonrası Kalan</span>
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
                  <span>(-) Toplam Üretim Maliyeti</span>
                  <span>-{fmtTL(calc.totalCostTL)}</span>
                </div>
                <div className={`flex justify-between text-sm font-bold border-t-2 pt-2 ${calc.netProfitTL >= 0 ? 'text-emerald-700 border-emerald-200' : 'text-rose-700 border-rose-200'}`}>
                  <span>NET KÂR</span>
                  <span>{fmtTL(calc.netProfitTL)} (%{calc.marginPct.toFixed(1)})</span>
                </div>
              </div>
            </div>

            {/* Sağ: Satış Kanalları (Bayi, Perakende, Toptan, Özel Kanallar) */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-gray-200 shadow-sm p-6 flex flex-col justify-between space-y-4">
              <div className="space-y-4">
                <div className="border-b border-gray-100 pb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-gray-900 text-base">Satış Kanalları & Fiyatlandırma ({active.name})</h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Üretim maliyeti (<strong className="text-gray-800">{fmtTL(calc.totalCostTL)}</strong>) üzerine Perakende, Bayi, Toptan veya özel kanallar tanımlayıp net kârı görün.
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  {activeChannels.map((ch) => {
                    const p = computeChannelProfit(ch, calc.totalCostTL, active.kdvOrani, active.otvOrani)
                    return (
                      <div key={ch.id} className="bg-gray-50 border border-gray-200 rounded-2xl p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 flex-1 min-w-[180px]">
                            <input
                              type="text"
                              value={ch.name}
                              onChange={(e) => updateChannel(ch.id, { name: e.target.value })}
                              className="font-bold text-sm text-gray-900 bg-transparent border-b border-transparent focus:border-indigo-400 focus:outline-none w-full"
                            />
                          </div>
                          <div className="flex items-center gap-3">
                            <span className={`px-2.5 py-1 rounded-lg text-xs font-bold ${p.netProfitTL >= 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                              Net Kâr: {fmtTL(p.netProfitTL)} (%{p.marginPct.toFixed(1)})
                            </span>
                            <button onClick={() => removeChannel(ch.id)} className="text-gray-400 hover:text-rose-600" title="Kanalı Sil">
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                          <div>
                            <label className="block text-[10px] font-semibold text-gray-500 mb-0.5">Satış Fiyatı (TL)</label>
                            <input
                              type="number"
                              step="any"
                              value={ch.priceTL}
                              onChange={(e) => updateChannel(ch.id, { priceTL: parseFloat(e.target.value) || 0 })}
                              className="w-full px-2 py-1.5 bg-white border border-gray-200 rounded-lg font-bold text-right"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-semibold text-gray-500 mb-0.5">Komisyon / İsk. (%)</label>
                            <input
                              type="number"
                              step="any"
                              value={ch.commissionPct}
                              onChange={(e) => updateChannel(ch.id, { commissionPct: parseFloat(e.target.value) || 0 })}
                              className="w-full px-2 py-1.5 bg-white border border-gray-200 rounded-lg font-semibold text-right"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-semibold text-gray-500 mb-0.5">Kargo / Gider (TL)</label>
                            <input
                              type="number"
                              step="any"
                              value={ch.shippingTL}
                              onChange={(e) => updateChannel(ch.id, { shippingTL: parseFloat(e.target.value) || 0 })}
                              className="w-full px-2 py-1.5 bg-white border border-gray-200 rounded-lg font-semibold text-right"
                            />
                          </div>
                          <label className="flex items-center gap-1.5 bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 cursor-pointer self-end h-[34px]">
                            <input type="checkbox" checked={ch.includeVat} onChange={(e) => updateChannel(ch.id, { includeVat: e.target.checked })} />
                            <span className="font-semibold text-gray-700">KDV (%{active.kdvOrani})</span>
                          </label>
                          <label className="flex items-center gap-1.5 bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 cursor-pointer self-end h-[34px]">
                            <input type="checkbox" checked={ch.includeOtv} onChange={(e) => updateChannel(ch.id, { includeOtv: e.target.checked })} />
                            <span className="font-semibold text-gray-700">ÖTV (%{active.otvOrani})</span>
                          </label>
                        </div>

                        <div className="text-[11px] text-gray-500 flex flex-wrap items-center gap-x-4 gap-y-1">
                          <span className="inline-flex items-center gap-1"><Info size={11} /> Maliyet: {fmtTL(calc.totalCostTL)}</span>
                          <span>Komisyon: -{fmtTL(p.komisyonTL)}</span>
                          <span>KDV: -{fmtTL(p.kdvTL)}</span>
                          <span>ÖTV: -{fmtTL(p.otvTL)}</span>
                          <span>Kargo: -{fmtTL(ch.shippingTL)}</span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Yeni Kanal Ekle */}
              <form onSubmit={addChannel} className="pt-4 border-t border-gray-100 space-y-2.5">
                <div className="text-xs font-bold text-gray-700">Yeni Satış Kanalı / Fiyat Ekle</div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <input
                    type="text"
                    placeholder="Kanal adı (ör. İhracat / VIP Bayi)"
                    value={newChName}
                    onChange={(e) => setNewChName(e.target.value)}
                    className="sm:col-span-2 px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs"
                    required
                  />
                  <input
                    type="number"
                    step="any"
                    placeholder="Satış Fiyatı (TL)"
                    value={newChPrice}
                    onChange={(e) => setNewChPrice(e.target.value)}
                    className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs text-right"
                    required
                  />
                  <input
                    type="number"
                    step="any"
                    placeholder="Komisyon %"
                    value={newChComm}
                    onChange={(e) => setNewChComm(e.target.value)}
                    className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs text-right"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      step="any"
                      placeholder="Kargo (TL)"
                      value={newChShip}
                      onChange={(e) => setNewChShip(e.target.value)}
                      className="w-28 px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs text-right"
                    />
                    <button type="submit" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5">
                      <Plus size={14} /> Kanal Ekle
                    </button>
                  </div>
                  <button type="button" onClick={saveAll} disabled={saving} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5">
                    <Save size={14} /> {saving ? 'Kaydediliyor...' : 'Tümünü Kaydet'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ===================== ALT SAYFA 5: FASON ÜRETİM TEKLİFLERİ ===================== */}
      {subTab === 'fason' && (
        <FasonQuotesSubTab
          adminFetch={adminFetch}
          showMsg={showMsg}
          collections={collections}
          effectiveKur={effectiveKur}
          defaultLaborPerUnitTL={calc.laborPerUnitTL}
        />
      )}

      {/* ===================== ALT SAYFA 6: B2B ŞİŞE KATALOĞU ===================== */}
      {subTab === 'b2b-sise' && (
        <B2BBottlesSubTab
          showMsg={showMsg}
          onGoToFason={() => setSubTab('fason')}
        />
      )}
    </div>
  )
}
