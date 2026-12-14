'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  Save, TrendingUp, RefreshCw, ShieldCheck, AlertTriangle, Calculator, Layers, Target
} from 'lucide-react'
import type { CostCollection, LaborSettings } from '@/lib/costCalculator'
import { computeCollection } from './CostCalculatorTab'
import FormattedNumInput from './FormattedNumInput'

type AdminFetch = (url: string, options?: RequestInit) => Promise<Response>
type ShowMsg = (type: 'success' | 'error', text: string) => void

type ScenarioRule = {
  id: string
  rule_key: string
  rule_value: number
  description: string
  is_active: boolean
}

const fmtTL = (n: number) => '₺' + Math.round(n).toLocaleString('tr-TR')
const fmtTL2 = (n: number) => '₺' + n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const fmtInt = (n: number) => Math.round(n).toLocaleString('tr-TR')

export default function ProfitSimulatorTab({
  adminFetch,
  showMsg,
  rules,
  setRules,
  onSaveRule,
}: {
  adminFetch: AdminFetch
  showMsg: ShowMsg
  rules: ScenarioRule[]
  setRules: React.Dispatch<React.SetStateAction<ScenarioRule[]>>
  onSaveRule: (key: string, value: number) => Promise<void>
}) {
  const [loadingCost, setLoadingCost] = useState(true)
  const [saving, setSaving] = useState(false)
  const [collections, setCollections] = useState<CostCollection[]>([])
  const [labor, setLabor] = useState<LaborSettings>({
    personelSayisi: 4,
    maas: 60000,
    elektrik: 7000,
    diger: 100000,
    aylikUretimAdedi: 10000,
    extraExpenses: [],
  })
  const [effectiveKur, setEffectiveKur] = useState<number>(45)
  const [selectedColId, setSelectedColId] = useState<string>('')

  // Simülasyona özel kanal adetleri (ek olarak)
  const [marketplaceDailyOrders, setMarketplaceDailyOrders] = useState<number>(8)
  const [dealerDailyOrders, setDealerDailyOrders] = useState<number>(4)
  const [adSpendDailyTL, setAdSpendDailyTL] = useState<number>(1500)

  useEffect(() => {
    let alive = true
    adminFetch('/api/admin/cost-collections')
      .then(async (r) => {
        const j = await r.json()
        if (!alive) return
        if (r.ok && Array.isArray(j.collections)) {
          const kur = j.rateMode === 'auto' && j.liveUsdKuru ? Number(j.liveUsdKuru) : Number(j.manualUsdKuru) || 45
          setEffectiveKur(kur)
          setLabor({ extraExpenses: [], ...j.labor })
          setCollections(j.collections)
          setSelectedColId(j.collections[0]?.id || '')
        }
      })
      .catch(() => { /* fallback: mevcut rules ile çalışır */ })
      .finally(() => { if (alive) setLoadingCost(false) })
    return () => { alive = false }
  }, [adminFetch])

  const getVal = (key: string, fallback: number) => {
    const r = rules.find((x) => x.rule_key === key)
    return r ? r.rule_value : fallback
  }

  const setVal = (key: string, value: number) => {
    setRules((prev) => {
      if (prev.some((x) => x.rule_key === key)) {
        return prev.map((x) => (x.rule_key === key ? { ...x, rule_value: value } : x))
      }
      return [...prev, { id: key, rule_key: key, rule_value: value, description: '', is_active: true }]
    })
  }

  const saveAllRules = async () => {
    setSaving(true)
    const keys = [
      'GUNLUK_SATIS_SAYISI',
      'ELCI_DAILY_ORDERS',
      'REFERRAL_PER_SALE_PERCENT',
      'REFERRAL_CONVERSION_PERCENT',
      'REFERRAL_REWARD_EXISTING',
      'REFERRAL_REWARD_NEW',
      'AFFILIATE_COMMISSION_RATE',
      'TARGET_PROFIT_MARGIN_PERCENT',
      'SIM_PERIOD_DAYS',
      'SIM_SHIPPING_COST_TRY',
      'AVG_SALE_PRICE_TRY',
    ]
    try {
      await Promise.all(
        keys.map((k) => {
          const r = rules.find((x) => x.rule_key === k)
          return r ? onSaveRule(k, r.rule_value) : Promise.resolve()
        }),
      )
      showMsg('success', 'Simülasyon varsayımları kalıcı olarak kaydedildi.')
    } catch {
      showMsg('error', 'Kaydetme sırasında hata oluştu')
    } finally {
      setSaving(false)
    }
  }

  const selectedCol = useMemo(
    () => collections.find((c) => c.id === selectedColId) || collections[0] || null,
    [collections, selectedColId],
  )
  const colCalc = useMemo(
    () => (selectedCol ? computeCollection({ ...selectedCol, usdKuru: effectiveKur }, labor) : null),
    [selectedCol, effectiveKur, labor],
  )

  // Girdiler
  const gunlukWebSatis = getVal('GUNLUK_SATIS_SAYISI', 20)
  const elciSiparis = getVal('ELCI_DAILY_ORDERS', 3)
  const tavsiyeOrani = getVal('REFERRAL_PER_SALE_PERCENT', 5)
  const donusumOrani = getVal('REFERRAL_CONVERSION_PERCENT', 35)
  const davetEdenOdulu = getVal('REFERRAL_REWARD_EXISTING', 200)
  const yeniUyeOdulu = getVal('REFERRAL_REWARD_NEW', 90)
  const elciKomisyon = getVal('AFFILIATE_COMMISSION_RATE', 15)
  const hedefKarYuzdesi = getVal('TARGET_PROFIT_MARGIN_PERCENT', 20)
  const simPeriyot = Math.max(1, getVal('SIM_PERIOD_DAYS', 30))

  // Maliyet & Fiyat tabanı: Seçili koleksiyondan otomatik gelir (yoksa Senaryo Kuralları'ndan)
  const urunMaliyetiTL = colCalc ? colCalc.totalCostTL : 150
  const laborPerUnitTL = colCalc ? colCalc.laborPerUnitTL : 34.7
  const totalFixedLaborTL = colCalc ? colCalc.totalFixedLaborTL : 347000
  const satisFiyati = selectedCol ? selectedCol.satisFiyati : getVal('AVG_SALE_PRICE_TRY', 600)
  const kargoTL = selectedCol ? selectedCol.kargoGideri : getVal('SIM_SHIPPING_COST_TRY', 110)
  const mpKomisyonPct = selectedCol ? selectedCol.komisyonOrani : 22
  const kdvPct = selectedCol ? selectedCol.kdvOrani : 20
  const otvPct = selectedCol ? selectedCol.otvOrani : 20

  // Vergi kesintisi yardımcısı (Perakende satışta KDV satış kalanından, ÖTV üretim maliyetinden)
  const otvUnitTL = urunMaliyetiTL * (otvPct / 100)
  const webKdvUnitTL = satisFiyati * (kdvPct / 100)

  // 1. Web Doğrudan Satış (Organik + Reklam)
  const webCiro = gunlukWebSatis * satisFiyati
  const webMaliyet = gunlukWebSatis * (urunMaliyetiTL + kargoTL + webKdvUnitTL + otvUnitTL)
  const webNetKar = webCiro - webMaliyet - adSpendDailyTL

  // 2. Pazaryeri (Trendyol / Hepsiburada)
  const mpKomisyonUnitTL = satisFiyati * (mpKomisyonPct / 100)
  const mpKdvUnitTL = (satisFiyati - mpKomisyonUnitTL) * (kdvPct / 100)
  const mpCiro = marketplaceDailyOrders * satisFiyati
  const mpMaliyet = marketplaceDailyOrders * (urunMaliyetiTL + kargoTL + mpKomisyonUnitTL + mpKdvUnitTL + otvUnitTL)
  const mpNetKar = mpCiro - mpMaliyet

  // 3. Müşteri Tavsiyesi (Kayıt anı sabit ödül, komisyonsuz)
  const donusenTavsiye = gunlukWebSatis * (tavsiyeOrani / 100) * (donusumOrani / 100)
  const mevcutOdulToplami = davetEdenOdulu + yeniUyeOdulu
  const hedefKarTutari = urunMaliyetiTL * (hedefKarYuzdesi / 100)
  const maksOdulButcesi = satisFiyati - urunMaliyetiTL - webKdvUnitTL - otvUnitTL - hedefKarTutari
  const butceUygun = mevcutOdulToplami <= maksOdulButcesi
  const refCiro = donusenTavsiye * satisFiyati
  const refMaliyet = donusenTavsiye * (urunMaliyetiTL + kargoTL + webKdvUnitTL + otvUnitTL + mevcutOdulToplami)
  const refNetKar = refCiro - refMaliyet

  // 4. Elçi / Influencer
  const elciCiro = elciSiparis * satisFiyati
  const elciKomisyonTL = elciCiro * (elciKomisyon / 100)
  const elciMaliyet = elciSiparis * (urunMaliyetiTL + kargoTL + webKdvUnitTL + otvUnitTL) + elciKomisyonTL
  const elciNetKar = elciCiro - elciMaliyet

  // 5. Bayi / Toptan (%30 iskontolu örnek veya koleksiyon bayi kanalından)
  const bayiChannel = selectedCol?.channels?.find((ch) => ch.id === 'bayi')
  const bayiPrice = bayiChannel ? bayiChannel.priceTL : Math.round(satisFiyati * 0.7)
  const bayiKdvUnit = (!bayiChannel || bayiChannel.includeVat) ? bayiPrice * (kdvPct / 100) : 0
  const bayiOtvUnit = (!bayiChannel || bayiChannel.includeOtv) ? otvUnitTL : 0
  const bayiCiro = dealerDailyOrders * bayiPrice
  const bayiMaliyet = dealerDailyOrders * (urunMaliyetiTL + (bayiChannel?.shippingTL ?? 0) + bayiKdvUnit + bayiOtvUnit)
  const bayiNetKar = bayiCiro - bayiMaliyet

  // Günlük & Periyot Toplamları
  const totalDailyOrders = gunlukWebSatis + marketplaceDailyOrders + donusenTavsiye + elciSiparis + dealerDailyOrders
  const totalDailyCiro = webCiro + mpCiro + refCiro + elciCiro + bayiCiro
  const totalDailyNetKar = webNetKar + mpNetKar + refNetKar + elciNetKar + bayiNetKar
  const totalDailyMargin = totalDailyCiro > 0 ? (totalDailyNetKar / totalDailyCiro) * 100 : 0

  const periodCiro = totalDailyCiro * simPeriyot
  const periodNetKar = totalDailyNetKar * simPeriyot
  const periodOrders = totalDailyOrders * simPeriyot

  // Başabaş (Break-even): üretim maliyetine dahil edilen aylık sabit giderin bu hacimle % kaçı karşılanıyor?
  const monthlyUnits = totalDailyOrders * 30
  const coveredFixedTL = monthlyUnits * laborPerUnitTL
  const fixedCoveragePct = totalFixedLaborTL > 0 ? (coveredFixedTL / totalFixedLaborTL) * 100 : 100
  const breakEvenDailyUnits = laborPerUnitTL > 0 ? Math.ceil(totalFixedLaborTL / 30 / laborPerUnitTL) : 0

  const channelsSummary = [
    { name: 'Web Doğrudan (Organik + Reklam)', orders: gunlukWebSatis, ciro: webCiro, cost: webMaliyet + adSpendDailyTL, net: webNetKar, color: 'bg-indigo-500' },
    { name: 'Pazaryeri (Trendyol / HB)', orders: marketplaceDailyOrders, ciro: mpCiro, cost: mpMaliyet, net: mpNetKar, color: 'bg-orange-500' },
    { name: 'Müşteri Tavsiye Döngüsü', orders: donusenTavsiye, ciro: refCiro, cost: refMaliyet, net: refNetKar, color: 'bg-emerald-500' },
    { name: 'Elçi / Influencer Kanalı', orders: elciSiparis, ciro: elciCiro, cost: elciMaliyet, net: elciNetKar, color: 'bg-amber-500' },
    { name: 'Bayi / Toptan Kanalı', orders: dealerDailyOrders, ciro: bayiCiro, cost: bayiMaliyet, net: bayiNetKar, color: 'bg-purple-500' },
  ]

  return (
    <div className="space-y-6">
      {/* ÜST BİLGi & KOLEKSİYON SEÇİCİ */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <Layers size={18} className="text-indigo-600" />
            <h3 className="font-bold text-gray-900 text-base">Çok Kanallı Büyüme & Kârlılık Simülatörü</h3>
            <span className="text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full">
              Maliyet Modülüyle Senkron (Kur: ₺{effectiveKur.toLocaleString('tr-TR', { maximumFractionDigits: 2 })})
            </span>
          </div>
          <p className="text-xs text-gray-500">
            Maliyet Hesaplama modülündeki gerçek koleksiyon reçetesi ve genel giderleri baz alarak 5 satış kanalının günlük ve {fmtInt(simPeriyot)} günlük net kârını simüle eder.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 bg-gray-100 p-1 rounded-xl">
            {loadingCost ? (
              <span className="px-3 py-1 text-xs text-gray-400 inline-flex items-center gap-1"><RefreshCw size={12} className="animate-spin" /> Yükleniyor...</span>
            ) : collections.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelectedColId(c.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  c.id === selectedCol?.id ? 'bg-gray-900 text-white shadow-sm' : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>

          <button
            onClick={saveAllRules}
            disabled={saving}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Save size={14} /> {saving ? 'Kaydediliyor...' : 'Varsayımları Kaydet'}
          </button>
        </div>
      </div>

      {/* KPI KOKPİT KARTLARI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
          <p className="text-xs uppercase tracking-wider text-gray-500 font-semibold">Günlük Toplam Ciro</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{fmtTL(totalDailyCiro)}</p>
          <p className="text-xs text-gray-500 mt-1">Günlük {totalDailyOrders.toLocaleString('tr-TR', { maximumFractionDigits: 1 })} sipariş · Ort. {fmtTL(totalDailyOrders > 0 ? totalDailyCiro / totalDailyOrders : 0)}</p>
        </div>

        <div className={`rounded-2xl border p-5 shadow-sm ${totalDailyNetKar >= 0 ? 'bg-emerald-50 border-emerald-200' : 'bg-rose-50 border-rose-200'}`}>
          <p className={`text-xs uppercase tracking-wider font-semibold ${totalDailyNetKar >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>Günlük Net İşletme Kârı</p>
          <p className={`text-2xl font-bold mt-1 ${totalDailyNetKar >= 0 ? 'text-emerald-800' : 'text-rose-800'}`}>{fmtTL(totalDailyNetKar)}</p>
          <p className={`text-xs font-semibold mt-1 ${totalDailyNetKar >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>Net Marj: %{totalDailyMargin.toFixed(1)} (Vergi + Komisyon + Reklam sonrası)</p>
        </div>

        <div className="bg-indigo-50 rounded-2xl border border-indigo-200 p-5 shadow-sm">
          <p className="text-xs uppercase tracking-wider text-indigo-700 font-semibold">{fmtInt(simPeriyot)} Günlük Projeksiyon</p>
          <p className="text-2xl font-bold text-indigo-900 mt-1">{fmtTL(periodNetKar)}</p>
          <p className="text-xs text-indigo-700 mt-1">Ciro: {fmtTL(periodCiro)} · {fmtInt(periodOrders)} sipariş</p>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
          <p className="text-xs uppercase tracking-wider text-gray-500 font-semibold">Sabit Gider Karşılama</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">%{fixedCoveragePct.toFixed(0)}</p>
          <p className="text-xs text-gray-500 mt-1">
            Aylık {fmtTL(totalFixedLaborTL)} sabit gider için hedef: günde {fmtInt(breakEvenDailyUnits)} adet
          </p>
        </div>
      </div>

      {/* GİRDİ PANELİ (3 SÜTUN) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 1. Seçili Koleksiyon Maliyet Tabanı */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-gray-200 shadow-sm p-5 space-y-4">
          <div className="border-b border-gray-100 pb-3 flex items-center justify-between">
            <h4 className="font-bold text-sm text-gray-900 flex items-center gap-2">
              <Calculator size={16} className="text-indigo-600" /> Birim Maliyet Tabanı ({selectedCol?.name || 'Genel'})
            </h4>
            <span className="text-[11px] font-mono bg-gray-100 px-2 py-0.5 rounded font-semibold">Otomatik</span>
          </div>

          <div className="bg-gray-50 rounded-xl p-3.5 border border-gray-100 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-gray-600">Üretim Maliyeti (Esans+Şişe+İşçilik):</span>
              <span className="font-bold text-gray-900">{fmtTL2(urunMaliyetiTL)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Perakende Satış Fiyatı:</span>
              <span className="font-bold text-indigo-700">{fmtTL2(satisFiyati)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Kargo Maliyeti (İşletme):</span>
              <span className="font-semibold text-gray-800">{fmtTL2(kargoTL)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">KDV (%{kdvPct}) + ÖTV (%{otvPct}):</span>
              <span className="font-semibold text-rose-600">{fmtTL2(webKdvUnitTL + otvUnitTL)}</span>
            </div>
            <div className="flex justify-between border-t border-gray-200 pt-1.5">
              <span className="text-gray-600">Pazaryeri Komisyonu (%{mpKomisyonPct}):</span>
              <span className="font-semibold text-amber-700">{fmtTL2(mpKomisyonUnitTL)}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-semibold text-gray-600 mb-1">Simülasyon Periyodu (Gün)</label>
              <FormattedNumInput value={simPeriyot} onChange={(v) => setVal('SIM_PERIOD_DAYS', Math.max(1, v))} className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl font-bold text-right" />
            </div>
            <div>
              <label className="block font-semibold text-gray-600 mb-1">Hedef Min. Kâr Marjı (%)</label>
              <FormattedNumInput value={hedefKarYuzdesi} onChange={(v) => setVal('TARGET_PROFIT_MARGIN_PERCENT', v)} className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl font-bold text-right" />
            </div>
          </div>
        </div>

        {/* 2. Kanal Hacimleri & Reklam */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-gray-200 shadow-sm p-5 space-y-4">
          <div className="border-b border-gray-100 pb-3">
            <h4 className="font-bold text-sm text-gray-900 flex items-center gap-2">
              <TrendingUp size={16} className="text-emerald-600" /> Günlük Satış Hacmi & Reklam
            </h4>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-semibold text-gray-600 mb-1">Web Günlük Sipariş</label>
              <FormattedNumInput value={gunlukWebSatis} onChange={(v) => setVal('GUNLUK_SATIS_SAYISI', v)} className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl font-bold text-right" />
            </div>
            <div>
              <label className="block font-semibold text-gray-600 mb-1">Pazaryeri Günlük Sipariş</label>
              <FormattedNumInput value={marketplaceDailyOrders} onChange={(v) => setMarketplaceDailyOrders(v)} className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl font-bold text-right" />
            </div>
            <div>
              <label className="block font-semibold text-gray-600 mb-1">Elçi / Influencer Günlük</label>
              <FormattedNumInput value={elciSiparis} onChange={(v) => setVal('ELCI_DAILY_ORDERS', v)} className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl font-bold text-right" />
            </div>
            <div>
              <label className="block font-semibold text-gray-600 mb-1">Bayi / Toptan Günlük</label>
              <FormattedNumInput value={dealerDailyOrders} onChange={(v) => setDealerDailyOrders(v)} className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl font-bold text-right" />
            </div>
            <div className="col-span-2">
              <label className="block font-semibold text-gray-600 mb-1">Günlük Reklam / Pazarlama Bütçesi (TL)</label>
              <FormattedNumInput value={adSpendDailyTL} onChange={(v) => setAdSpendDailyTL(v)} className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl font-bold text-right" />
              <p className="text-[11px] text-gray-400 mt-1">
                Web sipariş başı reklam maliyeti (CAC): {fmtTL2(gunlukWebSatis > 0 ? adSpendDailyTL / gunlukWebSatis : 0)}
              </p>
            </div>
          </div>
        </div>

        {/* 3. Tavsiye & Elçi Ödül Bütçesi Kontrolü */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-gray-200 shadow-sm p-5 space-y-4">
          <div className="border-b border-gray-100 pb-3 flex items-center justify-between">
            <h4 className="font-bold text-sm text-gray-900 flex items-center gap-2">
              <Target size={16} className="text-amber-600" /> Tavsiye & Elçi Parametreleri
            </h4>
            {butceUygun ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                <ShieldCheck size={11} /> Bütçe Güvenli
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-rose-100 text-rose-800 px-2 py-0.5 rounded-full">
                <AlertTriangle size={11} /> Kâr Sınırını Aşıyor
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-semibold text-gray-600 mb-1">Tavsiye Oranı (%)</label>
              <FormattedNumInput value={tavsiyeOrani} onChange={(v) => setVal('REFERRAL_PER_SALE_PERCENT', v)} className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl font-bold text-right" />
            </div>
            <div>
              <label className="block font-semibold text-gray-600 mb-1">Dönüşüm Oranı (%)</label>
              <FormattedNumInput value={donusumOrani} onChange={(v) => setVal('REFERRAL_CONVERSION_PERCENT', v)} className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl font-bold text-right" />
            </div>
            <div>
              <label className="block font-semibold text-gray-600 mb-1">Davet Eden Ödülü (TL)</label>
              <FormattedNumInput value={davetEdenOdulu} onChange={(v) => setVal('REFERRAL_REWARD_EXISTING', v)} className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl font-bold text-right" />
            </div>
            <div>
              <label className="block font-semibold text-gray-600 mb-1">Yeni Üye Ödülü (TL)</label>
              <FormattedNumInput value={yeniUyeOdulu} onChange={(v) => setVal('REFERRAL_REWARD_NEW', v)} className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl font-bold text-right" />
            </div>
            <div className="col-span-2">
              <label className="block font-semibold text-gray-600 mb-1">Elçi / Influencer Komisyonu (%)</label>
              <FormattedNumInput value={elciKomisyon} onChange={(v) => setVal('AFFILIATE_COMMISSION_RATE', v)} className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl font-bold text-right" />
            </div>
          </div>

          <div className="bg-gray-50 rounded-xl p-3 border border-gray-100 text-[11px] text-gray-600 flex justify-between">
            <span>Azami Ödül Bütçesi (Hedef %{hedefKarYuzdesi} kâr sonrası):</span>
            <span className={`font-bold ${butceUygun ? 'text-emerald-700' : 'text-rose-700'}`}>
              {fmtTL(mevcutOdulToplami)} / {fmtTL(maksOdulButcesi)}
            </span>
          </div>
        </div>
      </div>

      {/* KANAL BAZLI KÂRLILIK TABLOSU */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-x-auto">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h4 className="font-bold text-sm text-gray-900">Kanal Bazlı Günlük & {fmtInt(simPeriyot)} Günlük Kârlılık Dökümü</h4>
            <p className="text-xs text-gray-500">Her kanalın ciroya, toplam maliyete ve net kâra katkısı</p>
          </div>
        </div>
        <table className="w-full text-xs text-left">
          <thead className="bg-gray-50 text-gray-500 uppercase">
            <tr>
              <th className="px-5 py-3">Satış Kanalı</th>
              <th className="px-4 py-3 text-right">Günlük Adet</th>
              <th className="px-4 py-3 text-right">Günlük Ciro</th>
              <th className="px-4 py-3 text-right">Giderler (Maliyet+Vergi+Kom)</th>
              <th className="px-4 py-3 text-right">Günlük Net Kâr</th>
              <th className="px-5 py-3 text-right">{fmtInt(simPeriyot)} Günlük Net Kâr</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {channelsSummary.map((ch) => {
              const margin = ch.ciro > 0 ? (ch.net / ch.ciro) * 100 : 0
              return (
                <tr key={ch.name} className="hover:bg-gray-50">
                  <td className="px-5 py-3.5 font-bold text-gray-900 flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${ch.color}`} />
                    {ch.name}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono">{ch.orders.toLocaleString('tr-TR', { maximumFractionDigits: 1 })}</td>
                  <td className="px-4 py-3.5 text-right font-mono">{fmtTL(ch.ciro)}</td>
                  <td className="px-4 py-3.5 text-right font-mono text-rose-600">{fmtTL(ch.cost)}</td>
                  <td className={`px-4 py-3.5 text-right font-mono font-bold ${ch.net >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {fmtTL(ch.net)} <span className="font-normal">(%{margin.toFixed(1)})</span>
                  </td>
                  <td className={`px-5 py-3.5 text-right font-mono font-bold ${ch.net >= 0 ? 'text-emerald-800' : 'text-rose-800'}`}>
                    {fmtTL(ch.net * simPeriyot)}
                  </td>
                </tr>
              )
            })}
            <tr className="bg-gray-900 text-white font-bold">
              <td className="px-5 py-3.5">TOPLAM</td>
              <td className="px-4 py-3.5 text-right font-mono">{totalDailyOrders.toLocaleString('tr-TR', { maximumFractionDigits: 1 })}</td>
              <td className="px-4 py-3.5 text-right font-mono">{fmtTL(totalDailyCiro)}</td>
              <td className="px-4 py-3.5 text-right font-mono">{fmtTL(totalDailyCiro - totalDailyNetKar)}</td>
              <td className="px-4 py-3.5 text-right font-mono">{fmtTL(totalDailyNetKar)} (%{totalDailyMargin.toFixed(1)})</td>
              <td className="px-5 py-3.5 text-right font-mono">{fmtTL(periodNetKar)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  )
}
