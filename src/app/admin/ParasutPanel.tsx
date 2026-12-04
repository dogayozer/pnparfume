'use client'

import { useEffect, useState } from 'react'
import { FileText } from 'lucide-react'

type AdminFetch = (url: string, options?: RequestInit) => Promise<Response>
type ShowMsg = (type: 'success' | 'error', text: string) => void

export type ParasutOrderFields = {
  parasutInvoiceId?: string | null
  parasutStatus?: string | null
  parasutError?: string | null
  parasutInvoiceNo?: string | null
  parasutIssuedAt?: string | null
}

// Yetkili (Bearer) isteği blob olarak indirip tarayıcıda indirme başlatır (düz bağlantı Authorization başlığı taşıyamaz).
async function downloadPdf(adminFetch: AdminFetch, url: string, filename: string): Promise<boolean> {
  const res = await adminFetch(url)
  if (!res.ok) return false
  const blobUrl = URL.createObjectURL(await res.blob())
  const a = document.createElement('a')
  a.href = blobUrl
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(blobUrl), 10_000)
  return true
}

// Resmî fatura kesildiyse "PDF" düğmesi (admin).
export function ParasutPdfButton({ order, adminFetch, showMsg, compact }: {
  order: ParasutOrderFields & { id: string; orderNumber?: string }
  adminFetch: AdminFetch
  showMsg: ShowMsg
  compact?: boolean
}) {
  const [busy, setBusy] = useState(false)
  if (!order.parasutIssuedAt) return null
  return (
    <button
      disabled={busy}
      onClick={async () => {
        setBusy(true)
        try {
          const ok = await downloadPdf(adminFetch, `/api/admin/orders/${order.id}/invoice`, `fatura-${order.orderNumber || order.id}.pdf`)
          if (!ok) showMsg('error', 'Fatura PDF\'i alınamadı')
        } catch {
          showMsg('error', 'Bağlantı hatası oluştu')
        } finally {
          setBusy(false)
        }
      }}
      title={compact ? `Fatura PDF${order.parasutInvoiceNo ? ` (${order.parasutInvoiceNo})` : ''}` : undefined}
      className={compact
        ? 'p-1.5 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors border border-emerald-200 disabled:opacity-50'
        : 'mt-2 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold disabled:opacity-50'}
    >
      {compact ? <FileText size={16} /> : busy ? 'İndiriliyor...' : `Fatura PDF${order.parasutInvoiceNo ? ` (${order.parasutInvoiceNo})` : ''}`}
    </button>
  )
}

const PAID = ['paid', 'shipped', 'delivered']

// Sipariş satırı/detayı için küçük fatura rozeti (yalnız ödenmiş siparişlerde).
export function parasutBadge(o: ParasutOrderFields & { status: string; paymentMethod?: string | null }) {
  if (!PAID.includes(o.status) || o.paymentMethod === 'bank_transfer_intl') return null
  let label: string, cls: string
  if (o.parasutIssuedAt) { label = `Fatura: Kesildi${o.parasutInvoiceNo ? ` · ${o.parasutInvoiceNo}` : ''}`; cls = 'bg-emerald-100 text-emerald-800 border-emerald-300' }
  else if (o.parasutStatus === 'draft') { label = 'Fatura: Taslak'; cls = 'bg-emerald-50 text-emerald-700 border-emerald-200' }
  else if (o.parasutStatus === 'error') { label = 'Fatura: Hata'; cls = 'bg-red-50 text-red-700 border-red-200' }
  else if (o.parasutStatus === 'creating') { label = 'Fatura: Açılıyor'; cls = 'bg-amber-50 text-amber-700 border-amber-200' }
  else { label = 'Fatura: Yok'; cls = 'bg-gray-100 text-gray-600 border-gray-200' }
  return (
    <span title={o.parasutError || undefined} className={`inline-flex items-center border px-2 py-0.5 rounded-full text-[10px] font-semibold ${cls}`}>
      {label}
    </span>
  )
}

// Sipariş detayında "Fatura aç / Yeniden dene" düğmesi (taslak zaten açıksa görünmez).
export function ParasutInvoiceControl({ order, adminFetch, showMsg, onResult }: {
  order: ParasutOrderFields & { id: string; status: string; paymentMethod?: string | null }
  adminFetch: AdminFetch
  showMsg: ShowMsg
  onResult: (orderId: string, patch: ParasutOrderFields) => void
}) {
  const [busy, setBusy] = useState(false)
  if (!PAID.includes(order.status) || order.paymentMethod === 'bank_transfer_intl') return null
  if (order.parasutStatus === 'draft' || order.parasutInvoiceId) return null
  return (
    <button
      disabled={busy || order.parasutStatus === 'creating'}
      onClick={async () => {
        setBusy(true)
        try {
          const res = await adminFetch('/api/admin/orders/parasut', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ orderId: order.id }),
          })
          const data = await res.json()
          if (data.order) onResult(order.id, data.order)
          if (res.ok && data.status === 'created') showMsg('success', "Paraşüt'te taslak fatura açıldı.")
          else showMsg('error', data.order?.parasutError || data.reason || data.error || 'Taslak fatura açılamadı')
        } catch {
          showMsg('error', 'Bağlantı hatası oluştu')
        } finally {
          setBusy(false)
        }
      }}
      className="mt-2 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold disabled:opacity-50"
    >
      {busy ? 'Deneniyor...' : order.parasutStatus === 'error' ? 'Faturayı yeniden dene' : 'Paraşüt taslak fatura aç'}
    </button>
  )
}

// Entegrasyonlar sekmesindeki "Paraşüt" kartı: bağlantı durumu ve "Bağlan / Yeniden bağlan".
export default function ParasutPanel({ adminFetch, showMsg }: { adminFetch: AdminFetch; showMsg: ShowMsg }) {
  const [status, setStatus] = useState<{ connected: boolean; connectedAt: string | null; lastError: string | null } | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let alive = true
    adminFetch('/api/admin/parasut/status')
      .then(async (res) => { if (res.ok && alive) setStatus(await res.json()) })
      .catch(() => { /* durum okunamadı: kart "okunuyor" kalır */ })
    return () => { alive = false }
  }, [adminFetch])

  const connect = async () => {
    setBusy(true)
    try {
      const res = await adminFetch('/api/admin/parasut/connect', { method: 'POST' })
      const data = await res.json()
      if (res.ok && data.url) window.location.href = data.url
      else showMsg('error', data.error || 'Bağlantı başlatılamadı')
    } catch {
      showMsg('error', 'Bağlantı hatası oluştu')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 max-w-2xl">
      <h3 className="font-bold text-gray-900 mb-1 flex items-center gap-2"><FileText size={16} /> Paraşüt (taslak fatura)</h3>
      <p className="text-xs text-gray-500 mb-4">Ödemesi alınan siparişler için Paraşüt&apos;te taslak fatura açılır; resmî faturayı muhasebe Paraşüt&apos;ten onaylayıp keser.</p>
      <p className="text-sm mb-4">
        {status === null ? 'Durum okunuyor...' : status.connected
          ? <span className="text-emerald-700 font-semibold">Bağlı{status.connectedAt ? ` (${new Date(status.connectedAt).toLocaleString('tr-TR')})` : ''}</span>
          : <span className="text-amber-700 font-semibold">{status.lastError || 'Bağlı değil'}</span>}
      </p>
      <button onClick={connect} disabled={busy} className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl font-medium text-sm disabled:opacity-50">
        {busy ? 'Yönlendiriliyor...' : status?.connected ? 'Yeniden bağlan' : "Paraşüt'e bağlan"}
      </button>
    </div>
  )
}
