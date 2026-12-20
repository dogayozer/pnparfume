'use client'

import { Eye, MessageCircle, Search, ShoppingCart, Users, X } from 'lucide-react'

interface CustomersTabProps {
  customers: any[]
  filteredCustomers: any[]
  customerCounts: {
    all: number
    influencer: number
    b2b_sampler: number
    dealer: number
    cart_full: number
  }
  customerSearch: string
  setCustomerSearch: (val: string) => void
  customerFilter: string
  setCustomerFilter: (val: string) => void
  savingId: string | null
  getPartnerBadge: (partnerType: string) => React.ReactNode
  onToggleDealer: (customer: any) => void
  onChangeDealerTier: (customer: any, tier: string) => void
  onOpenCustomerDetail: (customer: any) => void
}

export default function CustomersTab({
  customers,
  filteredCustomers,
  customerCounts,
  customerSearch,
  setCustomerSearch,
  customerFilter,
  setCustomerFilter,
  savingId,
  getPartnerBadge,
  onToggleDealer,
  onChangeDealerTier,
  onOpenCustomerDetail,
}: CustomersTabProps) {
  return (
    <div className="space-y-6">
      {/* Filter & Search Bar */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="İsim, E-posta, Telefon, Davet Kodu ara..."
              value={customerSearch}
              onChange={e => setCustomerSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            {customerSearch && (
              <button onClick={() => setCustomerSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                <X size={14} />
              </button>
            )}
          </div>

          <div className="text-xs text-gray-500">
            Toplam <span className="font-semibold text-gray-900">{filteredCustomers.length}</span> üye listeleniyor
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-gray-100">
          {[
            { key: 'all', label: 'Tüm Üyeler', count: customerCounts.all },
            { key: 'influencer', label: '🌟 Influencer Elçiler', count: customerCounts.influencer },
            { key: 'b2b_sampler', label: '📦 B2B Sampler', count: customerCounts.b2b_sampler },
            { key: 'dealer', label: '🏪 Bayiler', count: customerCounts.dealer },
            { key: 'cart_full', label: '🛒 Sepeti Dolu Olanlar', count: customerCounts.cart_full },
            { key: 'recent_login', label: '⚡ Son 24s Giriş Yapanlar', count: customers.filter(c => c.lastLogin && (Date.now() - new Date(c.lastLogin).getTime()) < 86400000).length },
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setCustomerFilter(tab.key)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors border flex items-center gap-1.5 ${
                customerFilter === tab.key
                  ? 'bg-gray-900 text-white border-gray-900 shadow-sm'
                  : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
              }`}
            >
              {tab.label}
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${customerFilter === tab.key ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-700'}`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Customers Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/80 border-b border-gray-200 text-gray-500 text-xs font-semibold uppercase tracking-wider">
                <th className="px-6 py-4">Müşteri / Hesap Adı</th>
                <th className="px-6 py-4">Telefon</th>
                <th className="px-6 py-4">Üyelik Rolü</th>
                <th className="px-6 py-4 text-center">Bayi</th>
                <th className="px-6 py-4">Son Giriş Tarihi</th>
                <th className="px-6 py-4">Sepet Durumu</th>
                <th className="px-6 py-4">Cüzdan / Elçi Bakiyesi</th>
                <th className="px-6 py-4">Kayıt Tarihi</th>
                <th className="px-6 py-4 text-right sticky right-0 bg-gray-50 shadow-[-8px_0_8px_-8px_rgba(0,0,0,0.12)]">İşlemler</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-12 text-center text-gray-400">
                    <Users size={36} className="mx-auto mb-2 opacity-40" />
                    Bu filtreye uygun üye bulunamadı.
                  </td>
                </tr>
              ) : (
                filteredCustomers.map(c => {
                  const cartItems = Array.isArray(c.cart) ? c.cart : []
                  const cartCount = cartItems.reduce((s: number, it: any) => s + (it.quantity || 1), 0)
                  const cartTotal = cartItems.reduce((s: number, it: any) => s + ((it.price || 0) * (it.quantity || 1)), 0)

                  return (
                    <tr key={c.id} className="hover:bg-gray-50/70 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-semibold text-gray-900">{c.name || 'İsimsiz Üye'}</div>
                        <div className="text-xs text-gray-500 font-mono">{c.email}</div>
                      </td>

                      <td className="px-6 py-4">
                        {c.phone ? (
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs text-gray-700">{c.phone}</span>
                            <a
                              href={`https://wa.me/${c.phone.replace(/[^0-9]/g, '')}?text=Merhaba%20${encodeURIComponent(c.name || '')},%20PN%20Parfüm'den%20ulaşıyoruz.`}
                              target="_blank"
                              rel="noreferrer"
                              className="text-emerald-600 hover:text-emerald-700"
                              title="WhatsApp Mesajı Gönder"
                            >
                              <MessageCircle size={15} />
                            </a>
                          </div>
                        ) : (
                          <span className="text-gray-400 text-xs">-</span>
                        )}
                      </td>

                      <td className="px-6 py-4">
                        {getPartnerBadge(c.partner_type)}
                        {c.referral_code && (
                          <div className="text-[10px] font-mono text-gray-400 mt-0.5">Kod: {c.referral_code}</div>
                        )}
                      </td>

                      <td className="px-6 py-4 text-center">
                        <div className="flex flex-col items-center gap-1">
                          <input
                            type="checkbox"
                            checked={!!c.is_dealer}
                            disabled={savingId === `dealer_${c.id}`}
                            onChange={() => onToggleDealer(c)}
                            title={c.is_dealer ? 'Bayi statüsünü kaldır' : 'Bayi statüsü ver (Dijital Bayilik)'}
                            className="w-4 h-4 accent-indigo-600 cursor-pointer disabled:opacity-40"
                          />
                          {c.is_dealer && (
                            <select
                              value={c.dealer_tier || 'tier3_sales_point'}
                              disabled={savingId === `dealer_${c.id}`}
                              onChange={e => onChangeDealerTier(c, e.target.value)}
                              className="text-[10px] font-semibold bg-indigo-50 text-indigo-800 border border-indigo-200 rounded-md px-1.5 py-0.5 cursor-pointer"
                            >
                              <option value="tier1_store">Pien Mağaza</option>
                              <option value="tier2_digital">Satış Noktası</option>
                              <option value="tier3_sales_point">Dijital Bayilik</option>
                            </select>
                          )}
                        </div>
                      </td>

                      <td className="px-6 py-4 text-xs text-gray-600">
                        {c.lastLogin ? (
                          <div>
                            <div className="font-medium text-gray-800">
                              {new Date(c.lastLogin).toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                            </div>
                            <div className="text-[10px] text-gray-400">
                              {new Date(c.lastLogin).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                            </div>
                          </div>
                        ) : (
                          <span className="text-gray-400 text-[11px] italic">Giriş Kaydı Yok</span>
                        )}
                      </td>

                      <td className="px-6 py-4 text-xs">
                        {cartCount > 0 ? (
                          <span className="inline-flex items-center gap-1.5 bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-1 rounded-full text-xs font-semibold">
                            <ShoppingCart size={12} className="text-amber-600" />
                            {cartCount} Ürün ({cartTotal} TL)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-gray-400 text-xs">
                            <ShoppingCart size={12} className="opacity-40" /> Boş
                          </span>
                        )}
                      </td>

                      <td className="px-6 py-4">
                        <span className="font-bold text-emerald-600 text-sm">{c.wallet_balance} TL</span>
                        {c.earned_samples > 0 && (
                          <div className="text-[11px] text-purple-600 font-medium">({c.earned_samples} Tester Kotası)</div>
                        )}
                      </td>

                      <td className="px-6 py-4 text-xs text-gray-500 whitespace-nowrap">
                        {new Date(c.createdAt).toLocaleDateString('tr-TR')}
                      </td>

                      <td className="px-6 py-4 text-right whitespace-nowrap sticky right-0 bg-white shadow-[-8px_0_8px_-8px_rgba(0,0,0,0.12)]">
                        <button
                          onClick={() => onOpenCustomerDetail(c)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-xs font-medium transition-colors shadow-sm"
                        >
                          <Eye size={14} /> Detay
                        </button>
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
