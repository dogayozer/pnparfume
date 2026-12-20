'use client'

import { useCallback, useEffect, useState } from 'react'
import { adminConfirm } from './ConfirmDialog'

type Props = {
  adminFetch: (url: string, options?: RequestInit) => Promise<Response>
  showMsg: (type: 'success' | 'error', text: string) => void
}
type Row = { id: string; name: string; prefix: string; scopes: string; expiresAt: string | null; lastUsedAt: string | null; revokedAt: string | null }

const SCOPES = [
  { id: 'orders:read', label: 'Siparişleri okuma (müşteri bilgileri dahil)' },
  { id: 'products:read', label: 'Ürünleri okuma (fiyat, stok, görsel)' },
]

const date = (v: string | null) => (v ? new Date(v).toLocaleString('tr-TR') : '—')

const docText = (base: string) => `PN Parfüm API (salt okuma)
Kimlik: Authorization: Bearer <anahtar>

GET ${base}/api/v1/orders?status=paid&updatedSince=2026-12-01T00:00:00Z&page=1&pageSize=50
GET ${base}/api/v1/orders/{orderNumber}
GET ${base}/api/v1/products?page=1&pageSize=100

Sipariş durumları: pending, awaiting_transfer, processing, paid, shipped, delivered, cancelled
Tutarlar TL ve KDV dahildir (%20). shippingCost = totalAmount - (kalemler - discountApplied).
parasut.status "draft" ise site bu siparişi Paraşüt'e zaten göndermiştir; ikinci kez fatura kesmeyin.
Sitede TC/vergi numarası toplanmaz. Sınır: dakikada 120 istek.`

export default function ApiKeyPanel({ adminFetch, showMsg }: Props) {
  const [rows, setRows] = useState<Row[]>([])
  const [name, setName] = useState('')
  const [scopes, setScopes] = useState<string[]>(['orders:read'])
  const [expires, setExpires] = useState('')
  const [newKey, setNewKey] = useState('')
  const [busy, setBusy] = useState(false)
  const [password, setPassword] = useState('')

  const load = useCallback(async () => {
    const res = await adminFetch('/api/admin/api-keys')
    if (res.ok) setRows(await res.json())
  }, [adminFetch])

  useEffect(() => { load() }, [load])

  const create = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const res = await adminFetch('/api/admin/api-keys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // Seçilen günün sonu, tarayıcının saat diliminde.
      body: JSON.stringify({ name, scopes, expiresAt: expires ? new Date(`${expires}T23:59:59`).toISOString() : null }),
    })
    const data = await res.json().catch(() => ({}))
    setBusy(false)
    if (!res.ok) return showMsg('error', data.error || 'Anahtar oluşturulamadı')
    setNewKey(data.key)
    setName('')
    load()
  }

  const revoke = async (row: Row) => {
    if (!(await adminConfirm(`"${row.name}" anahtarı iptal edilsin mi? Bu işlem geri alınamaz.`, { title: 'API Anahtarını İptal Et', confirmLabel: 'Evet, İptal Et' }))) return
    const res = await adminFetch(`/api/admin/api-keys?id=${encodeURIComponent(row.id)}`, { method: 'DELETE' })
    if (!res.ok) return showMsg('error', 'İptal edilemedi')
    showMsg('success', 'Anahtar iptal edildi')
    load()
  }

  const downloadEnv = async (e: React.FormEvent) => {
    e.preventDefault()
    const res = await adminFetch('/api/admin/env-export', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    })
    if (!res.ok) return showMsg('error', (await res.json().catch(() => ({}))).error || 'İndirilemedi')
    const url = URL.createObjectURL(await res.blob())
    const a = document.createElement('a')
    a.href = url
    a.download = 'parasut.env'
    a.click()
    URL.revokeObjectURL(url)
    setPassword('')
  }

  const copy = (text: string, done: string) => navigator.clipboard.writeText(text).then(() => showMsg('success', done))

  return (
    <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h3 className="font-semibold text-gray-900">Uygulama API Anahtarları</h3>
          <p className="text-xs text-gray-500">Kendi programınızın sipariş ve ürün bilgisini okuması için. Anahtar yalnız okur.</p>
        </div>
        <button type="button" onClick={() => copy(docText(window.location.origin), 'Doküman kopyalandı')} className="text-sm border rounded-lg px-3 py-2 hover:bg-gray-50">
          Dokümanı Kopyala
        </button>
      </div>

      <form onSubmit={create} className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div><label className="block text-xs font-semibold mb-1">Anahtar adı</label><input value={name} onChange={(e) => setName(e.target.value)} className="w-full border rounded-lg p-2.5 text-sm" required placeholder="Örn: Muhasebe uygulaması" /></div>
        <div><label className="block text-xs font-semibold mb-1">Bitiş tarihi (isteğe bağlı)</label><input type="date" value={expires} onChange={(e) => setExpires(e.target.value)} className="w-full border rounded-lg p-2.5 text-sm" /></div>
        <div className="md:col-span-2 flex flex-wrap gap-4 text-sm">
          {SCOPES.map((s) => (
            <label key={s.id} className="flex items-center gap-2">
              <input type="checkbox" checked={scopes.includes(s.id)} onChange={(e) => setScopes(e.target.checked ? [...scopes, s.id] : scopes.filter((x) => x !== s.id))} />
              {s.label}
            </label>
          ))}
        </div>
        <div className="md:col-span-2"><button type="submit" disabled={busy} className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium px-6 py-2.5 rounded-lg text-sm">Anahtar Oluştur</button></div>
      </form>

      {newKey && (
        <div className="border border-amber-300 bg-amber-50 rounded-lg p-4 text-sm space-y-2">
          <p className="font-semibold">Şimdi kopyalayın — bir daha gösterilmez.</p>
          <code className="block break-all">{newKey}</code>
          <button type="button" onClick={() => copy(newKey, 'Anahtar kopyalandı')} className="border rounded-lg px-3 py-1.5 bg-white">Kopyala</button>
        </div>
      )}

      <form onSubmit={downloadEnv} className="border rounded-lg p-4 space-y-2">
        <p className="text-sm font-semibold">Paraşüt ve API bilgileri (.env)</p>
        <p className="text-xs text-gray-500">Dosyada Paraşüt şifresi açık yazar. Paylaşmayın.</p>
        <div className="flex flex-wrap gap-2">
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" placeholder="Admin şifreniz" className="border rounded-lg p-2.5 text-sm" />
          <button type="submit" className="border rounded-lg px-4 py-2.5 text-sm hover:bg-gray-50">.env indir</button>
        </div>
      </form>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-gray-500 border-b"><tr><th className="py-2 pr-4">Ad</th><th className="py-2 pr-4">Başlangıcı</th><th className="py-2 pr-4">Yetki</th><th className="py-2 pr-4">Bitiş</th><th className="py-2 pr-4">Son kullanım</th><th className="py-2">Durum</th></tr></thead>
          <tbody className="divide-y">
            {rows.length === 0 ? <tr><td colSpan={6} className="py-6 text-center text-gray-500">Henüz anahtar yok</td></tr> : rows.map((r) => (
              <tr key={r.id}>
                <td className="py-2 pr-4 font-medium">{r.name}</td>
                <td className="py-2 pr-4 font-mono text-xs">{r.prefix}…</td>
                <td className="py-2 pr-4 text-xs">{r.scopes}</td>
                <td className="py-2 pr-4 text-xs">{date(r.expiresAt)}</td>
                <td className="py-2 pr-4 text-xs">{date(r.lastUsedAt)}</td>
                <td className="py-2">{r.revokedAt ? <span className="text-red-700">İptal edildi</span> : <button type="button" onClick={() => revoke(r)} className="text-red-700 underline">İptal et</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
