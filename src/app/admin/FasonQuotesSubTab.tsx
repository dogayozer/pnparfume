'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  Plus, Save, Copy, Printer, Trash2, Search, X, FileText, User, Calendar, CheckCircle2
} from 'lucide-react'
import type { CostCollection, FasonQuote, FasonQuoteItem } from '@/lib/costCalculator'
import { adminConfirm } from './ConfirmDialog'
import FormattedNumInput from './FormattedNumInput'
import { B2B_BOTTLES, getB2BBottleImageUrl, type B2BBottleItem } from '@/data/b2bBottles'

type AdminFetch = (url: string, options?: RequestInit) => Promise<Response>
type ShowMsg = (type: 'success' | 'error', text: string) => void

const fmtTL = (n: number) => '₺' + n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const fmtUSD = (n: number) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const esc = (v: unknown) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string)

function computeQuoteMetrics(q: {
  quantity: number
  minOrderQuantity?: number
  dailyCapacity?: number
  prepDays?: number
  usdKuru: number
  esansOrani: number
  esansKgFiyati: number
  ml: number
  alkolLtFiyati: number
  koliFiyati: number
  laborPerUnitTL: number
  items: FasonQuoteItem[]
  unitOfferPriceTL: number
  includeVat: boolean
  vatRate: number
}) {
  const kur = q.usdKuru > 0 ? q.usdKuru : 1
  const esansMl = (q.ml * q.esansOrani) / 100
  const esansUSD = (q.esansOrani * q.esansKgFiyati * q.ml) / 100000
  const esansTL = esansUSD * kur

  const alkolMl = Math.max(0, q.ml - esansMl)
  const alkolUSD = (q.alkolLtFiyati * alkolMl) / 1000
  const alkolTL = alkolUSD * kur

  const koliUSD = q.koliFiyati / 80
  const koliTL = koliUSD * kur

  const itemRows = q.items.map((it) => ({
    ...it,
    usd: it.currency === 'USD' ? it.amount : it.amount / kur,
    tl: it.currency === 'TL' ? it.amount : it.amount * kur,
  }))
  const itemsTL = itemRows.reduce((s, r) => s + r.tl, 0)
  const unitCostTL = esansTL + alkolTL + koliTL + q.laborPerUnitTL + itemsTL
  const unitCostUSD = unitCostTL / kur

  const qty = Math.max(1, Number(q.quantity) || 1)
  const moq = Math.max(1, Number(q.minOrderQuantity) || qty)
  const dailyCap = Math.max(1, Number(q.dailyCapacity) || 500)
  const prepDays = Math.max(0, Number(q.prepDays) ?? 5)
  const prodDays = Math.ceil(qty / dailyCap)
  const totalOpDays = prepDays + prodDays

  const unitOffer = Number(q.unitOfferPriceTL) || 0
  const unitProfitTL = unitOffer - unitCostTL
  const marginPct = unitOffer > 0 ? (unitProfitTL / unitOffer) * 100 : 0
  const totalOfferPriceTL = unitOffer * qty
  const totalCostTL = unitCostTL * qty
  const totalProfitTL = unitProfitTL * qty
  const moqCostTL = unitCostTL * moq
  const moqOfferTL = unitOffer * moq
  const moqProfitTL = unitProfitTL * moq
  const vatAmountTL = q.includeVat ? totalOfferPriceTL * ((q.vatRate || 20) / 100) : 0
  const grandTotalWithVatTL = totalOfferPriceTL + vatAmountTL

  return {
    esansMl,
    esansTL,
    esansUSD,
    alkolMl,
    alkolTL,
    alkolUSD,
    koliTL,
    koliUSD,
    itemRows,
    unitCostTL,
    unitCostUSD,
    unitProfitTL,
    marginPct,
    totalOfferPriceTL,
    totalCostTL,
    totalProfitTL,
    moq,
    moqCostTL,
    moqOfferTL,
    moqProfitTL,
    prepDays,
    prodDays,
    totalOpDays,
    vatAmountTL,
    grandTotalWithVatTL,
  }
}

function printFasonQuote(q: FasonQuote, m: ReturnType<typeof computeQuoteMetrics>) {
  const html = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Fason Teklif - ${esc(q.title)}</title>
  <style>
    @page { size: A4; margin: 16mm }
    body { font-family: Arial, Helvetica, sans-serif; color: #111827; font-size: 11px; line-height: 1.45 }
    .hdr { display: flex; justify-content: space-between; border-bottom: 2px solid #111827; padding-bottom: 10px; margin-bottom: 14px }
    .brand { font-size: 18px; font-weight: 800; letter-spacing: .5px }
    .sub { font-size: 10px; color: #4b5563 }
    .box { background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 6px; padding: 10px; margin-bottom: 12px }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px }
    h3 { margin: 0 0 6px 0; font-size: 12px; text-transform: uppercase; color: #374151 }
    table { width: 100%; border-collapse: collapse; margin-top: 8px }
    th, td { border: 1px solid #e5e7eb; padding: 6px 8px; text-align: left }
    th { background: #111827; color: #fff; font-size: 10px; text-transform: uppercase }
    .num { text-align: right; font-family: 'Courier New', monospace }
    .tot { background: #f3f4f6; font-weight: 700 }
    .footer { margin-top: 20px; font-size: 10px; color: #6b7280; display: flex; justify-content: space-between; border-top: 1px solid #e5e7eb; padding-top: 8px }
  </style></head><body>
  <div class="hdr">
    <div><div class="brand">PN PARFÜM / PİEN KOZMETİK</div><div class="sub">Fason Üretim Teklif Formu</div></div>
    <div style="text-align:right"><div><strong>Tarih:</strong> ${new Date(q.updatedAt || q.createdAt).toLocaleDateString('tr-TR')}</div><div class="sub">Hazırlayan: ${esc(q.updatedBy || q.createdBy)}</div></div>
  </div>
  <div class="grid">
    <div class="box">
      <h3>Teklif Verilen Müşteri / Firma</h3>
      <div><strong>${esc(q.customerName || '-')}</strong></div>
      ${q.contactPerson ? `<div>Yetkili: ${esc(q.contactPerson)}</div>` : ''}
      ${q.customerPhone ? `<div>Tel: ${esc(q.customerPhone)}</div>` : ''}
      ${q.customerEmail ? `<div>E-posta: ${esc(q.customerEmail)}</div>` : ''}
    </div>
    <div class="box">
      <h3>Teklif Özeti</h3>
      <div><strong>Proje:</strong> ${esc(q.title)}</div>
      <div><strong>Hacim / Esans:</strong> ${q.ml} ml · %${q.esansOrani} Esans</div>
      <div><strong>Üretim Adedi:</strong> ${q.quantity.toLocaleString('tr-TR')} Adet (Min. Sipariş: ${m.moq.toLocaleString('tr-TR')} Adet)</div>
      <div><strong>Toplam Operasyon Süresi:</strong> ${m.totalOpDays} İş Günü (${m.prepDays} gün hazırlık + ${m.prodDays} gün üretim)</div>
      <div><strong>Birim Teklif Fiyatı:</strong> ${fmtTL(q.unitOfferPriceTL)}</div>
    </div>
  </div>
  <h3>Ürün Reçete & Bileşen Detayı</h3>
  <table>
    <thead><tr><th>Kalem</th><th>Açıklama</th><th class="num">Birim / Ölçü</th></tr></thead>
    <tbody>
      <tr><td>Esans</td><td>%${q.esansOrani} Esans oranı</td><td class="num">${Number(m.esansMl.toFixed(1))} ml</td></tr>
      <tr><td>Alkol</td><td>Net alkol hacmi (Şişe − Esans)</td><td class="num">${Number(m.alkolMl.toFixed(1))} ml</td></tr>
      ${q.items.map((it) => `<tr><td>${esc(it.name)}</td><td>${esc(it.note || '-')}</td><td class="num">${it.currency === 'USD' ? fmtUSD(it.amount) : fmtTL(it.amount)}</td></tr>`).join('')}
    </tbody>
  </table>
  <table>
    <tbody>
      <tr class="tot"><td>Toplam Adet</td><td class="num">${q.quantity.toLocaleString('tr-TR')} Adet</td></tr>
      <tr class="tot"><td>Birim Fiyat (KDV Hariç)</td><td class="num">${fmtTL(q.unitOfferPriceTL)}</td></tr>
      <tr class="tot"><td>Toplam Tutar (KDV Hariç)</td><td class="num">${fmtTL(m.totalOfferPriceTL)}</td></tr>
      ${q.includeVat ? `<tr><td>KDV (%${q.vatRate || 20})</td><td class="num">${fmtTL(m.vatAmountTL)}</td></tr><tr class="tot"><td>Genel Toplam (KDV Dahil)</td><td class="num">${fmtTL(m.grandTotalWithVatTL)}</td></tr>` : ''}
    </tbody>
  </table>
  ${q.customerNote ? `<div class="box" style="margin-top:12px"><h3>Notlar & Şartlar</h3><div>${esc(q.customerNote)}</div></div>` : ''}
  <div class="footer"><span>pnparfume.com · Silivri / İstanbul</span><span>Bu teklif bilgilendirme amaçlıdır.</span></div>
  </body></html>`

  const iframe = document.createElement('iframe')
  iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'
  document.body.appendChild(iframe)
  const doc = iframe.contentWindow!.document
  doc.open()
  doc.write(html)
  doc.close()
  setTimeout(() => {
    iframe.contentWindow!.focus()
    iframe.contentWindow!.print()
    setTimeout(() => iframe.remove(), 60_000)
  }, 300)
}

export default function FasonQuotesSubTab({
  adminFetch,
  showMsg,
  collections,
  effectiveKur,
  defaultLaborPerUnitTL,
}: {
  adminFetch: AdminFetch
  showMsg: ShowMsg
  collections: CostCollection[]
  effectiveKur: number
  defaultLaborPerUnitTL: number
}) {
  const [quotes, setQuotes] = useState<FasonQuote[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')

  // Aktif düzenlenen teklif (id === null ise yeni taslak)
  const makeBlankFromTemplate = (col?: CostCollection): Omit<FasonQuote, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'> & { id: string | null } => {
    const c = col || collections[0]
    return {
      id: null,
      title: c ? `${c.name} Fason Üretim Teklifi` : 'Yeni Fason Teklif',
      customerName: '',
      contactPerson: '',
      customerPhone: '',
      customerEmail: '',
      customerNote: '',
      templateName: c?.name || '',
      quantity: 1000,
      minOrderQuantity: 500,
      dailyCapacity: 500,
      prepDays: 5,
      usdKuru: effectiveKur,
      esansOrani: c?.esansOrani ?? 20,
      esansKgFiyati: c?.esansKgFiyati ?? 150,
      ml: c?.ml ?? 50,
      alkolLtFiyati: c?.alkolLtFiyati ?? 1.35,
      koliFiyati: c?.koliFiyati ?? 1,
      laborPerUnitTL: defaultLaborPerUnitTL,
      items: (c?.items ?? []).map((it) => ({ ...it, note: '' })),
      unitCostTL: 0,
      unitOfferPriceTL: c ? Math.round(c.satisFiyati * 0.45) : 250,
      totalOfferPriceTL: 0,
      unitProfitTL: 0,
      totalProfitTL: 0,
      includeVat: true,
      vatRate: 20,
    }
  }

  const [draft, setDraft] = useState(() => makeBlankFromTemplate())
  const [newItemName, setNewItemName] = useState('')
  const [newItemCurr, setNewItemCurr] = useState<'USD' | 'TL'>('USD')
  const [newItemAmt, setNewItemAmt] = useState('')
  const [newItemNote, setNewItemNote] = useState('')

  useEffect(() => {
    let alive = true
    adminFetch('/api/admin/fason-quotes')
      .then(async (r) => {
        const j = await r.json()
        if (!alive) return
        if (r.ok && Array.isArray(j.quotes)) setQuotes(j.quotes)
        else showMsg('error', j.error || 'Fason teklifleri getirilemedi')
      })
      .catch(() => { if (alive) showMsg('error', 'Bağlantı hatası oluştu') })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminFetch])

  const metrics = useMemo(
    () => computeQuoteMetrics({ ...draft, includeVat: Boolean(draft.includeVat), vatRate: draft.vatRate || 20 }),
    [draft],
  )

  const applyTemplate = (colId: string) => {
    const col = collections.find((c) => c.id === colId)
    if (!col) return
    setDraft((prev) => ({
      ...prev,
      templateName: col.name,
      usdKuru: effectiveKur,
      esansOrani: col.esansOrani,
      esansKgFiyati: col.esansKgFiyati,
      ml: col.ml,
      alkolLtFiyati: col.alkolLtFiyati,
      koliFiyati: col.koliFiyati,
      laborPerUnitTL: defaultLaborPerUnitTL,
      items: col.items.map((it) => ({ ...it, note: '' })),
    }))
    showMsg('success', `"${col.name}" şablonu teklife yüklendi.`)
  }

  const saveQuote = async (asNew = false) => {
    if (!draft.customerName.trim() || !draft.title.trim()) {
      showMsg('error', 'Teklif başlığı ve müşteri/firma adı zorunludur.')
      return
    }
    setSaving(true)
    try {
      const payload = {
        ...draft,
        title: asNew && draft.id ? `${draft.title} (Kopya)` : draft.title,
        unitCostTL: Math.round(metrics.unitCostTL * 100) / 100,
        totalOfferPriceTL: Math.round(metrics.totalOfferPriceTL * 100) / 100,
        unitProfitTL: Math.round(metrics.unitProfitTL * 100) / 100,
        totalProfitTL: Math.round(metrics.totalProfitTL * 100) / 100,
      }
      const isUpdate = Boolean(draft.id) && !asNew
      const res = await adminFetch('/api/admin/fason-quotes', {
        method: isUpdate ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const json = await res.json()
      if (!res.ok) { showMsg('error', json.error || 'Teklif kaydedilemedi'); return }
      if (Array.isArray(json.quotes)) setQuotes(json.quotes)
      if (json.quote) setDraft({ ...json.quote })
      showMsg('success', isUpdate ? 'Fason teklif güncellendi.' : asNew ? 'Teklif farklı adla yeni kayıt olarak eklendi.' : 'Fason teklif kaydedildi.')
    } catch {
      showMsg('error', 'Bağlantı hatası oluştu')
    } finally {
      setSaving(false)
    }
  }

  const deleteQuote = async (id: string) => {
    if (!(await adminConfirm('Bu fason teklif kaydını silmek istediğinize emin misiniz?', { title: 'Teklifi Sil', confirmLabel: 'Evet, Sil' }))) return
    try {
      const res = await adminFetch(`/api/admin/fason-quotes?id=${encodeURIComponent(id)}`, { method: 'DELETE' })
      const json = await res.json()
      if (res.ok) {
        setQuotes(json.quotes ?? [])
        if (draft.id === id) setDraft(makeBlankFromTemplate())
        showMsg('success', 'Teklif silindi.')
      }
    } catch {
      showMsg('error', 'Silme sırasında hata oluştu')
    }
  }

  const filteredQuotes = useMemo(() => {
    if (!search.trim()) return quotes
    const q = search.toLowerCase()
    return quotes.filter(
      (x) =>
        x.title.toLowerCase().includes(q) ||
        x.customerName.toLowerCase().includes(q) ||
        (x.contactPerson || '').toLowerCase().includes(q) ||
        x.createdBy.toLowerCase().includes(q),
    )
  }, [quotes, search])

  return (
    <div className="space-y-6">
      {/* ÜST: GEÇMİŞ FASON TEKLİFLER LİSTESİ */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-sm text-gray-900">Kayıtlı Fason Üretim Teklifleri ({quotes.length})</h3>
            <p className="text-xs text-gray-500">Eski fiyatları görün; düzenlemek, farklı kaydetmek veya yazdırmak için satıra tıklayın.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Firma, teklif, kullanıcı ara..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 pr-7 py-1.5 bg-gray-50 border border-gray-200 rounded-xl text-xs"
              />
              {search && <button onClick={() => setSearch('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400"><X size={12} /></button>}
            </div>
            <button
              onClick={() => setDraft(makeBlankFromTemplate())}
              className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1"
            >
              <Plus size={14} /> Yeni Fason Teklif
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-gray-50 text-gray-500 uppercase">
              <tr>
                <th className="px-4 py-3">Tarih</th>
                <th className="px-4 py-3">Teklif Adı / Şablon</th>
                <th className="px-4 py-3">Müşteri / Yetkili</th>
                <th className="px-4 py-3 text-right">Adet / Min.</th>
                <th className="px-4 py-3 text-right">Operasyon</th>
                <th className="px-4 py-3 text-right">Birim Maliyet</th>
                <th className="px-4 py-3 text-right">Teklif Birim</th>
                <th className="px-4 py-3 text-right">Toplam Teklif</th>
                <th className="px-4 py-3 text-right">Toplam Kâr</th>
                <th className="px-4 py-3">Hazırlayan</th>
                <th className="px-4 py-3 text-right">İşlem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={10} className="px-4 py-8 text-center text-gray-400">Yükleniyor...</td></tr>
              ) : filteredQuotes.length === 0 ? (
                <tr><td colSpan={10} className="px-4 py-8 text-center text-gray-400">Kayıtlı fason teklif bulunamadı. Aşağıdan ilk teklifinizi oluşturabilirsiniz.</td></tr>
              ) : filteredQuotes.map((q) => (
                <tr
                  key={q.id}
                  onClick={() => setDraft({ ...q })}
                  className={`cursor-pointer hover:bg-indigo-50/40 ${draft.id === q.id ? 'bg-indigo-50/70' : ''}`}
                >
                  <td className="px-4 py-3 whitespace-nowrap text-gray-500">
                    <div>{new Date(q.updatedAt || q.createdAt).toLocaleDateString('tr-TR')}</div>
                    <div className="text-[10px]">{new Date(q.updatedAt || q.createdAt).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-bold text-gray-900">{q.title}</div>
                    <div className="text-[10px] text-gray-500">{q.ml}ml · %{q.esansOrani} Esans{q.templateName ? ` · Şablon: ${q.templateName}` : ''}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-gray-800">{q.customerName}</div>
                    <div className="text-[10px] text-gray-500">{q.contactPerson || ''}{q.customerPhone ? ` · ${q.customerPhone}` : ''}</div>
                  </td>
                  <td className="px-4 py-3 text-right font-mono">
                    <div>{q.quantity.toLocaleString('tr-TR')}</div>
                    {q.minOrderQuantity ? <div className="text-[10px] text-gray-400">Min: {q.minOrderQuantity.toLocaleString('tr-TR')}</div> : null}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-gray-600">
                    {(() => {
                      const d = Math.max(0, Number(q.prepDays) ?? 5) + Math.ceil((Number(q.quantity) || 1) / Math.max(1, Number(q.dailyCapacity) || 500))
                      return `${d} İş Günü`
                    })()}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-gray-600">{fmtTL(q.unitCostTL)}</td>
                  <td className="px-4 py-3 text-right font-mono font-bold text-indigo-700">{fmtTL(q.unitOfferPriceTL)}</td>
                  <td className="px-4 py-3 text-right font-mono font-bold text-gray-900">{fmtTL(q.totalOfferPriceTL)}</td>
                  <td className={`px-4 py-3 text-right font-mono font-bold ${q.totalProfitTL >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>{fmtTL(q.totalProfitTL)}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-gray-100 text-gray-700 text-[10px] font-semibold">
                      <User size={10} /> {q.updatedBy || q.createdBy}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap space-x-1" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => printFasonQuote(q, computeQuoteMetrics({ ...q, includeVat: Boolean(q.includeVat), vatRate: q.vatRate || 20 }))}
                      className="p-1.5 bg-gray-800 hover:bg-gray-900 text-white rounded-lg"
                      title="Yazdır"
                    >
                      <Printer size={13} />
                    </button>
                    <button
                      onClick={() => deleteQuote(q.id)}
                      className="p-1.5 text-gray-400 hover:text-rose-600 rounded-lg border border-gray-200"
                      title="Sil"
                    >
                      <Trash2 size={13} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ALT: FASON TEKLİF HAZIRLAMA / DÜZENLEME EDİTÖRÜ */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <FileText size={18} className="text-indigo-600" />
              <h3 className="font-bold text-base text-gray-900">
                {draft.id ? `Teklifi Düzenle: ${draft.title}` : 'Yeni Fason Üretim Teklifi Hazırla'}
              </h3>
              {draft.id && (
                <span className="text-[11px] bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full font-semibold inline-flex items-center gap-1">
                  <Calendar size={11} /> Kayıtlı Teklif
                </span>
              )}
            </div>
            <p className="text-xs text-gray-500 mt-0.5">
              Hazır koleksiyon şablonu seçin, kalemleri/açıklamaları düzenleyin, birim teklif fiyatını belirleyip kaydedin veya yazdırın.
            </p>
          </div>

          {/* Hazır Şablon Seçici */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-gray-600">Hazır Maliyet Şablonu:</span>
            <select
              value=""
              onChange={(e) => e.target.value && applyTemplate(e.target.value)}
              className="px-3 py-1.5 bg-indigo-50 border border-indigo-200 rounded-xl text-xs font-bold text-indigo-800"
            >
              <option value="">Koleksiyondan Yükle...</option>
              {collections.map((c) => (
                <option key={c.id} value={c.id}>{c.name} ({c.ml}ml · %{c.esansOrani})</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Sol: Müşteri Bilgileri & Reçete Girdileri */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-gray-50 rounded-2xl p-4 border border-gray-200 space-y-3">
              <h4 className="font-bold text-xs uppercase tracking-wider text-gray-700">Teklif Verilen Kişi / Firma Bilgileri</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-gray-600 mb-1">Teklif Adı / Proje Başlığı *</label>
                  <input type="text" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl font-bold" />
                </div>
                <div>
                  <label className="block font-semibold text-gray-600 mb-1">Müşteri / Firma Adı *</label>
                  <input type="text" placeholder="Örn: Suat Altun / X Kozmetik" value={draft.customerName} onChange={(e) => setDraft({ ...draft, customerName: e.target.value })} className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl" />
                </div>
                <div>
                  <label className="block font-semibold text-gray-600 mb-1">Yetkili Kişi</label>
                  <input type="text" value={draft.contactPerson || ''} onChange={(e) => setDraft({ ...draft, contactPerson: e.target.value })} className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl" />
                </div>
                <div>
                  <label className="block font-semibold text-gray-600 mb-1">Telefon</label>
                  <input type="text" value={draft.customerPhone || ''} onChange={(e) => setDraft({ ...draft, customerPhone: e.target.value })} className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl" />
                </div>
                <div>
                  <label className="block font-semibold text-gray-600 mb-1">E-posta</label>
                  <input type="email" value={draft.customerEmail || ''} onChange={(e) => setDraft({ ...draft, customerEmail: e.target.value })} className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-gray-600 mb-1">Teklif Notu / Teslimat Şartları</label>
                  <textarea rows={2} value={draft.customerNote || ''} onChange={(e) => setDraft({ ...draft, customerNote: e.target.value })} placeholder="Teslim süresi, ödeme şartı, şişe/kutu açıklaması..." className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl" />
                </div>
                <div className="sm:col-span-2 pt-1 border-t border-gray-200/70">
                  <label className="block font-semibold text-indigo-700 mb-1">B2B Şişe / Set Kataloğundan Ekle ({B2B_BOTTLES.length} Model)</label>
                  <select
                    value=""
                    onChange={(e) => {
                      const picked: B2BBottleItem | undefined = B2B_BOTTLES.find((b) => b.code === e.target.value)
                      if (!picked) return
                      const specParts = [
                        picked.code,
                        `${picked.name} (${picked.volumeMl} ml${picked.isSet ? ' Set' : ''})`,
                        picked.finish,
                        picked.neck,
                        picked.weightG ? `${picked.weightG}g` : null,
                      ].filter(Boolean).join(' · ')
                      const prevNote = (draft.customerNote || '').trim()
                      const nextNote = prevNote.includes(picked.code)
                        ? prevNote
                        : prevNote
                          ? `${prevNote}\nSeçilen Şişe: ${specParts}`
                          : `Seçilen Şişe: ${specParts}`
                      setDraft({
                        ...draft,
                        ml: picked.volumeMl,
                        customerNote: nextNote,
                      })
                      showMsg('success', `${picked.name} (${picked.volumeMl} ml) teklife eklendi.`)
                    }}
                    className="w-full px-3 py-2 bg-indigo-50 border border-indigo-200 rounded-xl text-xs font-semibold text-indigo-900"
                  >
                    <option value="">Katalogdan şişe / set seçip hacim &amp; nota aktar...</option>
                    {B2B_BOTTLES.map((b) => (
                      <option key={b.code} value={b.code}>
                        {b.name} — {b.volumeMl} ml{b.isSet ? ' Set' : ''} ({b.finish} · {b.neck}) [{b.code}]
                      </option>
                    ))}
                  </select>
                  {(() => {
                    const matched = B2B_BOTTLES.filter((b) => (draft.customerNote || '').includes(b.code))
                    if (matched.length === 0) return null
                    return (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {matched.map((m) => (
                          <div key={m.code} className="inline-flex items-center gap-2 px-2 py-1 rounded-lg bg-white border border-indigo-100 text-[11px] text-gray-700">
                            <img src={getB2BBottleImageUrl(m.filename)} alt={m.name} className="w-7 h-7 object-contain rounded bg-white" />
                            <span className="font-semibold">{m.name}</span>
                            <span className="text-gray-400">{m.volumeMl}ml</span>
                          </div>
                        ))}
                      </div>
                    )
                  })()}
                </div>
              </div>
            </div>

            <div className="bg-gray-50 rounded-2xl p-4 border border-gray-200 space-y-3">
              <h4 className="font-bold text-xs uppercase tracking-wider text-gray-700">Üretim Parametreleri</h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                <div>
                  <label className="block font-semibold text-gray-600 mb-1">Sipariş Adedi</label>
                  <FormattedNumInput value={draft.quantity} onChange={(v) => setDraft({ ...draft, quantity: v || 1 })} className="w-full px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg font-bold text-right" />
                </div>
                <div>
                  <label className="block font-semibold text-amber-700 mb-1">Min. Sipariş Adedi (MOQ)</label>
                  <FormattedNumInput value={draft.minOrderQuantity ?? 500} onChange={(v) => setDraft({ ...draft, minOrderQuantity: v || 1 })} className="w-full px-2.5 py-1.5 bg-white border border-amber-200 rounded-lg font-bold text-right" />
                </div>
                <div>
                  <label className="block font-semibold text-gray-600 mb-1">Günlük Kapasite (Adet)</label>
                  <FormattedNumInput value={draft.dailyCapacity ?? 500} onChange={(v) => setDraft({ ...draft, dailyCapacity: v || 1 })} className="w-full px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg font-bold text-right" />
                </div>
                <div>
                  <label className="block font-semibold text-gray-600 mb-1">Hazırlık Süresi (Gün)</label>
                  <input type="number" value={draft.prepDays ?? 5} onChange={(e) => setDraft({ ...draft, prepDays: Number(e.target.value) || 0 })} className="w-full px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg font-bold text-right" />
                </div>
                <div>
                  <label className="block font-semibold text-gray-600 mb-1">Şişe (ML)</label>
                  <input type="number" value={draft.ml} onChange={(e) => setDraft({ ...draft, ml: Number(e.target.value) || 0 })} className="w-full px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg font-bold text-right" />
                </div>
                <div>
                  <label className="block font-semibold text-gray-600 mb-1">Esans (%)</label>
                  <input type="number" step="any" value={draft.esansOrani} onChange={(e) => setDraft({ ...draft, esansOrani: parseFloat(e.target.value) || 0 })} className="w-full px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg font-bold text-right" />
                </div>
                <div>
                  <label className="block font-semibold text-gray-600 mb-1">Esans KG ($)</label>
                  <input type="number" step="any" value={draft.esansKgFiyati} onChange={(e) => setDraft({ ...draft, esansKgFiyati: parseFloat(e.target.value) || 0 })} className="w-full px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg font-bold text-right" />
                </div>
                <div>
                  <label className="block font-semibold text-gray-600 mb-1">Alkol LT ($)</label>
                  <input type="number" step="any" value={draft.alkolLtFiyati} onChange={(e) => setDraft({ ...draft, alkolLtFiyati: parseFloat(e.target.value) || 0 })} className="w-full px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg font-bold text-right" />
                </div>
                <div>
                  <label className="block font-semibold text-gray-600 mb-1">İşçilik (TL/ad)</label>
                  <input type="number" step="any" value={draft.laborPerUnitTL} onChange={(e) => setDraft({ ...draft, laborPerUnitTL: parseFloat(e.target.value) || 0 })} className="w-full px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg font-bold text-right" />
                </div>
              </div>
            </div>
          </div>

          {/* Sağ: Maliyet Kalemleri (Açıklamalı) + Teklif Ver */}
          <div className="lg:col-span-7 space-y-5">
            <div className="border border-gray-200 rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-xs uppercase tracking-wider text-gray-700">Maliyet Kalemleri & Açıklamalar</h4>
                <span className="text-xs font-bold text-gray-900">Birim Maliyet: {fmtTL(metrics.unitCostTL)} ({fmtUSD(metrics.unitCostUSD)})</span>
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="grid grid-cols-12 gap-2 bg-emerald-50/60 border border-emerald-100 rounded-lg px-2.5 py-1.5">
                  <div className="col-span-4 font-bold">ESANS ({Number(metrics.esansMl.toFixed(1))}ml)</div>
                  <div className="col-span-4 text-gray-500">%{draft.esansOrani} × ${draft.esansKgFiyati}</div>
                  <div className="col-span-2 text-right font-mono">{fmtUSD(metrics.esansUSD)}</div>
                  <div className="col-span-2 text-right font-mono font-bold">{fmtTL(metrics.esansTL)}</div>
                </div>
                <div className="grid grid-cols-12 gap-2 bg-emerald-50/60 border border-emerald-100 rounded-lg px-2.5 py-1.5">
                  <div className="col-span-4 font-bold">ALKOL ({Number(metrics.alkolMl.toFixed(1))}ml)</div>
                  <div className="col-span-4 text-gray-500">Şişe − Esans</div>
                  <div className="col-span-2 text-right font-mono">{fmtUSD(metrics.alkolUSD)}</div>
                  <div className="col-span-2 text-right font-mono font-bold">{fmtTL(metrics.alkolTL)}</div>
                </div>
                <div className="grid grid-cols-12 gap-2 bg-emerald-50/60 border border-emerald-100 rounded-lg px-2.5 py-1.5">
                  <div className="col-span-4 font-bold">KOLİ + İŞÇİLİK</div>
                  <div className="col-span-4 text-gray-500">Koli ÷ 80 + Genel gider payı</div>
                  <div className="col-span-2 text-right font-mono">{fmtUSD(metrics.koliUSD + draft.laborPerUnitTL / (draft.usdKuru || 1))}</div>
                  <div className="col-span-2 text-right font-mono font-bold">{fmtTL(metrics.koliTL + draft.laborPerUnitTL)}</div>
                </div>

                {metrics.itemRows.map((it) => (
                  <div key={it.id} className="grid grid-cols-12 gap-1.5 items-center bg-gray-50 border border-gray-200 rounded-lg px-2 py-1">
                    <div className="col-span-3 flex items-center gap-1">
                      <button
                        onClick={() => setDraft({ ...draft, items: draft.items.filter((x) => x.id !== it.id) })}
                        className="text-gray-400 hover:text-rose-600"
                      >
                        <Trash2 size={12} />
                      </button>
                      <input
                        type="text"
                        value={it.name}
                        onChange={(e) => setDraft({ ...draft, items: draft.items.map((x) => (x.id === it.id ? { ...x, name: e.target.value } : x)) })}
                        className="w-full font-bold bg-transparent focus:outline-none"
                      />
                    </div>
                    <div className="col-span-4">
                      <input
                        type="text"
                        placeholder="Açıklama..."
                        value={it.note || ''}
                        onChange={(e) => setDraft({ ...draft, items: draft.items.map((x) => (x.id === it.id ? { ...x, note: e.target.value } : x)) })}
                        className="w-full px-1.5 py-0.5 bg-white border border-gray-200 rounded text-[11px]"
                      />
                    </div>
                    <div className="col-span-3 flex items-center gap-1">
                      <select
                        value={it.currency}
                        onChange={(e) => setDraft({ ...draft, items: draft.items.map((x) => (x.id === it.id ? { ...x, currency: e.target.value as 'USD' | 'TL' } : x)) })}
                        className="bg-white border border-gray-200 rounded px-1 py-0.5 text-[10px] font-bold"
                      >
                        <option value="USD">USD</option>
                        <option value="TL">TL</option>
                      </select>
                      <input
                        type="number"
                        step="any"
                        value={it.amount}
                        onChange={(e) => setDraft({ ...draft, items: draft.items.map((x) => (x.id === it.id ? { ...x, amount: parseFloat(e.target.value) || 0 } : x)) })}
                        className="w-full px-1.5 py-0.5 bg-white border border-gray-200 rounded text-right font-semibold"
                      />
                    </div>
                    <div className="col-span-2 text-right font-mono font-bold">{fmtTL(it.tl)}</div>
                  </div>
                ))}
              </div>

              {/* Kalem Ekle */}
              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-gray-100">
                <input type="text" placeholder="Kalem adı" value={newItemName} onChange={(e) => setNewItemName(e.target.value)} className="w-28 px-2 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs" />
                <input type="text" placeholder="Açıklama (ör. Özel baskı)" value={newItemNote} onChange={(e) => setNewItemNote(e.target.value)} className="flex-1 min-w-[130px] px-2 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs" />
                <select value={newItemCurr} onChange={(e) => setNewItemCurr(e.target.value as 'USD' | 'TL')} className="px-1.5 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-bold">
                  <option value="USD">USD</option>
                  <option value="TL">TL</option>
                </select>
                <input type="number" step="any" placeholder="Tutar" value={newItemAmt} onChange={(e) => setNewItemAmt(e.target.value)} className="w-20 px-2 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs text-right" />
                <button
                  type="button"
                  onClick={() => {
                    if (!newItemName.trim()) return
                    setDraft({
                      ...draft,
                      items: [...draft.items, { id: `fqi_${Date.now()}`, name: newItemName.trim().toUpperCase(), currency: newItemCurr, amount: Number(newItemAmt) || 0, note: newItemNote.trim() || undefined }],
                    })
                    setNewItemName(''); setNewItemAmt(''); setNewItemNote('')
                  }}
                  className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-bold"
                >
                  + Kalem Ekle
                </button>
              </div>
            </div>

            {/* TEKLİF VER KISMI */}
            <div className="bg-indigo-50/50 border border-indigo-200 rounded-2xl p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h4 className="font-bold text-xs uppercase tracking-wider text-indigo-900">Teklif Ver (Fiyat & Kâr Özeti)</h4>
                <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-700 cursor-pointer">
                  <input type="checkbox" checked={Boolean(draft.includeVat)} onChange={(e) => setDraft({ ...draft, includeVat: e.target.checked })} />
                  Yazdırmada KDV (%{draft.vatRate || 20}) Göster
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Birim Teklif Fiyatı (TL)</label>
                  <FormattedNumInput
                    value={draft.unitOfferPriceTL}
                    onChange={(v) => setDraft({ ...draft, unitOfferPriceTL: v })}
                    className="w-full px-3 py-2 bg-white border border-indigo-300 rounded-xl font-bold text-sm text-right text-indigo-900"
                  />
                  {draft.quantity < metrics.moq && (
                    <div className="text-[10px] font-bold text-rose-600 mt-1">Sipariş adedi min. adedin ({metrics.moq}) altında!</div>
                  )}
                </div>
                <div className="bg-white rounded-xl p-3 border border-gray-200">
                  <div className="text-[10px] text-gray-500 uppercase font-semibold">Toplam Teklif ({draft.quantity.toLocaleString('tr-TR')} ad)</div>
                  <div className="text-base font-bold text-gray-900 mt-0.5">{fmtTL(metrics.totalOfferPriceTL)}</div>
                  <div className="text-[10px] text-gray-500">Maliyet: {fmtTL(metrics.totalCostTL)}</div>
                </div>
                <div className={`rounded-xl p-3 border ${metrics.totalProfitTL >= 0 ? 'bg-emerald-50 border-emerald-200' : 'bg-rose-50 border-rose-200'}`}>
                  <div className="text-[10px] uppercase font-semibold text-gray-600">Toplam Net Kâr (%{metrics.marginPct.toFixed(1)})</div>
                  <div className={`text-base font-bold mt-0.5 ${metrics.totalProfitTL >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>{fmtTL(metrics.totalProfitTL)}</div>
                  <div className="text-[10px] text-gray-600">Min ({metrics.moq.toLocaleString('tr-TR')} ad): {fmtTL(metrics.moqOfferTL)} (Kâr: {fmtTL(metrics.moqProfitTL)})</div>
                </div>
                <div className="bg-amber-50 rounded-xl p-3 border border-amber-200">
                  <div className="text-[10px] text-amber-800 uppercase font-semibold">Toplam Operasyon Süresi</div>
                  <div className="text-base font-bold text-amber-900 mt-0.5">{metrics.totalOpDays} İş Günü</div>
                  <div className="text-[10px] text-amber-700">{metrics.prepDays} gün hazırlık + {metrics.prodDays} gün üretim</div>
                </div>
              </div>

              {/* Aksiyon Butonları */}
              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-indigo-100">
                <button
                  type="button"
                  onClick={() => printFasonQuote({
                    ...draft,
                    id: draft.id || 'taslak',
                    createdBy: 'Aktif Kullanıcı',
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                  } as FasonQuote, metrics)}
                  className="px-4 py-2 bg-gray-800 hover:bg-gray-900 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Printer size={14} /> Teklifi Yazdır
                </button>
                {draft.id && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => saveQuote(true)}
                    className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Copy size={14} /> Farklı Kaydet / Kopyala
                  </button>
                )}
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => saveQuote(false)}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  {draft.id ? <CheckCircle2 size={14} /> : <Save size={14} />}
                  {saving ? 'Kaydediliyor...' : draft.id ? 'Teklifi Güncelle' : 'Teklifi Kaydet'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
