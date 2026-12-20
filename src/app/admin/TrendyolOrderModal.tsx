'use client'

import { Download, FileText, Printer, X } from 'lucide-react'
import { toMarketplaceLabelOrder, type TOrder } from './TrendyolOrdersTab'

interface TrendyolOrderModalProps {
  order: TOrder
  trendyolBusyId: string | null
  onClose: () => void
  onPrintLabel: (target: { title: string; order: any }) => void
  onDownloadPdf: (order: TOrder) => void
  onCreateInvoice: (order: TOrder) => void
}

export default function TrendyolOrderModal({
  order,
  trendyolBusyId,
  onClose,
  onPrintLabel,
  onDownloadPdf,
  onCreateInvoice,
}: TrendyolOrderModalProps) {
  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-hidden shadow-2xl flex flex-col">
        <div className="px-7 py-5 border-b border-gray-100 flex items-center justify-between bg-orange-50/40">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-orange-100 text-orange-800 border border-orange-200">Trendyol</span>
              <h2 className="text-lg font-bold text-gray-900">#{order.orderNumber || order.trendyolOrderId}</h2>
              <span className="text-xs text-gray-500">{order.store?.name}</span>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Sipariş Tarihi: {order.orderDate ? new Date(order.orderDate).toLocaleString('tr-TR') : '-'} · Durum: {order.status}
            </p>
          </div>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-700 rounded-xl hover:bg-white">
            <X size={20} />
          </button>
        </div>
        <div className="p-7 overflow-y-auto space-y-4 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-gray-50 rounded-2xl p-4">
            <div>
              <div className="text-xs font-semibold text-gray-500 uppercase">Müşteri</div>
              <div className="font-semibold text-gray-900 mt-1">{order.customerName || '-'}</div>
              <div className="text-xs text-gray-600">{order.customerPhone || '-'}</div>
              <div className="text-xs text-gray-600">{order.customerCity || '-'}{order.isCommercial ? ' · Kurumsal' : ''}</div>
            </div>
            <div>
              <div className="text-xs font-semibold text-gray-500 uppercase">Kargo &amp; Tutar</div>
              <div className="font-semibold text-gray-900 mt-1">{order.cargoProviderName || '-'}</div>
              <div className="font-mono text-xs text-gray-600 select-all">{order.shipmentTrackingNo || 'Takip No Yok'}</div>
              <div className="font-bold text-gray-900 mt-1">{order.totalPrice.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} TL</div>
            </div>
          </div>
          <div className="bg-gray-50 rounded-2xl p-4">
            <div className="text-xs font-semibold text-gray-500 uppercase mb-1.5">Teslimat Adresi</div>
            <div className="text-xs text-gray-700">
              {(() => {
                const a = (order.shipmentAddress ?? {}) as { fullAddress?: string; district?: string; city?: string; postalCode?: string }
                return [a.fullAddress, [a.district, a.city].filter(Boolean).join(' / '), a.postalCode].filter(Boolean).join(' — ') || '-'
              })()}
            </div>
          </div>
          <div>
            <div className="text-xs font-semibold text-gray-500 uppercase mb-2">Paket İçeriği</div>
            <div className="divide-y divide-gray-100 border border-gray-200 rounded-2xl overflow-hidden">
              {(Array.isArray(order.lines) ? (order.lines as { productName?: string; barcode?: string; quantity?: number; amount?: number }[]) : []).map((l, idx) => (
                <div key={idx} className="px-4 py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-semibold text-gray-900">{l.quantity ?? 1}× </span>
                    <span>{l.productName || l.barcode || '-'}</span>
                    {l.barcode && <span className="ml-2 font-mono text-[10px] text-gray-400">({l.barcode})</span>}
                  </div>
                  {typeof l.amount === 'number' && <span className="font-medium text-gray-700">{l.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} TL</span>}
                </div>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-gray-100">
            <button
              onClick={() => {
                onPrintLabel({ title: order.orderNumber || order.trendyolOrderId, order: toMarketplaceLabelOrder(order) })
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-gray-800 hover:bg-gray-900 text-white rounded-xl text-xs font-semibold"
            >
              <Printer size={14} /> Etiket Bas
            </button>
            {order.parasutIssuedAt ? (
              <button
                disabled={trendyolBusyId === order.id}
                onClick={() => onDownloadPdf(order)}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold disabled:opacity-50"
              >
                <Download size={14} /> Fatura PDF İndir
              </button>
            ) : order.parasutStatus !== 'draft' && (
              <button
                disabled={trendyolBusyId === order.id || order.parasutStatus === 'creating' || order.status === 'Cancelled'}
                onClick={() => onCreateInvoice(order)}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold disabled:opacity-50"
              >
                <FileText size={14} /> {order.parasutStatus === 'error' ? 'Faturayı Yeniden Dene' : "Paraşüt'e Taslak Fatura Gönder"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
