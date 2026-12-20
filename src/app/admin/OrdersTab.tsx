'use client'

import {
  Check, Download, Eye, FileText, Package, Printer, RefreshCw, Search,
  ShoppingBag, Trash2, Truck, X,
} from 'lucide-react'
import { productLabel } from '@/lib/collections'
import { ParasutPdfButton, parasutBadge } from './ParasutPanel'
import { toMarketplaceLabelOrder, type TOrder } from './TrendyolOrdersTab'
import { adminConfirm } from './ConfirmDialog'

interface OrdersTabProps {
  orderSearch: string
  setOrderSearch: (val: string) => void
  showMarketplaceInOrders: boolean
  setShowMarketplaceInOrders: React.Dispatch<React.SetStateAction<boolean>>
  marketplaceShippingFilter: 'unshipped' | 'shipped' | 'all'
  setMarketplaceShippingFilter: (val: 'unshipped' | 'shipped' | 'all') => void
  syncingTrendyolOrders: boolean
  onSyncTrendyolFromOrders: () => void
  paytrUrl: string
  filteredOrders: any[]
  orderCounts: Record<string, number>
  orderStatusFilter: string
  setOrderStatusFilter: (val: string) => void
  trendyolBusyId: string | null
  savingId: string | null
  getStatusBadge: (status: string) => React.ReactNode
  getPaytrBadge: (order: any) => React.ReactNode
  getPaymentInfo: (order: any) => { tone: string; text: string } | null
  onTrendyolProcess: (t: TOrder) => void
  onTrendyolPdf: (t: TOrder) => void
  onTrendyolInvoice: (t: TOrder) => void
  onSetLabelPickerTarget: (target: { title: string; order: any }) => void
  onSelectTrendyolOrder: (t: TOrder) => void
  onUpdateOrderStatus: (orderId: string, status: string) => void
  onOpenShippingModal: (order: any) => void
  onSelectOrder: (order: any) => void
  onOpenWebLabelPicker: (order: any) => void
  onOpenHepsijetLabel: (order: any) => void
  onDeleteOrder: (order: any) => void
  adminFetch: (url: string, init?: RequestInit) => Promise<Response>
  showMsg: (type: 'success' | 'error', text: string) => void
}

export default function OrdersTab({
  orderSearch,
  setOrderSearch,
  showMarketplaceInOrders,
  setShowMarketplaceInOrders,
  marketplaceShippingFilter,
  setMarketplaceShippingFilter,
  syncingTrendyolOrders,
  onSyncTrendyolFromOrders,
  paytrUrl,
  filteredOrders,
  orderCounts,
  orderStatusFilter,
  setOrderStatusFilter,
  trendyolBusyId,
  savingId,
  getStatusBadge,
  getPaytrBadge,
  getPaymentInfo,
  onTrendyolProcess,
  onTrendyolPdf,
  onTrendyolInvoice,
  onSetLabelPickerTarget,
  onSelectTrendyolOrder,
  onUpdateOrderStatus,
  onOpenShippingModal,
  onSelectOrder,
  onOpenWebLabelPicker,
  onOpenHepsijetLabel,
  onDeleteOrder,
  adminFetch,
  showMsg,
}: OrdersTabProps) {
  return (
    <div className="space-y-6">
      {/* Status Filter Cards & Search */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
          {/* Search Bar */}
          <div className="relative flex-1 max-w-md">
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Sipariş No, Müşteri Adı, Telefon, Takip No ara..."
              value={orderSearch}
              onChange={e => setOrderSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            {orderSearch && (
              <button onClick={() => setOrderSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                <X size={14} />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
            <button
              onClick={() => setShowMarketplaceInOrders(v => !v)}
              className={`px-3 py-1.5 rounded-lg border font-semibold transition-colors inline-flex items-center gap-1.5 ${showMarketplaceInOrders ? 'border-orange-300 bg-orange-50 text-orange-800' : 'border-gray-200 bg-gray-100 text-gray-600'}`}
              title="Ana sipariş listesinde pazaryeri siparişlerini göster veya gizle"
            >
              <ShoppingBag size={13} />
              Pazaryeri: {showMarketplaceInOrders ? 'Göster' : 'Gizli'}
            </button>
            <div className="inline-flex rounded-lg border border-gray-200 bg-gray-50 p-0.5">
              {[
                { k: 'unshipped' as const, l: 'Kargolanmayanlar' },
                { k: 'shipped' as const, l: 'Kargolananlar' },
                { k: 'all' as const, l: 'Tümü' },
              ].map(opt => (
                <button
                  key={opt.k}
                  onClick={() => setMarketplaceShippingFilter(opt.k)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${marketplaceShippingFilter === opt.k ? 'bg-gray-900 text-white' : 'text-gray-600 hover:text-gray-900'}`}
                >
                  {opt.l}
                </button>
              ))}
            </div>
            <button
              onClick={onSyncTrendyolFromOrders}
              disabled={syncingTrendyolOrders}
              className="px-3 py-1.5 rounded-lg border border-orange-200 bg-orange-50 text-orange-700 font-semibold hover:bg-orange-100 disabled:opacity-50 inline-flex items-center gap-1.5"
              title="Son 7 günün Trendyol siparişlerini API'den çek"
            >
              <RefreshCw size={13} className={syncingTrendyolOrders ? 'animate-spin' : ''} />
              {syncingTrendyolOrders ? 'Trendyol Çekiliyor...' : "Trendyol'dan Çek"}
            </button>
            <a href={paytrUrl} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-blue-700 font-semibold hover:bg-blue-100">PayTR Mağaza Paneli ↗</a>
            <span>Toplam <span className="font-semibold text-gray-900">{filteredOrders.length}</span> sipariş listeleniyor</span>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-gray-100">
          {[
            { key: 'all', label: 'Tüm Siparişler', count: orderCounts.all },
            { key: 'trendyol', label: 'Pazaryeri', count: orderCounts.trendyol, color: 'text-orange-700 bg-orange-50 border-orange-200' },
            { key: 'paid', label: 'Hazırlanıyor / İşlemde', count: orderCounts.paid, color: 'text-blue-700 bg-blue-50 border-blue-200' },
            { key: 'shipped', label: 'Kargoda', count: orderCounts.shipped, color: 'text-purple-700 bg-purple-50 border-purple-200' },
            { key: 'awaiting_transfer', label: 'Havale Bekliyor', count: orderCounts.awaiting_transfer, color: 'text-orange-700 bg-orange-50 border-orange-200' },
            { key: 'pending', label: 'Ödeme Bekliyor', count: orderCounts.pending, color: 'text-amber-700 bg-amber-50 border-amber-200' },
            { key: 'delivered', label: 'Teslim Edildi', count: orderCounts.delivered, color: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
            { key: 'cancelled', label: 'İptal', count: orderCounts.cancelled, color: 'text-rose-700 bg-rose-50 border-rose-200' },
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setOrderStatusFilter(tab.key)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors border flex items-center gap-1.5 ${
                orderStatusFilter === tab.key
                  ? 'bg-gray-900 text-white border-gray-900 shadow-sm'
                  : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
              }`}
            >
              {tab.label}
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${orderStatusFilter === tab.key ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-700'}`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/80 border-b border-gray-200 text-gray-500 text-xs font-semibold uppercase tracking-wider">
                <th className="px-6 py-4">Sipariş No</th>
                <th className="px-6 py-4">Müşteri</th>
                <th className="px-6 py-4">Ürünler</th>
                <th className="px-6 py-4">Tutar</th>
                <th className="px-6 py-4">Durum</th>
                <th className="px-6 py-4 min-w-[220px]">Kargo Bilgisi / Takip No</th>
                <th className="px-6 py-4">Tarih</th>
                <th className="px-6 py-4 text-right sticky right-0 bg-gray-50 shadow-[-8px_0_8px_-8px_rgba(0,0,0,0.12)]">İşlemler</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-12 text-center text-gray-400">
                    <Package size={36} className="mx-auto mb-2 opacity-40" />
                    Bu filtreye uygun sipariş bulunamadı.
                  </td>
                </tr>
              ) : (
                filteredOrders.map(u => {
                  if (u.channel === 'trendyol') {
                    const t = u.tr
                    const lines = Array.isArray(t.lines) ? (t.lines as { productName?: string; barcode?: string; quantity?: number }[]) : []
                    const itemCount = lines.reduce((sum, it) => sum + (it.quantity || 1), 0)
                    const tInvoiceBadge = (() => {
                      let label: string, cls: string
                      if (t.parasutIssuedAt) { label = `Kesildi${t.parasutInvoiceNo ? ` · ${t.parasutInvoiceNo}` : ''}`; cls = 'bg-emerald-100 text-emerald-800 border-emerald-300' }
                      else if (t.parasutStatus === 'draft') { label = 'Taslak'; cls = 'bg-emerald-50 text-emerald-700 border-emerald-200' }
                      else if (t.parasutStatus === 'error') { label = 'Hata'; cls = 'bg-red-50 text-red-700 border-red-200' }
                      else if (t.parasutStatus === 'creating') { label = 'Açılıyor'; cls = 'bg-amber-50 text-amber-700 border-amber-200' }
                      else { label = 'Yok'; cls = 'bg-gray-100 text-gray-600 border-gray-200' }
                      return <span title={t.parasutError || undefined} className={`inline-flex items-center border px-2 py-0.5 rounded-full text-[10px] font-semibold ${cls}`}>Fatura: {label}</span>
                    })()
                    return (
                      <tr key={`tr_${t.id}`} className="hover:bg-orange-50/30 transition-colors bg-orange-50/10">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-orange-100 text-orange-800 border border-orange-200">
                              Trendyol
                            </span>
                            <span className="text-[10px] text-gray-500 font-medium">{t.store?.name}</span>
                          </div>
                          <div className="font-mono font-semibold text-gray-900 text-xs mt-1">{t.orderNumber || t.trendyolOrderId}</div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="font-medium text-gray-900">{t.customerName || '-'}</div>
                          <div className="text-xs text-gray-500">
                            {t.customerCity || '-'}{t.customerPhone ? ` · ${t.customerPhone}` : ''}{t.isCommercial ? ' · Kurumsal' : ''}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-xs font-medium text-gray-800">
                            {itemCount > 0 ? `${itemCount} Ürün` : 'Paket'}
                          </div>
                          <div className="text-[11px] text-gray-400 truncate max-w-[180px]" title={lines.map(l => `${l.quantity ?? 1}x ${l.productName || l.barcode || ''}`).join(', ')}>
                            {lines.map(l => `${l.quantity ?? 1}x ${l.productName || l.barcode || ''}`).join(', ') || '-'}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="font-semibold text-gray-900">{t.totalPrice.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} TL</span>
                        </td>
                        <td className="px-6 py-4">
                          {getStatusBadge(u.statusKey)}
                          <div className="mt-1 text-[10px] text-gray-500 font-medium">Trendyol: {t.status}</div>
                          <div className="mt-1.5">{tInvoiceBadge}</div>
                        </td>
                        <td className="px-6 py-4 text-xs min-w-[220px] whitespace-nowrap">
                          {t.cargoProviderName ? (
                            <div>
                              <span className="font-medium text-gray-800">{t.cargoProviderName}</span>
                              <div className="font-mono text-[11px] text-gray-500 select-all" title="Takip kodunu seçmek için tıklayın">{t.shipmentTrackingNo || 'Takip No Yok'}</div>
                            </div>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-xs text-gray-500 whitespace-nowrap">
                          {t.orderDate ? new Date(t.orderDate).toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-'}
                        </td>
                        <td className="px-6 py-4 text-right whitespace-nowrap sticky right-0 bg-white shadow-[-8px_0_8px_-8px_rgba(0,0,0,0.12)]">
                          <div className="flex items-center justify-end gap-1.5">
                            {t.status === 'Created' && (
                              <button
                                disabled={trendyolBusyId === t.id}
                                onClick={() => onTrendyolProcess(t)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold disabled:opacity-50"
                                title="Trendyol'da siparişi işleme al (Picking)"
                              >
                                <Check size={12} /> İşleme Al
                              </button>
                            )}
                            {t.parasutIssuedAt ? (
                              <button
                                disabled={trendyolBusyId === t.id}
                                onClick={() => onTrendyolPdf(t)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold disabled:opacity-50"
                                title="Fatura PDF İndir"
                              >
                                <Download size={12} /> PDF
                              </button>
                            ) : t.parasutStatus === 'draft' ? null : (
                              <button
                                disabled={trendyolBusyId === t.id || t.parasutStatus === 'creating' || t.status === 'Cancelled'}
                                onClick={() => onTrendyolInvoice(t)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold disabled:opacity-50"
                                title="Paraşüt Muhasebe Entegrasyonuna Taslak Fatura Gönder"
                              >
                                <FileText size={12} /> {t.parasutStatus === 'error' ? 'Yeniden dene' : "Paraşüt'e fatura"}
                              </button>
                            )}
                            <button
                              onClick={() => onSetLabelPickerTarget({ title: t.orderNumber || t.trendyolOrderId, order: toMarketplaceLabelOrder(t) })}
                              className="p-1.5 bg-gray-800 hover:bg-gray-900 text-white rounded-lg transition-colors"
                              title="10x10 cm Etiket Tasarımı Seç & Bas"
                            >
                              <Printer size={15} />
                            </button>
                            <button
                              onClick={() => onSelectTrendyolOrder(t)}
                              className="p-1.5 text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors border border-gray-200"
                              title="Trendyol Sipariş Detayı"
                            >
                              <Eye size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  }

                  const o = u.web
                  const customerDisplayName = o.customerName || o.customer?.name || 'Misafir Müşteri'
                  const customerPhone = o.customerPhone || o.customer?.phone || ''
                  const itemsList = Array.isArray(o.items) ? o.items : []
                  const itemCount = itemsList.reduce((sum: number, it: any) => sum + (it.quantity || 1), 0)

                  return (
                    <tr key={o.id} className="hover:bg-gray-50/70 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-mono font-semibold text-gray-900 text-xs">{o.orderNumber}</div>
                        {o.combinedWithOrderId && (
                          <span className="inline-block mt-1 bg-blue-50 text-blue-700 text-[10px] px-1.5 py-0.5 rounded border border-blue-200">
                            Arkadaş Kargosu: {o.combinedWithOrderId}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-medium text-gray-900">{customerDisplayName}</div>
                        <div className="text-xs text-gray-500">{customerPhone || o.customerEmail || o.customer?.email || '-'}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-xs font-medium text-gray-800">
                          {itemCount > 0 ? `${itemCount} Parfüm` : 'Özel Sipariş'}
                        </div>
                        <div className="text-[11px] text-gray-400 truncate max-w-[180px]">
                          {itemsList.map((it: any) => `${it.quantity || 1}x ${productLabel(it.sku)}`).join(', ')}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-semibold text-gray-900">{Number(o.totalAmount || 0).toLocaleString('tr-TR')} TL</span>
                        {o.discountApplied && o.discountApplied > 0 ? (
                          <div className="text-[10px] text-emerald-600">(-{Number(o.discountApplied).toLocaleString('tr-TR')} TL İndirim)</div>
                        ) : null}
                      </td>
                      <td className="px-6 py-4">
                        {getStatusBadge(o.status)}
                        {getPaytrBadge(o) && <div className="mt-1.5">{getPaytrBadge(o)}</div>}
                        {parasutBadge(o) && <div className="mt-1.5">{parasutBadge(o)}</div>}
                        {o.customerNote && <div className="mt-1.5 text-[11px] font-semibold text-amber-700" title={o.customerNote}>📝 Müşteri notu var</div>}
                        {(() => { const info = getPaymentInfo(o); return info ? (
                          <div className={`mt-1.5 max-w-[220px] text-[11px] leading-snug ${info.tone === 'error' ? 'text-red-600' : 'text-amber-700'}`}>{info.text}</div>
                        ) : null })()}
                      </td>
                      <td className="px-6 py-4 text-xs min-w-[220px] whitespace-nowrap">
                        {o.cargoCompany ? (
                          <div>
                            <span className="font-medium text-gray-800">{o.cargoCompany}</span>
                            <div className="font-mono text-[11px] text-gray-500 select-all" title="Takip kodunu seçmek için tıklayın">{o.trackingCode || 'Takip No Yok'}</div>
                          </div>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-xs text-gray-500 whitespace-nowrap">
                        {new Date(o.createdAt).toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="px-6 py-4 text-right whitespace-nowrap sticky right-0 bg-white shadow-[-8px_0_8px_-8px_rgba(0,0,0,0.12)]">
                        <div className="flex items-center justify-end gap-1.5">
                          {o.status === 'awaiting_transfer' && (
                            <button
                              onClick={async () => { if (await adminConfirm(`${o.orderNumber} siparişi için havale/EFT ödemesini hesabınızda gördünüz mü? Onaylarsanız sipariş "Hazırlanıyor" olur ve müşteriye SMS gider.`, { title: 'Havale/EFT Ödemesini Onayla', tone: 'default', confirmLabel: 'Ödeme Alındı' })) onUpdateOrderStatus(o.id, 'paid') }}
                              disabled={savingId === `order_${o.id}`}
                              className="px-2.5 py-1.5 bg-orange-600 hover:bg-orange-700 text-white rounded-lg text-xs font-medium transition-colors shadow-sm"
                              title="Havale geldi, ödemeyi onayla"
                            >
                              Ödeme Alındı
                            </button>
                          )}
                          {o.status === 'pending' && (
                            <button
                              onClick={() => onUpdateOrderStatus(o.id, 'paid')}
                              disabled={savingId === `order_${o.id}`}
                              className="px-2.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-medium transition-colors shadow-sm"
                              title="İşleme Al (Hazırlanıyor)"
                            >
                              İşleme Al
                            </button>
                          )}
                          {(o.status === 'paid' || o.status === 'pending') && (
                            <button
                              onClick={() => onOpenShippingModal(o)}
                              className="px-2.5 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-medium transition-colors shadow-sm flex items-center gap-1"
                              title="Kargoya Ver"
                            >
                              <Truck size={13} /> Kargola
                            </button>
                          )}
                          {o.status === 'shipped' && (
                            <button
                              onClick={() => onUpdateOrderStatus(o.id, 'delivered')}
                              disabled={savingId === `order_${o.id}`}
                              className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-medium transition-colors shadow-sm flex items-center gap-1"
                              title="Teslim Edildi Olarak İşaretle"
                            >
                              <Check size={13} /> Teslim Et
                            </button>
                          )}
                          <button
                            onClick={() => onSelectOrder(o)}
                            className="p-1.5 text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors border border-gray-200"
                            title="Sipariş Detayı"
                          >
                            <Eye size={16} />
                          </button>
                          <button
                            onClick={() => onOpenWebLabelPicker(o)}
                            className="p-1.5 bg-gray-800 hover:bg-gray-900 text-white rounded-lg transition-colors"
                            title="10x10 cm Etiket Tasarımı Seç & Bas"
                          >
                            <Printer size={15} />
                          </button>
                          <ParasutPdfButton order={o} adminFetch={adminFetch} showMsg={showMsg} compact />
                          {o.cargoCompany?.trim().toLowerCase() === 'hepsijet' && o.trackingCode && (
                            <button
                              onClick={() => onOpenHepsijetLabel(o)}
                              className="p-1.5 text-gray-500 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition-colors border border-gray-200"
                              title="HepsiJET Etiketi Yazdır"
                            >
                              <Printer size={16} />
                            </button>
                          )}
                          <button
                            onClick={() => onDeleteOrder(o)}
                            disabled={savingId === `del_order_${o.id}`}
                            className="p-1.5 text-gray-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors border border-gray-200 disabled:opacity-40"
                            title="Siparişi Sil"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
