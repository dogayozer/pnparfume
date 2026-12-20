'use client'

import { Truck, X } from 'lucide-react'

interface HepsijetModalProps {
  order: any
  hjCity: string
  setHjCity: (v: string) => void
  hjDistrict: string
  setHjDistrict: (v: string) => void
  hjBusy: boolean
  onClose: () => void
  onSend: () => void
}

export function HepsijetModal({
  order,
  hjCity,
  setHjCity,
  hjDistrict,
  setHjDistrict,
  hjBusy,
  onClose,
  onSend,
}: HepsijetModalProps) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4" onClick={() => !hjBusy && onClose()}>
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4" onClick={e => e.stopPropagation()}>
        <div>
          <h3 className="font-bold text-gray-900">HepsiJET&apos;e Gönder</h3>
          <p className="text-xs text-gray-500">#{order.orderNumber} — {order.customerName || order.customer?.name || 'Müşteri'}</p>
        </div>
        <div className="text-xs text-gray-600 bg-gray-50 border border-gray-200 rounded-xl p-3 whitespace-pre-wrap">{order.customerAddress || 'Adres yok'}</div>
        <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-2">İl ve ilçe adresten tahmin edildi. HepsiJET adres kaydıyla uyuşması için lütfen kontrol edin.</p>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-xs text-gray-600">İl
            <input value={hjCity} onChange={e => setHjCity(e.target.value)} className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900" placeholder="İstanbul" />
          </label>
          <label className="text-xs text-gray-600">İlçe
            <input value={hjDistrict} onChange={e => setHjDistrict(e.target.value)} className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900" placeholder="Kadıköy" />
          </label>
        </div>
        <div className="flex gap-2 pt-2">
          <button onClick={onClose} disabled={hjBusy} className="flex-1 border border-gray-300 text-gray-700 rounded-xl py-2.5 text-sm">Vazgeç</button>
          <button onClick={onSend} disabled={hjBusy || !hjCity.trim() || !hjDistrict.trim()} className="flex-1 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white rounded-xl py-2.5 text-sm font-medium">{hjBusy ? 'Gönderiliyor...' : 'Gönderiyi Aç'}</button>
        </div>
      </div>
    </div>
  )
}

interface ShippingModalProps {
  order: any
  cargoCompanies: string[]
  cargoCompanyInput: string
  setCargoCompanyInput: (v: string) => void
  trackingCodeInput: string
  setTrackingCodeInput: (v: string) => void
  savingId: string | null
  onClose: () => void
  onSubmit: (orderId: string, cargoCompany: string, trackingCode: string) => void
}

export function ShippingModal({
  order,
  cargoCompanies,
  cargoCompanyInput,
  setCargoCompanyInput,
  trackingCodeInput,
  setTrackingCodeInput,
  savingId,
  onClose,
  onSubmit,
}: ShippingModalProps) {
  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full p-8 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center">
              <Truck size={20} />
            </div>
            <div>
              <h3 className="font-bold text-gray-900">Kargoya Teslim Et</h3>
              <p className="text-xs text-gray-500">#{order.orderNumber}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={(e) => {
          e.preventDefault()
          onSubmit(order.id, cargoCompanyInput, trackingCodeInput)
        }} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Kargo Firması</label>
            <select
              value={cargoCompanyInput}
              onChange={e => setCargoCompanyInput(e.target.value)}
              className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              {cargoCompanies.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Kargo Takip Kodu</label>
            <input
              type="text"
              value={trackingCodeInput}
              onChange={e => setTrackingCodeInput(e.target.value)}
              placeholder="Örn: 123456789012"
              className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-purple-500"
              required
            />
          </div>

          <div className="pt-2 flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 py-3 rounded-xl text-sm font-medium transition-colors"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              disabled={savingId === `order_${order.id}`}
              className="flex-1 bg-purple-600 hover:bg-purple-700 text-white py-3 rounded-xl text-sm font-medium transition-colors shadow-sm disabled:opacity-50"
            >
              {savingId === `order_${order.id}` ? 'Kaydediliyor...' : 'Kargoya Ver'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
