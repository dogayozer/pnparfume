'use client'

import {
  Award, Check, Copy, MapPin, MessageCircle, Package, Save,
  ShoppingCart, Tag, User, X,
} from 'lucide-react'

interface CustomerDetailModalProps {
  customer: any
  activeTab: 'profile' | 'partner' | 'cart' | 'history'
  setActiveTab: (tab: 'profile' | 'partner' | 'cart' | 'history') => void
  editCustomerData: {
    partner_type: string
    wallet_balance: number
    earned_samples: number
    phone: string
    name: string
    address: string
    profession: string
  }
  setEditCustomerData: (next: {
    partner_type: string
    wallet_balance: number
    earned_samples: number
    phone: string
    name: string
    address: string
    profession: string
  }) => void
  copiedAddr: boolean
  savingId: string | null
  getPartnerBadge: (partnerType: string) => React.ReactNode
  getStatusBadge: (status: string) => React.ReactNode
  onClose: () => void
  onCopyAddress: (addr: string) => void
  onUpdateCustomer: (e: React.FormEvent) => void
}

export default function CustomerDetailModal({
  customer,
  activeTab,
  setActiveTab,
  editCustomerData,
  setEditCustomerData,
  copiedAddr,
  savingId,
  getPartnerBadge,
  getStatusBadge,
  onClose,
  onCopyAddress,
  onUpdateCustomer,
}: CustomerDetailModalProps) {
  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[92vh] overflow-hidden shadow-2xl flex flex-col animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="px-8 py-6 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white font-bold text-lg flex items-center justify-center shadow-md">
              {(customer.name || customer.email).charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h2 className="text-xl font-bold text-gray-900">{customer.name || 'İsimsiz Üye'}</h2>
                {getPartnerBadge(customer.partner_type)}
              </div>
              <p className="text-xs text-gray-500 mt-0.5 font-mono">{customer.email}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Modal Sub-tabs */}
        <div className="flex border-b border-gray-100 px-8 bg-gray-50/30">
          <button
            onClick={() => setActiveTab('profile')}
            className={`py-3 px-4 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 ${activeTab === 'profile' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
          >
            <User size={14} /> Profil &amp; Demografi
          </button>
          <button
            onClick={() => setActiveTab('partner')}
            className={`py-3 px-4 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 ${activeTab === 'partner' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
          >
            <Award size={14} /> Elçilik, Rol &amp; Cüzdan
          </button>
          <button
            onClick={() => setActiveTab('cart')}
            className={`py-3 px-4 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 ${activeTab === 'cart' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
          >
            <ShoppingCart size={14} /> Canlı Sepet
            {Array.isArray(customer.cart) && customer.cart.length > 0 && (
              <span className="bg-amber-500 text-white text-[10px] px-1.5 py-0.2 rounded-full font-bold">{customer.cart.length}</span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`py-3 px-4 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 ${activeTab === 'history' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
          >
            <Package size={14} /> Siparişler &amp; Kuponlar
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-8 overflow-y-auto space-y-6 flex-1">
          {/* TAB 1: Profil & Demografi */}
          {activeTab === 'profile' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100">
                  <span className="text-xs text-gray-400 font-medium block mb-1">Hesap Adı Soyadı</span>
                  <span className="font-semibold text-gray-900 text-sm">{customer.name || 'Belirtilmedi'}</span>
                </div>

                <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100">
                  <span className="text-xs text-gray-400 font-medium block mb-1">E-posta Adresi</span>
                  <span className="font-mono text-gray-900 text-sm">{customer.email}</span>
                </div>

                <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100 flex items-center justify-between">
                  <div>
                    <span className="text-xs text-gray-400 font-medium block mb-1">Telefon Numarası</span>
                    <span className="font-mono text-gray-900 text-sm">{customer.phone || 'Belirtilmedi'}</span>
                  </div>
                  {customer.phone && (
                    <a
                      href={`https://wa.me/${customer.phone.replace(/[^0-9]/g, '')}?text=Merhaba%20${encodeURIComponent(customer.name || '')},%20PN%20Parfüm'den%20ulaşıyoruz.`}
                      target="_blank"
                      rel="noreferrer"
                      className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium px-3 py-1.5 rounded-lg flex items-center gap-1 shadow-sm"
                    >
                      <MessageCircle size={13} /> WhatsApp
                    </a>
                  )}
                </div>

                <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100">
                  <span className="text-xs text-gray-400 font-medium block mb-1">Meslek / Sektör</span>
                  <span className="font-medium text-gray-900 text-sm">{customer.profession || 'Belirtilmedi'}</span>
                </div>

                <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100">
                  <span className="text-xs text-gray-400 font-medium block mb-1">Doğum Tarihi / Yılı</span>
                  <span className="font-medium text-gray-900 text-sm">{customer.birth_date || customer.birth_year || 'Belirtilmedi'}</span>
                </div>

                <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100">
                  <span className="text-xs text-gray-400 font-medium block mb-1">Sisteme Son Giriş</span>
                  <span className="font-semibold text-indigo-700 text-sm">
                    {customer.lastLogin ? new Date(customer.lastLogin).toLocaleString('tr-TR') : 'Giriş Kaydı Yok'}
                  </span>
                </div>
              </div>

              {/* Teslimat Adresi */}
              <div className="bg-gray-50 p-5 rounded-2xl border border-gray-100">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
                    <MapPin size={13} /> Kayıtlı Teslimat Adresi
                  </span>
                  {customer.address && (
                    <button
                      onClick={() => onCopyAddress(customer.address || '')}
                      className="text-[11px] text-indigo-600 hover:underline flex items-center gap-1"
                    >
                      {copiedAddr ? <Check size={11} /> : <Copy size={11} />}
                      {copiedAddr ? 'Kopyalandı' : 'Kopyala'}
                    </button>
                  )}
                </div>
                <p className="text-sm text-gray-800 bg-white p-4 rounded-xl border border-gray-200 leading-relaxed font-sans">
                  {customer.address || 'Kullanıcının kayıtlı adresi bulunmuyor.'}
                </p>
              </div>
            </div>
          )}

          {/* TAB 2: Elçilik & Cüzdan Yönetimi (Form) */}
          {activeTab === 'partner' && (
            <form onSubmit={onUpdateCustomer} className="space-y-6">
              <div className="bg-amber-50/60 border border-amber-200 p-4 rounded-2xl text-xs text-amber-900 flex items-start gap-3">
                <Award className="text-amber-600 flex-shrink-0 mt-0.5" size={18} />
                <div>
                  <span className="font-bold">Elçilik &amp; İş Ortaklığı Paneli</span>
                  <p className="mt-0.5 text-amber-800">
                    Buradan kullanıcıya influencer veya B2B ortağı rolü atayabilir, cüzdanına satış komisyonu yükleyebilir veya tester kotasını güncelleyebilirsiniz.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">Üyelik Rolü</label>
                  <select
                    value={editCustomerData.partner_type}
                    onChange={e => setEditCustomerData({ ...editCustomerData, partner_type: e.target.value })}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                  >
                    <option value="retail">Bireysel Müşteri (Retail)</option>
                    <option value="influencer">🌟 Influencer / Marka Elçisi</option>
                    <option value="b2b_sampler">📦 B2B Sampler / İş Ortağı</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">Özel Davet / Elçi Kodu</label>
                  <div className="w-full bg-gray-100 border border-gray-200 rounded-xl p-3 text-sm font-mono text-gray-700">
                    {customer.referral_code || 'Sistem tarafından henüz kod üretilmedi'}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">Kimin Referansıyla Üye Oldu</label>
                  <div className="w-full bg-gray-100 border border-gray-200 rounded-xl p-3 text-sm font-mono text-gray-700">
                    {customer.referredByCode || '— Doğrudan üye oldu —'}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">Cüzdan Bakiyesi (TL)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editCustomerData.wallet_balance}
                    onChange={e => setEditCustomerData({ ...editCustomerData, wallet_balance: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 text-sm font-semibold text-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">Hak Edilen Tester Kotası (Adet)</label>
                  <input
                    type="number"
                    value={editCustomerData.earned_samples}
                    onChange={e => setEditCustomerData({ ...editCustomerData, earned_samples: parseInt(e.target.value) || 0 })}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 text-sm font-semibold text-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 flex justify-end">
                <button
                  type="submit"
                  disabled={savingId === 'save_customer'}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium px-6 py-2.5 rounded-xl text-sm transition-colors shadow-sm disabled:opacity-50 flex items-center gap-2"
                >
                  <Save size={16} /> {savingId === 'save_customer' ? 'Kaydediliyor...' : 'Değişiklikleri Kaydet'}
                </button>
              </div>
            </form>
          )}

          {/* TAB 3: Canlı Sepet Analizi (Terk Edilmiş Sepet) */}
          {activeTab === 'cart' && (
            <div className="space-y-6">
              {Array.isArray(customer.cart) && customer.cart.length > 0 ? (
                <>
                  <div className="bg-emerald-50/70 border border-emerald-200 p-4 rounded-2xl flex items-center justify-between">
                    <div>
                      <div className="font-bold text-emerald-900 text-sm flex items-center gap-2">
                        <ShoppingCart size={16} /> Sepet Dolu ({customer.cart.length} Farklı Ürün)
                      </div>
                      <p className="text-xs text-emerald-700 mt-0.5">
                        Müşteri bu ürünleri sepetine ekledi ancak henüz satın almayı tamamlamadı.
                      </p>
                    </div>

                    {customer.phone && (
                      <a
                        href={`https://wa.me/${customer.phone.replace(/[^0-9]/g, '')}?text=Merhaba%20${encodeURIComponent(customer.name || '')},%20PN%20Parfüm%20sepetinizdeki%20ürünleriniz%20için%20özel%20ayrıcalıklar%20sizi%20bekliyor!`}
                        target="_blank"
                        rel="noreferrer"
                        className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-4 py-2 rounded-xl flex items-center gap-1.5 shadow-sm"
                      >
                        <MessageCircle size={14} /> Sepet Hatırlatması Gönder
                      </a>
                    )}
                  </div>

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
                          {customer.cart.map((it: any, idx: number) => (
                            <tr key={idx} className="hover:bg-gray-50/50">
                              <td className="px-4 py-3 font-medium text-gray-900">{it.name || 'Özel Harman Parfüm'}</td>
                              <td className="px-4 py-3 font-mono text-gray-500">PN {it.sku}</td>
                              <td className="px-4 py-3 text-center font-bold">{it.quantity || 1}</td>
                              <td className="px-4 py-3 text-right text-gray-600">{it.price} TL</td>
                              <td className="px-4 py-3 text-right font-semibold text-gray-900">{(it.price || 0) * (it.quantity || 1)} TL</td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot className="bg-gray-50/50 border-t border-gray-200">
                          <tr>
                            <td colSpan={4} className="px-4 py-3 text-right font-medium text-gray-600">Sepet Toplam Tutarı:</td>
                            <td className="px-4 py-3 text-right font-bold text-gray-900 text-sm">
                              {customer.cart.reduce((sum: number, it: any) => sum + ((it.price || 0) * (it.quantity || 1)), 0)} TL
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>
                </>
              ) : (
                <div className="bg-gray-50 rounded-2xl p-12 text-center text-gray-400 border border-dashed border-gray-200">
                  <ShoppingCart size={40} className="mx-auto mb-2 opacity-30" />
                  <p className="text-sm font-medium text-gray-600">Müşterinin sepeti şu anda boş</p>
                  <p className="text-xs text-gray-400 mt-1">Kullanıcı sepete ürün eklediğinde burada canlı olarak listelenecektir.</p>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: Siparişler & Kuponlar */}
          {activeTab === 'history' && (
            <div className="space-y-6">
              {/* Sipariş Geçmişi */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-3 flex items-center gap-1.5">
                  <Package size={14} /> Geçmiş Siparişleri ({customer.orders?.length || 0})
                </h4>
                {Array.isArray(customer.orders) && customer.orders.length > 0 ? (
                  <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="bg-gray-50 border-b border-gray-200 text-gray-500 font-semibold">
                            <th className="px-4 py-3">Sipariş No</th>
                            <th className="px-4 py-3">Tutar</th>
                            <th className="px-4 py-3">Durum</th>
                            <th className="px-4 py-3">Tarih</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {customer.orders.map((o: any) => (
                            <tr key={o.id} className="hover:bg-gray-50/50">
                              <td className="px-4 py-3 font-mono font-semibold text-gray-900">{o.orderNumber}</td>
                              <td className="px-4 py-3 font-bold text-gray-900">{o.totalAmount} TL</td>
                              <td className="px-4 py-3">{getStatusBadge(o.status)}</td>
                              <td className="px-4 py-3 text-gray-500">{new Date(o.createdAt).toLocaleDateString('tr-TR')}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <div className="p-6 bg-gray-50 rounded-2xl text-center text-gray-400 text-xs border">
                    Henüz siparişi bulunmuyor.
                  </div>
                )}
              </div>

              {/* Kupon Kasası */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-3 flex items-center gap-1.5">
                  <Tag size={14} /> Tanımlı Kuponları ({customer.coupons?.length || 0})
                </h4>
                {Array.isArray(customer.coupons) && customer.coupons.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {customer.coupons.map((cp: any) => (
                      <div key={cp.id} className="p-3 bg-gray-50 rounded-xl border border-gray-200 flex items-center justify-between">
                        <div>
                          <div className="font-mono font-bold text-indigo-700 text-xs">{cp.code}</div>
                          <div className="text-[10px] text-gray-500">
                            {cp.discount_type === 'percentage' ? `%${cp.value} İndirim` : `${cp.value} TL İndirim`}
                          </div>
                        </div>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${cp.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-600'}`}>
                          {cp.is_active ? 'Aktif' : 'Kullanıldı'}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-6 bg-gray-50 rounded-2xl text-center text-gray-400 text-xs border">
                    Tanımlı kupon bulunmuyor.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
