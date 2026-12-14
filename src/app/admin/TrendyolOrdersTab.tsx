'use client'

import { useEffect, useMemo, useState } from 'react'
import { RefreshCw, FileText, Printer, Download, Search, X, Check } from 'lucide-react'
import { buildLabelHtml, type LabelOrder } from '@/lib/trendyolLabel'

type AdminFetch = (url: string, options?: RequestInit) => Promise<Response>
type ShowMsg = (type: 'success' | 'error', text: string) => void

export type TOrder = {
  id: string
  trendyolOrderId: string
  orderNumber: string | null
  orderDate: string | null
  status: string
  totalPrice: number
  shipmentTrackingNo: string | null
  cargoProviderName: string | null
  customerName: string | null
  customerCity: string | null
  customerPhone: string | null
  shipmentAddress: unknown
  lines: unknown
  isCommercial: boolean
  parasutStatus: string | null
  parasutError: string | null
  parasutInvoiceNo: string | null
  parasutIssuedAt: string | null
  store: { name: string; platform?: string }
}
type Summary = { count: number; activeCount: number; total: number }
type Loaded = { key: string; orders: TOrder[]; summary: Summary; connectedPlatforms?: string[] }

const todayIstanbul = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(new Date())
const money = (n: number) => n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' TL'
const timeOf = (iso: string | null, showDate = false) => {
  if (!iso) return '-'
  const d = new Date(iso)
  if (showDate) return d.toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
  return d.toLocaleTimeString('tr-TR', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit' })
}

function itemsText(lines: unknown): string {
  if (!Array.isArray(lines)) return '-'
  return (lines as { productName?: string; barcode?: string; quantity?: number }[]).map((l) => `${l.quantity ?? 1}× ${l.productName || l.barcode || ''}`).join(', ') || '-'
}

function invoiceBadge(o: TOrder) {
  let label: string, cls: string
  if (o.parasutIssuedAt) { label = `Kesildi${o.parasutInvoiceNo ? ` · ${o.parasutInvoiceNo}` : ''}`; cls = 'bg-emerald-100 text-emerald-800 border-emerald-300' }
  else if (o.parasutStatus === 'draft') { label = 'Taslak'; cls = 'bg-emerald-50 text-emerald-700 border-emerald-200' }
  else if (o.parasutStatus === 'error') { label = 'Hata'; cls = 'bg-red-50 text-red-700 border-red-200' }
  else if (o.parasutStatus === 'creating') { label = 'Açılıyor'; cls = 'bg-amber-50 text-amber-700 border-amber-200' }
  else { label = 'Yok'; cls = 'bg-gray-100 text-gray-600 border-gray-200' }
  return <span title={o.parasutError || undefined} className={`inline-flex items-center border px-2 py-0.5 rounded-full text-[10px] font-semibold ${cls}`}>Fatura: {label}</span>
}

// Etiketi gizli bir iframe'de açıp yazdırır (termal yazıcı: 10x10 cm sayfa boyutu etiket HTML'inde tanımlı).
export function printTrendyolLabel(o: LabelOrder, showItems = true) {
  const iframe = document.createElement('iframe')
  iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'
  document.body.appendChild(iframe)
  const doc = iframe.contentWindow!.document
  doc.open()
  doc.write(buildLabelHtml(o, { showItems }))
  doc.close()
  setTimeout(() => {
    iframe.contentWindow!.focus()
    iframe.contentWindow!.print()
    setTimeout(() => iframe.remove(), 60_000)
  }, 300)
}

export function toMarketplaceLabelOrder(o: TOrder): LabelOrder {
  return {
    orderNumber: o.orderNumber || o.trendyolOrderId,
    cargoProviderName: o.cargoProviderName,
    shipmentTrackingNo: o.shipmentTrackingNo,
    customerName: o.customerName,
    customerPhone: o.customerPhone,
    shipmentAddress: o.shipmentAddress,
    lines: o.lines,
    platform: o.store?.platform || 'trendyol',
    storeName: o.store?.name || null,
  }
}

export default function TrendyolOrdersTab({ adminFetch, showMsg }: { adminFetch: AdminFetch; showMsg: ShowMsg }) {
  const [date, setDate] = useState<string>('all')
  const [reloadKey, setReloadKey] = useState(0)
  const [data, setData] = useState<Loaded | null>(null)
  const [syncing, setSyncing] = useState(false)
  const [days, setDays] = useState(7)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [platformFilter, setPlatformFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | 'new' | 'approved' | 'shipped'>('all')
  const [search, setSearch] = useState('')
  const [labelPickerOrder, setLabelPickerOrder] = useState<TOrder | null>(null)

  const key = `${date}|${reloadKey}`
  const loading = !data || data.key !== key

  useEffect(() => {
    let alive = true
    adminFetch(`/api/admin/trendyol/orders?date=${encodeURIComponent(date)}`)
      .then(async (res) => {
        const json = await res.json()
        if (!alive) return
        if (res.ok) setData({ key: `${date}|${reloadKey}`, orders: json.orders, summary: json.summary, connectedPlatforms: json.connectedPlatforms })
        else showMsg('error', json.error || 'Siparişler getirilemedi')
      })
      .catch(() => { if (alive) showMsg('error', 'Bağlantı hatası oluştu') })
    return () => { alive = false }
    // showMsg her render'da yeni fonksiyon: bilerek bağımlılık dışı
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminFetch, date, reloadKey])

  const patchOrder = (id: string, patch: Partial<TOrder>) =>
    setData((d) => (d ? { ...d, orders: d.orders.map((o) => (o.id === id ? { ...o, ...patch } : o)) } : d))

  const sync = async () => {
    setSyncing(true)
    try {
      const res = await adminFetch('/api/admin/trendyol/sync', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ days }) })
      const json = await res.json()
      if (!res.ok) { showMsg('error', json.error || 'Eşitleme başarısız'); return }
      const fail = (json.failures ?? []) as { store: string; message: string }[]
      if (fail.length) showMsg('error', `${fail[0].store}: ${fail[0].message}`)
      else showMsg('success', `Trendyol eşitlendi: ${json.fetched} paket (${json.created} yeni, ${json.updated} güncellendi)`)
      setReloadKey((k) => k + 1)
    } catch {
      showMsg('error', 'Bağlantı hatası oluştu')
    } finally {
      setSyncing(false)
    }
  }

  const createInvoice = async (o: TOrder) => {
    setBusyId(o.id)
    try {
      const res = await adminFetch(`/api/admin/trendyol/orders/${o.id}/invoice`, { method: 'POST' })
      const json = await res.json()
      if (json.order) patchOrder(o.id, json.order)
      if (res.ok && json.status === 'created') showMsg('success', "Paraşüt'te taslak fatura açıldı.")
      else showMsg('error', json.order?.parasutError || json.reason || json.error || 'Taslak fatura açılamadı')
    } catch {
      showMsg('error', 'Bağlantı hatası oluştu')
    } finally {
      setBusyId(null)
    }
  }

  const downloadPdf = async (o: TOrder) => {
    setBusyId(o.id)
    try {
      const res = await adminFetch(`/api/admin/trendyol/orders/${o.id}/invoice`)
      if (!res.ok) { showMsg('error', "Fatura PDF'i alınamadı"); return }
      const blobUrl = URL.createObjectURL(await res.blob())
      const a = document.createElement('a')
      a.href = blobUrl
      a.download = `fatura-trendyol-${o.orderNumber || o.id}.pdf`
      a.click()
      setTimeout(() => URL.revokeObjectURL(blobUrl), 10_000)
    } catch {
      showMsg('error', 'Bağlantı hatası oluştu')
    } finally {
      setBusyId(null)
    }
  }

  const markProcessing = async (o: TOrder) => {
    setBusyId(o.id)
    try {
      const res = await adminFetch(`/api/admin/trendyol/orders/${o.id}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'Picking' }),
      })
      const json = await res.json()
      if (!res.ok) { showMsg('error', json.error || 'İşleme alınamadı'); return }
      patchOrder(o.id, { status: json.order?.status || 'Picking' })
      showMsg('success', `#${o.orderNumber || o.trendyolOrderId} işleme alındı (Onaylandı).`)
    } catch {
      showMsg('error', 'Bağlantı hatası oluştu')
    } finally {
      setBusyId(null)
    }
  }

  const orders = data?.orders ?? []
  const summary = data?.summary

  const statusCounts = useMemo(() => ({
    all: orders.length,
    new: orders.filter((o) => o.status === 'Created').length,
    approved: orders.filter((o) => o.status === 'Picking' || o.status === 'Invoiced').length,
    shipped: orders.filter((o) => o.status === 'Shipped' || o.status === 'Delivered').length,
  }), [orders])

  const platforms = useMemo(() => {
    const set = new Set<string>(data?.connectedPlatforms ?? [])
    for (const o of orders) set.add((o.store?.platform || 'trendyol').toLowerCase())
    return Array.from(set)
  }, [orders, data?.connectedPlatforms])

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (statusFilter === 'new' && o.status !== 'Created') return false
      if (statusFilter === 'approved' && o.status !== 'Picking' && o.status !== 'Invoiced') return false
      if (statusFilter === 'shipped' && o.status !== 'Shipped' && o.status !== 'Delivered') return false
      const p = (o.store?.platform || 'trendyol').toLowerCase()
      if (platformFilter !== 'all' && p !== platformFilter) return false
      if (search.trim()) {
        const q = search.toLowerCase()
        const hit =
          (o.orderNumber || o.trendyolOrderId || '').toLowerCase().includes(q) ||
          (o.customerName || '').toLowerCase().includes(q) ||
          (o.customerCity || '').toLowerCase().includes(q) ||
          (o.shipmentTrackingNo || '').toLowerCase().includes(q)
        if (!hit) return false
      }
      return true
    })
  }, [orders, statusFilter, platformFilter, search])

  const platformBadge = (platform?: string) => {
    const p = (platform || 'trendyol').toLowerCase()
    const styles: Record<string, string> = {
      trendyol: 'bg-orange-100 text-orange-800 border-orange-200',
      hepsiburada: 'bg-amber-100 text-amber-800 border-amber-200',
      ikas: 'bg-indigo-100 text-indigo-800 border-indigo-200',
      amazon: 'bg-slate-100 text-slate-800 border-slate-200',
    }
    const labels: Record<string, string> = {
      trendyol: 'Trendyol',
      hepsiburada: 'Hepsiburada',
      ikas: 'ikas',
      amazon: 'Amazon',
    }
    return (
      <span className={`inline-flex items-center border px-1.5 py-0.5 rounded text-[10px] font-bold ${styles[p] || 'bg-gray-100 text-gray-700 border-gray-200'}`}>
        {labels[p] || p}
      </span>
    )
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 flex flex-wrap items-end gap-4">
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">Gün</label>
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={date === 'all' ? '' : date}
              onChange={(e) => e.target.value && setDate(e.target.value)}
              className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm"
            />
            <button
              onClick={() => setDate(todayIstanbul())}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${date !== 'all' && date === todayIstanbul() ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-indigo-600 border-indigo-200 hover:bg-indigo-50'}`}
            >
              Bugün
            </button>
            <button
              onClick={() => setDate('all')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${date === 'all' ? 'bg-gray-900 text-white border-gray-900' : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'}`}
            >
              Tümü (Son 200)
            </button>
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">Eşitlenecek süre</label>
          <select value={days} onChange={(e) => setDays(Number(e.target.value))} className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm">
            {[1, 3, 7, 14].map((d) => <option key={d} value={d}>Son {d} gün</option>)}
          </select>
        </div>
        <button onClick={sync} disabled={syncing} className="bg-orange-500 hover:bg-orange-600 text-white px-5 py-2.5 rounded-xl font-medium text-sm disabled:opacity-50 flex items-center gap-2">
          <RefreshCw size={16} className={syncing ? 'animate-spin' : ''} /> {syncing ? 'Eşitleniyor...' : "Pazaryerinden Eşitle"}
        </button>
        <p className="text-xs text-gray-500 max-w-md">Trendyol ve bağlı pazaryeri siparişlerini çeker, Paraşüt&apos;te kesilen resmî faturaları da işler.</p>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Sipariş no, müşteri, şehir, takip no ara..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-8 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          {search && (
            <button onClick={() => setSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
              <X size={14} />
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setPlatformFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${platformFilter === 'all' ? 'bg-gray-900 text-white border-gray-900' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}
          >
            Tüm Platformlar ({orders.length})
          </button>
          {platforms.map((p) => {
            const cnt = orders.filter((o) => (o.store?.platform || 'trendyol').toLowerCase() === p).length
            return (
              <button
                key={p}
                onClick={() => setPlatformFilter(p)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border capitalize transition-colors ${platformFilter === p ? 'bg-orange-600 text-white border-orange-600' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}
              >
                {p} ({cnt})
              </button>
            )
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setStatusFilter('new')}
          className={`text-left rounded-2xl border p-5 transition-all shadow-sm ${statusFilter === 'new' ? 'bg-amber-50 border-amber-400 ring-2 ring-amber-300' : 'bg-white border-gray-200 hover:border-amber-300'}`}
        >
          <p className="text-xs uppercase tracking-wider font-semibold text-amber-700">Yeni Siparişler</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{statusCounts.new}</p>
          <p className="text-[11px] text-gray-500 mt-0.5">Tıkla: İşleme alınacakları gör</p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('approved')}
          className={`text-left rounded-2xl border p-5 transition-all shadow-sm ${statusFilter === 'approved' ? 'bg-blue-50 border-blue-400 ring-2 ring-blue-300' : 'bg-white border-gray-200 hover:border-blue-300'}`}
        >
          <p className="text-xs uppercase tracking-wider font-semibold text-blue-700">Onaylananlar</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{statusCounts.approved}</p>
          <p className="text-[11px] text-gray-500 mt-0.5">Tıkla: İşlemde / Hazırlananlar</p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('shipped')}
          className={`text-left rounded-2xl border p-5 transition-all shadow-sm ${statusFilter === 'shipped' ? 'bg-emerald-50 border-emerald-400 ring-2 ring-emerald-300' : 'bg-white border-gray-200 hover:border-emerald-300'}`}
        >
          <p className="text-xs uppercase tracking-wider font-semibold text-emerald-700">Kargoda / Teslim</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{statusCounts.shipped}</p>
          <p className="text-[11px] text-gray-500 mt-0.5">Tıkla: Kargolanan paketler</p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('all')}
          className={`text-left rounded-2xl border p-5 transition-all shadow-sm ${statusFilter === 'all' ? 'bg-gray-900 text-white border-gray-900' : 'bg-white border-gray-200 hover:border-gray-300'}`}
        >
          <p className={`text-xs uppercase tracking-wider font-semibold ${statusFilter === 'all' ? 'text-gray-300' : 'text-gray-500'}`}>Tümü · Ciro (iptal hariç)</p>
          <p className={`text-2xl font-bold mt-1 ${statusFilter === 'all' ? 'text-white' : 'text-gray-900'}`}>{summary ? money(summary.total) : '-'}</p>
          <p className={`text-[11px] mt-0.5 ${statusFilter === 'all' ? 'text-gray-300' : 'text-gray-500'}`}>Toplam {statusCounts.all} paket</p>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-600 text-xs uppercase">
            <tr>
              <th className="px-4 py-3 text-left">{date === 'all' ? 'Tarih / Saat' : 'Saat'}</th>
              <th className="px-4 py-3 text-left">Sipariş</th>
              <th className="px-4 py-3 text-left">Müşteri</th>
              <th className="px-4 py-3 text-left">Ürünler</th>
              <th className="px-4 py-3 text-right">Tutar</th>
              <th className="px-4 py-3 text-left">Durum</th>
              <th className="px-4 py-3 text-left">Kargo</th>
              <th className="px-4 py-3 text-left">Fatura</th>
              <th className="px-4 py-3 text-right">İşlem</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr><td colSpan={9} className="px-4 py-10 text-center text-gray-400">Yükleniyor...</td></tr>
            ) : filteredOrders.length === 0 ? (
              <tr><td colSpan={9} className="px-4 py-10 text-center text-gray-400">Bu filtreye uygun pazaryeri siparişi yok. &quot;Pazaryeri &amp; Bayi API&quot; sekmesinden mağaza bilgilerini girdiyseniz &quot;Pazaryerinden Eşitle&quot;ye basın.</td></tr>
            ) : filteredOrders.map((o) => (
              <tr key={o.id} className="hover:bg-gray-50/60 align-top">
                <td className="px-4 py-3 whitespace-nowrap text-gray-600">{timeOf(o.orderDate, date === 'all')}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1.5 mb-0.5">{platformBadge(o.store?.platform)}<span className="text-[10px] text-gray-400">{o.store.name}</span></div>
                  <div className="font-mono text-xs">{o.orderNumber || o.trendyolOrderId}</div>
                </td>
                <td className="px-4 py-3"><div>{o.customerName || '-'}</div><div className="text-[11px] text-gray-400">{o.customerCity || ''}{o.isCommercial ? ' · Kurumsal' : ''}</div></td>
                <td className="px-4 py-3 text-xs text-gray-700 max-w-[260px]">{itemsText(o.lines)}</td>
                <td className="px-4 py-3 text-right whitespace-nowrap font-medium">{money(o.totalPrice)}</td>
                <td className="px-4 py-3 text-xs">{o.status}</td>
                <td className="px-4 py-3 text-xs"><div>{o.cargoProviderName || '-'}</div><div className="font-mono text-[11px] text-gray-500">{o.shipmentTrackingNo || ''}</div></td>
                <td className="px-4 py-3">{invoiceBadge(o)}</td>
                <td className="px-4 py-3 text-right whitespace-nowrap space-x-1">
                  {o.status === 'Created' && (
                    <button
                      disabled={busyId === o.id}
                      onClick={() => markProcessing(o)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold disabled:opacity-50"
                      title="Trendyol'da siparişi işleme al (Picking)"
                    >
                      <Check size={12} /> İşleme Al
                    </button>
                  )}
                  {o.parasutIssuedAt ? (
                    <button disabled={busyId === o.id} onClick={() => downloadPdf(o)} className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold disabled:opacity-50"><Download size={12} /> PDF</button>
                  ) : o.parasutStatus === 'draft' ? null : (
                    <button disabled={busyId === o.id || o.parasutStatus === 'creating' || o.status === 'Cancelled'} onClick={() => createInvoice(o)} className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold disabled:opacity-50"><FileText size={12} /> {o.parasutStatus === 'error' ? 'Yeniden dene' : "Paraşüt'e fatura"}</button>
                  )}
                  <button onClick={() => setLabelPickerOrder(o)} className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-gray-800 hover:bg-gray-900 text-white rounded-lg text-xs font-semibold"><Printer size={12} /> Etiket</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {labelPickerOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-gray-900">Etiket Tasarımı Seçin (10×10 cm)</h3>
                <p className="text-xs text-gray-500 mt-0.5">Sipariş #{labelPickerOrder.orderNumber || labelPickerOrder.trendyolOrderId}</p>
              </div>
              <button onClick={() => setLabelPickerOrder(null)} className="p-1.5 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-100">
                <X size={18} />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-2.5">
              <button
                onClick={() => {
                  printTrendyolLabel(toMarketplaceLabelOrder(labelPickerOrder), true)
                  setLabelPickerOrder(null)
                }}
                className="w-full text-left p-4 rounded-xl border-2 border-indigo-200 bg-indigo-50/60 hover:bg-indigo-100/70 transition-colors"
              >
                <div className="font-bold text-sm text-indigo-900 flex items-center gap-2"><Printer size={15} /> Sipariş Açıklaması Var</div>
                <div className="text-xs text-indigo-700 mt-0.5">Ürün/paket içeriği kutusu etikette görünür (10×10 cm).</div>
              </button>
              <button
                onClick={() => {
                  printTrendyolLabel(toMarketplaceLabelOrder(labelPickerOrder), false)
                  setLabelPickerOrder(null)
                }}
                className="w-full text-left p-4 rounded-xl border-2 border-gray-200 bg-gray-50 hover:bg-gray-100 transition-colors"
              >
                <div className="font-bold text-sm text-gray-900 flex items-center gap-2"><Printer size={15} /> Sipariş Açıklaması Yok</div>
                <div className="text-xs text-gray-600 mt-0.5">Ürün içeriği gizlenir; yalnızca alıcı, adres ve barkod basılır (10×10 cm).</div>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
