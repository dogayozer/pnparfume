'use client'

import {
  Check, CheckCircle, Copy, MapPin, MessageCircle, Package, Phone,
  Settings, Truck, User, X, XCircle,
} from 'lucide-react'
import { ParasutInvoiceControl, ParasutPdfButton, parasutBadge } from './ParasutPanel'
import { adminConfirm } from './ConfirmDialog'

interface OrderDetailModalProps {
  order: any
  paytrUrl: string
  copiedAddr: boolean
  savingId: string | null
  getStatusBadge: (status: string) => React.ReactNode
  getPaytrBadge: (order: any) => React.ReactNode
  getPaymentInfo: (order: any) => { tone: string; text: string } | null
  adminFetch: (url: string, init?: RequestInit) => Promise<Response>
  showMsg: (type: 'success' | 'error', text: string) => void
  onClose: () => void
  onCopyAddress: (addr: string) => void
  onParasutResult: (id: string, patch: any) => void
  onUpdateStatus: (orderId: string, status: string) => void
  onOpenShippingModal: (order: any) => void
  onOpenHepsijet: (order: any) => void
  onOpenHepsijetLabel: (order: any) => void
  onCheckHepsijetStatus: (order: any) => void
  onCancelHepsijet: (order: any) => void
}

export default function OrderDetailModal({
  order,
  paytrUrl,
  copiedAddr,
  savingId,
  getStatusBadge,
  getPaytrBadge,
  getPaymentInfo,
  adminFetch,
  showMsg,
  onClose,
  onCopyAddress,
  onParasutResult,
  onUpdateStatus,
  onOpenShippingModal,
  onOpenHepsijet,
  onOpenHepsijetLabel,
  onCheckHepsijetStatus,
  onCancelHepsijet,
}: OrderDetailModalProps) {
  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-hidden shadow-2xl flex flex-col animate-in fade-in zoom-in-95 duration-200">
        <div className="px-8 py-6 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-xl font-bold text-gray-900">Sipariş #{order.orderNumber}</h2>
              {getStatusBadge(order.status)}
              {getPaytrBadge(order)}
              {parasutBadge(order)}
              {(!order.paymentMethod || order.paymentMethod === 'card') && (
                <a href={paytrUrl} target="_blank" rel="noopener noreferrer" title={`PayTR'da bu numarayla arayın: ${order.orderNumber}`} className="text-[11px] font-semibold text-blue-600 hover:underline">PayTR&apos;da aç ↗</a>
              )}
            </div>
            {(() => { const info = getPaymentInfo(order); return info ? (
              <p className={`mt-1.5 text-xs ${info.tone === 'error' ? 'text-red-600' : 'text-amber-700'}`}>{info.text}</p>
            ) : null })()}
            <p className="text-xs text-gray-500 mt-1">
              Sipariş Tarihi: {new Date(order.createdAt).toLocaleString('tr-TR')}
              {order.paymentMethod && <> · Ödeme: {order.paymentMethod === 'card' ? 'Kredi/Banka Kartı' : order.paymentMethod === 'bank_transfer_intl' ? 'Havale/EFT (yurt dışı)' : 'Havale/EFT (Türkiye)'}</>}
            </p>
            <ParasutPdfButton order={order} adminFetch={adminFetch} showMsg={showMsg} />
            <ParasutInvoiceControl
              order={order}
              adminFetch={adminFetch}
              showMsg={showMsg}
              onResult={onParasutResult}
            />
            {order.status === 'awaiting_transfer' && (
              <button
                onClick={async () => { if (await adminConfirm(`${order.orderNumber} siparişi için havale/EFT ödemesini hesabınızda gördünüz mü? Onaylarsanız sipariş "Hazırlanıyor" olur ve müşteriye SMS gider.`, { title: 'Havale/EFT Ödemesini Onayla', tone: 'default', confirmLabel: 'Ödeme Alındı' })) onUpdateStatus(order.id, 'paid') }}
                className="mt-2 px-3 py-1.5 bg-orange-600 hover:bg-orange-700 text-white rounded-lg text-xs font-semibold"
              >
                Ödeme Alındı
              </button>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-8 overflow-y-auto space-y-6 flex-1">
          {order.customerNote && (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl">
              <div className="text-xs font-semibold text-amber-800 mb-1">Müşteri Sipariş Açıklaması</div>
              <p className="text-sm text-amber-900 whitespace-pre-wrap break-words">{order.customerNote}</p>
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Müşteri Bilgileri */}
            <div className="bg-gray-50/80 rounded-2xl p-5 border border-gray-100 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 flex items-center gap-2">
                <User size={14} /> Müşteri &amp; Teslimat Bilgileri
              </h3>

              <div>
                <div className="font-semibold text-gray-900 text-base">{order.customerName || order.customer?.name || 'Misafir Müşteri'}</div>
                <div className="text-xs text-gray-500 mt-0.5">{order.customerEmail || order.customer?.email || '-'}</div>
              </div>

              {(order.customerPhone || order.customer?.phone) && (
                <div className="flex items-center justify-between pt-2 border-t border-gray-200/60">
                  <div className="text-sm font-mono text-gray-700 flex items-center gap-1.5">
                    <Phone size={14} className="text-gray-400" />
                    {order.customerPhone || order.customer?.phone}
                  </div>
                  <a
                    href={`https://wa.me/${(order.customerPhone || order.customer?.phone || '').replace(/[^0-9]/g, '')}?text=Merhaba%20${encodeURIComponent(order.customerName || '')},%20PN%20Parfüm%20siparişiniz%20hakkında%20bilgilendirme:`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium px-3 py-1.5 rounded-lg transition-colors shadow-sm"
                  >
                    <MessageCircle size={13} /> WhatsApp
                  </a>
                </div>
              )}

              <div className="pt-2 border-t border-gray-200/60">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-gray-400 font-medium flex items-center gap-1"><MapPin size={12} /> Teslimat Adresi</span>
                  <button
                    onClick={() => {
                      if (order.customerAddress) {
                        onCopyAddress(order.customerAddress)
                      }
                    }}
                    className="text-[11px] text-indigo-600 hover:underline flex items-center gap-1"
                  >
                    {copiedAddr ? <Check size={11} /> : <Copy size={11} />}
                    {copiedAddr ? 'Kopyalandı' : 'Adresi Kopyala'}
                  </button>
                </div>
                <p className="text-xs text-gray-800 bg-white p-3 rounded-xl border border-gray-200 leading-relaxed font-sans">
                  {order.customerAddress || 'Adres bilgisi girilmedi'}
                </p>
              </div>
            </div>

            {/* Kargo & Lojistik */}
            <div className="bg-gray-50/80 rounded-2xl p-5 border border-gray-100 flex flex-col justify-between">
              <div className="space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 flex items-center gap-2">
                  <Truck size={14} /> Kargo &amp; Lojistik Takip
                </h3>

                {order.cargoCompany ? (
                  <div className="bg-white p-4 rounded-xl border border-gray-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-gray-400 font-medium">Kargo Firması:</span>
                      <span className="font-bold text-gray-900 text-sm">{order.cargoCompany}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-gray-400 font-medium">Takip Numarası:</span>
                      <span className="font-mono font-bold text-indigo-600 text-sm">{order.trackingCode || 'Belirtilmedi'}</span>
                    </div>
                  </div>
                ) : (
                  <div className="bg-amber-50/70 border border-amber-200 p-4 rounded-xl text-xs text-amber-800">
                    Henüz kargo takip bilgisi girilmedi. Aşağıdaki butondan kargo firması ve takip kodu ekleyebilirsiniz.
                  </div>
                )}

                {order.combinedWithOrderId && (
                  <div className="bg-blue-50 border border-blue-200 p-3 rounded-xl text-xs text-blue-800">
                    <span className="font-semibold">Paydaş Kargo Kodu:</span> {order.combinedWithOrderId}
                  </div>
                )}
              </div>

              <div className="pt-4 mt-4 border-t border-gray-200/60">
                <button
                  onClick={() => onOpenShippingModal(order)}
                  className="w-full bg-purple-600 hover:bg-purple-700 text-white font-medium py-2.5 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors shadow-sm"
                >
                  <Truck size={15} /> {order.cargoCompany ? 'Kargo Bilgilerini Güncelle' : 'Kargoya Teslim Et & Takip Kodu Gir'}
                </button>

                {/* HepsiJET entegrasyonu */}
                {order.cargoCompany?.trim().toLowerCase() === 'hepsijet' && order.trackingCode ? (
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    <button onClick={() => onOpenHepsijetLabel(order)} className="bg-white border border-orange-300 text-orange-700 hover:bg-orange-50 font-medium py-2 rounded-xl text-[11px]">Etiket (PDF)</button>
                    <button onClick={() => onCheckHepsijetStatus(order)} className="bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 font-medium py-2 rounded-xl text-[11px]">Durum Sorgula</button>
                    <button onClick={() => onCancelHepsijet(order)} className="bg-white border border-red-300 text-red-600 hover:bg-red-50 font-medium py-2 rounded-xl text-[11px]">Gönderiyi İptal Et</button>
                  </div>
                ) : (
                  !['pending', 'awaiting_transfer', 'cancelled'].includes(order.status) && (
                    <button
                      onClick={() => onOpenHepsijet(order)}
                      className="mt-3 w-full bg-orange-500 hover:bg-orange-600 text-white font-medium py-2.5 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors"
                    >
                      <Truck size={15} /> HepsiJET&apos;e Gönder
                    </button>
                  )
                )}
              </div>
            </div>
          </div>

          {/* Sipariş İçeriği Tablosu */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-3 flex items-center gap-2">
              <Package size={14} /> Sipariş Edilen Parfümler &amp; Ürünler
            </h3>
            <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-200 text-gray-500 font-semibold">
                      <th className="px-4 py-3">Ürün Adı</th>
                      <th className="px-4 py-3">SKU</th>
                      <th className="px-4 py-3 text-center">Adet</th>
                      <th className="px-4 py-3 text-right">Birim Fiyat</th>
                      <th className="px-4 py-3 text-right">Toplam</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {Array.isArray(order.items) && order.items.length > 0 ? (
                      order.items.map((it: any, idx: number) => (
                        <tr key={idx} className="hover:bg-gray-50/50">
                          <td className="px-4 py-3 font-medium text-gray-900">{it.name || 'Özel Harman Parfüm'}</td>
                          <td className="px-4 py-3 font-mono text-gray-500">PN {it.sku}</td>
                          <td className="px-4 py-3 text-center font-bold">{it.quantity || 1}</td>
                          <td className="px-4 py-3 text-right text-gray-600">{it.price} TL</td>
                          <td className="px-4 py-3 text-right font-semibold text-gray-900">{(it.price || 0) * (it.quantity || 1)} TL</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="p-4 text-center text-gray-400">Ürün detayı bulunamadı</td>
                      </tr>
                    )}
                  </tbody>
                  <tfoot className="bg-gray-50/50 border-t border-gray-200">
                    <tr>
                      <td colSpan={4} className="px-4 py-2.5 text-right font-medium text-gray-600">Toplam Sipariş Tutarı:</td>
                      <td className="px-4 py-2.5 text-right font-bold text-gray-900 text-sm">{order.totalAmount} TL</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-8 py-5 border-t border-gray-100 bg-gray-50/80 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-gray-500 font-medium">Hızlı Durum Değiştir:</div>
          <div className="flex flex-wrap items-center gap-2">
            {order.status !== 'paid' && (
              <button
                onClick={() => onUpdateStatus(order.id, 'paid')}
                disabled={savingId === `order_${order.id}`}
                className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-colors shadow-sm flex items-center gap-1.5"
              >
                <Settings size={14} /> İşleme Al (Hazırlanıyor)
              </button>
            )}

            {order.status !== 'delivered' && (
              <button
                onClick={() => onUpdateStatus(order.id, 'delivered')}
                disabled={savingId === `order_${order.id}`}
                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold transition-colors shadow-sm flex items-center gap-1.5"
              >
                <CheckCircle size={14} /> Teslim Edildi
              </button>
            )}

            {order.status !== 'cancelled' && (
              <button
                onClick={async () => {
                  if (await adminConfirm('Siparişi iptal etmek istediğinize emin misiniz?', { title: 'Siparişi İptal Et', confirmLabel: 'Evet, İptal Et' })) {
                    onUpdateStatus(order.id, 'cancelled')
                  }
                }}
                disabled={savingId === `order_${order.id}`}
                className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-semibold transition-colors"
              >
                <XCircle size={14} /> Siparişi İptal Et
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
