'use client'

import { useEffect, useState } from 'react'
import { RefreshCw, FileText, Printer, Download } from 'lucide-react'
import { buildLabelHtml } from '@/lib/trendyolLabel'

type AdminFetch = (url: string, options?: RequestInit) => Promise<Response>
type ShowMsg = (type: 'success' | 'error', text: string) => void

type TOrder = {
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
  store: { name: string }
}
type Summary = { count: number; activeCount: number; total: number }
type Loaded = { key: string; orders: TOrder[]; summary: Summary }

const todayIstanbul = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(new Date())
const money = (n: number) => n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' TL'
const timeOf = (iso: string | null) => (iso ? new Date(iso).toLocaleTimeString('tr-TR', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit' }) : '-')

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

// Etiketi gizli bir iframe'de açıp yazdırır (termal yazıcı: 10x15 cm sayfa boyutu etiket HTML'inde tanımlı).
function printLabel(o: TOrder) {
  const iframe = document.createElement('iframe')
  iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'
  document.body.appendChild(iframe)
  const doc = iframe.contentWindow!.document
  doc.open()
  doc.write(buildLabelHtml(o))
  doc.close()
  setTimeout(() => {
    iframe.contentWindow!.focus()
    iframe.contentWindow!.print()
    setTimeout(() => iframe.remove(), 60_000)
  }, 300)
}

export default function TrendyolOrdersTab({ adminFetch, showMsg }: { adminFetch: AdminFetch; showMsg: ShowMsg }) {
  const [date, setDate] = useState(todayIstanbul())
  const [reloadKey, setReloadKey] = useState(0)
  const [data, setData] = useState<Loaded | null>(null)
  const [syncing, setSyncing] = useState(false)
  const [days, setDays] = useState(7)
  const [busyId, setBusyId] = useState<string | null>(null)

  const key = `${date}|${reloadKey}`
  const loading = !data || data.key !== key

  useEffect(() => {
    let alive = true
    adminFetch(`/api/admin/trendyol/orders?date=${encodeURIComponent(date)}`)
      .then(async (res) => {
        const json = await res.json()
        if (!alive) return
        if (res.ok) setData({ key: `${date}|${reloadKey}`, orders: json.orders, summary: json.summary })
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

  const orders = data?.orders ?? []
  const summary = data?.summary

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 flex flex-wrap items-end gap-4">
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">Gün</label>
          <div className="flex items-center gap-2">
            <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm" />
            <button onClick={() => setDate(todayIstanbul())} className="text-xs font-semibold text-indigo-600 hover:underline">Bugün</button>
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">Eşitlenecek süre</label>
          <select value={days} onChange={(e) => setDays(Number(e.target.value))} className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm">
            {[1, 3, 7, 14].map((d) => <option key={d} value={d}>Son {d} gün</option>)}
          </select>
        </div>
        <button onClick={sync} disabled={syncing} className="bg-orange-500 hover:bg-orange-600 text-white px-5 py-2.5 rounded-xl font-medium text-sm disabled:opacity-50 flex items-center gap-2">
          <RefreshCw size={16} className={syncing ? 'animate-spin' : ''} /> {syncing ? 'Eşitleniyor...' : "Trendyol'dan Eşitle"}
        </button>
        <p className="text-xs text-gray-500 max-w-md">Eşitle, Trendyol&apos;daki siparişleri çeker ve muhasebenin Paraşüt&apos;te kestiği resmî faturaları da işler. Otomatik değildir.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { t: 'Paket adedi', v: summary ? String(summary.count) : '-' },
          { t: 'Aktif (iptal hariç)', v: summary ? String(summary.activeCount) : '-' },
          { t: 'Ciro (iptal hariç)', v: summary ? money(summary.total) : '-' },
        ].map((c) => (
          <div key={c.t} className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
            <p className="text-xs uppercase tracking-wider text-gray-500">{c.t}</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">{c.v}</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-600 text-xs uppercase">
            <tr>
              <th className="px-4 py-3 text-left">Saat</th>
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
            ) : orders.length === 0 ? (
              <tr><td colSpan={9} className="px-4 py-10 text-center text-gray-400">Bu gün için Trendyol kaydı yok. Mağaza bilgilerini girdiyseniz &quot;Trendyol&apos;dan Eşitle&quot;ye basın.</td></tr>
            ) : orders.map((o) => (
              <tr key={o.id} className="hover:bg-gray-50/60 align-top">
                <td className="px-4 py-3 whitespace-nowrap text-gray-600">{timeOf(o.orderDate)}</td>
                <td className="px-4 py-3"><div className="font-mono text-xs">{o.orderNumber || o.trendyolOrderId}</div><div className="text-[10px] text-gray-400">{o.store.name}</div></td>
                <td className="px-4 py-3"><div>{o.customerName || '-'}</div><div className="text-[11px] text-gray-400">{o.customerCity || ''}{o.isCommercial ? ' · Kurumsal' : ''}</div></td>
                <td className="px-4 py-3 text-xs text-gray-700 max-w-[260px]">{itemsText(o.lines)}</td>
                <td className="px-4 py-3 text-right whitespace-nowrap font-medium">{money(o.totalPrice)}</td>
                <td className="px-4 py-3 text-xs">{o.status}</td>
                <td className="px-4 py-3 text-xs"><div>{o.cargoProviderName || '-'}</div><div className="font-mono text-[11px] text-gray-500">{o.shipmentTrackingNo || ''}</div></td>
                <td className="px-4 py-3">{invoiceBadge(o)}</td>
                <td className="px-4 py-3 text-right whitespace-nowrap space-x-1">
                  {o.parasutIssuedAt ? (
                    <button disabled={busyId === o.id} onClick={() => downloadPdf(o)} className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold disabled:opacity-50"><Download size={12} /> PDF</button>
                  ) : o.parasutStatus === 'draft' ? null : (
                    <button disabled={busyId === o.id || o.parasutStatus === 'creating' || o.status === 'Cancelled'} onClick={() => createInvoice(o)} className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold disabled:opacity-50"><FileText size={12} /> {o.parasutStatus === 'error' ? 'Yeniden dene' : "Paraşüt'e fatura"}</button>
                  )}
                  <button onClick={() => printLabel(o)} className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-gray-800 hover:bg-gray-900 text-white rounded-lg text-xs font-semibold"><Printer size={12} /> Etiket</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
