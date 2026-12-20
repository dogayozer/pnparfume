'use client'

import { Award, Box, PackagePlus, Percent, Search, Tag, UploadCloud, X } from 'lucide-react'
import DealerPricesTab from './DealerPricesTab'
import ProductExcelPanel from './ProductExcelPanel'

interface ProductsTabProps {
  productSubTab: string
  setProductSubTab: (tab: any) => void
  products: any[]
  setProducts: React.Dispatch<React.SetStateAction<any[]>>
  filteredProducts: any[]
  productSearch: string
  setProductSearch: (val: string) => void
  productGenderFilter: string
  setProductGenderFilter: (val: string) => void
  productStatusFilter: string
  setProductStatusFilter: (val: string) => void
  showcaseSearch: string
  setShowcaseSearch: (val: string) => void
  bulkPriceData: { platform: string; family: string; type: string; percentage: string }
  setBulkPriceData: (next: { platform: string; family: string; type: string; percentage: string }) => void
  importProgress: { current: number; total: number } | null
  savingId: string | null
  onOpenCreateProduct: () => void
  onOpenEditProduct: (prod: any) => void
  onToggleProductStatus: (prod: any) => void
  onDeleteProduct: (sku: string) => void
  onToggleShowcase: (prod: any, field: 'is_featured' | 'is_on_sale') => void
  onBulkPriceUpdate: (e: React.FormEvent) => void
  onFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void
  onRefreshProducts: () => void
  adminFetch: (url: string, init?: RequestInit) => Promise<Response>
  showMsg: (type: 'success' | 'error', text: string) => void
}

export default function ProductsTab({
  productSubTab,
  setProductSubTab,
  products,
  setProducts,
  filteredProducts,
  productSearch,
  setProductSearch,
  productGenderFilter,
  setProductGenderFilter,
  productStatusFilter,
  setProductStatusFilter,
  showcaseSearch,
  setShowcaseSearch,
  bulkPriceData,
  setBulkPriceData,
  importProgress,
  savingId,
  onOpenCreateProduct,
  onOpenEditProduct,
  onToggleProductStatus,
  onDeleteProduct,
  onToggleShowcase,
  onBulkPriceUpdate,
  onFileUpload,
  onRefreshProducts,
  adminFetch,
  showMsg,
}: ProductsTabProps) {
  return (
    <div className="space-y-6">
      {/* Top Subtab Switcher */}
      <div className="bg-white p-2 rounded-2xl border border-gray-200 shadow-sm flex flex-wrap gap-2">
        <button
          onClick={() => setProductSubTab('catalog')}
          className={`flex-1 min-w-[160px] py-2.5 px-4 rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-2 ${
            productSubTab === 'catalog'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
          }`}
        >
          <Box size={16} /> Tekil Ürün Kataloğu ({products.length})
        </button>

        <button
          onClick={() => setProductSubTab('showcase')}
          className={`flex-1 min-w-[160px] py-2.5 px-4 rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-2 ${
            productSubTab === 'showcase'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
          }`}
        >
          <Award size={16} /> Vitrin Seçimi
        </button>

        <button
          onClick={() => setProductSubTab('dealer')}
          className={`flex-1 min-w-[160px] py-2.5 px-4 rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-2 ${
            productSubTab === 'dealer'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
          }`}
        >
          <Tag size={16} /> Bayi Fiyatları
        </button>

        <button
          onClick={() => setProductSubTab('bulk_price')}
          className={`flex-1 min-w-[160px] py-2.5 px-4 rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-2 ${
            productSubTab === 'bulk_price'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
          }`}
        >
          <Percent size={16} /> Toplu Fiyat Güncelleme
        </button>

        <button
          onClick={() => setProductSubTab('excel')}
          className={`flex-1 min-w-[160px] py-2.5 px-4 rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-2 ${
            productSubTab === 'excel'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
          }`}
        >
          <UploadCloud size={16} /> Excel Toplu Aktarım
        </button>
      </div>

      {/* SUBTAB 1: TEKIL URUN KATALOGU */}
      {productSubTab === 'catalog' && (
        <div className="space-y-6">
          {/* Search & Filter & Add Button Bar */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-col sm:flex-row gap-3 flex-1">
              <div className="relative flex-1 max-w-md">
                <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="SKU, Parfüm Adı, Koku Ailesi veya Tarz ara..."
                  value={productSearch}
                  onChange={e => setProductSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                {productSearch && (
                  <button onClick={() => setProductSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                    <X size={14} />
                  </button>
                )}
              </div>

              <select
                value={productGenderFilter}
                onChange={e => setProductGenderFilter(e.target.value)}
                className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs font-medium text-gray-700"
              >
                <option value="all">Tüm Cinsiyetler</option>
                <option value="Erkek">Erkek</option>
                <option value="Kadın">Kadın</option>
                <option value="Unisex">Unisex</option>
              </select>

              <select
                value={productStatusFilter}
                onChange={e => setProductStatusFilter(e.target.value)}
                className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs font-medium text-gray-700"
              >
                <option value="all">Tüm Durumlar</option>
                <option value="ACTIVE">Yalnızca Aktif</option>
                <option value="PASSIVE">Yalnızca Pasif</option>
              </select>
            </div>

            <button
              onClick={onOpenCreateProduct}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl text-xs font-semibold transition-colors shadow-sm flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <PackagePlus size={16} /> Yeni Parfüm Ekle
            </button>
          </div>

          {/* Products Table */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-gray-50/80 border-b border-gray-200 text-gray-500 font-semibold uppercase tracking-wider">
                    <th className="px-6 py-4">SKU / Kod</th>
                    <th className="px-6 py-4">Parfüm İsmi</th>
                    <th className="px-6 py-4">Koku Ailesi / Cinsiyet</th>
                    <th className="px-6 py-4">Koku Piramidi (Notalar)</th>
                    <th className="px-6 py-4">Kalıcılık / Yayılım</th>
                    <th className="px-6 py-4">Fiyat &amp; Stok</th>
                    <th className="px-6 py-4">Durum</th>
                    <th className="px-6 py-4 text-right sticky right-0 bg-gray-50 shadow-[-8px_0_8px_-8px_rgba(0,0,0,0.12)]">İşlemler</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredProducts.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-12 text-center text-gray-400">
                        <Box size={36} className="mx-auto mb-2 opacity-30" />
                        Aranan kriterlere uygun parfüm bulunamadı.
                      </td>
                    </tr>
                  ) : (
                    filteredProducts.map((prod: any) => {
                      const listing = prod.marketplaceListings?.find((l: any) => l.platform === 'trendyol') || prod.marketplaceListings?.[0]
                      const priceVal = listing?.price || 850
                      const stockVal = listing?.stock !== undefined ? listing.stock : 50

                      return (
                        <tr key={prod.sku} className="hover:bg-gray-50/70 transition-colors">
                          <td className="px-6 py-4">
                            <div className="font-mono font-bold text-indigo-700 text-sm">PN {prod.sku}</div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="font-semibold text-gray-900 text-sm">{prod.original_name}</div>
                            <div className="text-[10px] text-gray-400 truncate max-w-[160px]">{prod.mood_tag || 'Özel Seri'}</div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex flex-col gap-1 items-start">
                              <span className="font-semibold text-gray-700">{Array.isArray(prod.fragrance_family) ? prod.fragrance_family.join(', ') : prod.fragrance_family}</span>
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                prod.gender?.toLowerCase() === 'kadın' ? 'bg-rose-100 text-rose-700' :
                                prod.gender?.toLowerCase() === 'erkek' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'
                              }`}>
                                {prod.gender || 'Unisex'}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4 max-w-xs">
                            <div className="text-[11px] text-gray-600 line-clamp-1">
                              <span className="font-bold text-gray-400">Üst:</span> {prod.top_notes || '-'}
                            </div>
                            <div className="text-[11px] text-gray-600 line-clamp-1">
                              <span className="font-bold text-gray-400">Kalp:</span> {prod.heart_notes || '-'}
                            </div>
                            <div className="text-[11px] text-gray-600 line-clamp-1">
                              <span className="font-bold text-gray-400">Dip:</span> {prod.base_notes || '-'}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-gray-700 font-medium">Kalıcılık: <span className="font-bold text-indigo-600">{prod.longevity_score || 9}/10</span></div>
                            <div className="text-gray-500 text-[10px]">Yayılım: <span className="font-bold text-indigo-600">{prod.sillage_score || 8}/10</span></div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="font-bold text-gray-900 text-sm">{priceVal} TL</div>
                            <div className={`text-[10px] font-semibold ${stockVal > 10 ? 'text-emerald-600' : 'text-rose-600'}`}>
                              Stok: {stockVal} Adet
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <button
                              onClick={() => onToggleProductStatus(prod)}
                              className={`px-2.5 py-1 rounded-full text-[10px] font-semibold transition-colors ${
                                prod.publish_status === 'ACTIVE'
                                  ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                                  : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
                              }`}
                              title="Durumu Değiştir"
                            >
                              {prod.publish_status === 'ACTIVE' ? '✅ Aktif' : '⏸️ Pasif'}
                            </button>
                          </td>
                          <td className="px-6 py-4 text-right whitespace-nowrap sticky right-0 bg-white shadow-[-8px_0_8px_-8px_rgba(0,0,0,0.12)]">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => onOpenEditProduct(prod)}
                                className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-xs font-medium transition-colors"
                              >
                                Düzenle
                              </button>
                              <button
                                onClick={() => onDeleteProduct(prod.sku)}
                                disabled={savingId === `del_${prod.sku}`}
                                className="px-2 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-xs font-medium transition-colors"
                                title="Sil"
                              >
                                Sil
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
      )}

      {/* SUBTAB: VITRIN SECIMI (COK SATANLAR / INDIRIMDE) */}
      {productSubTab === 'showcase' && (
        <div className="space-y-4">
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
            <p className="text-sm text-gray-500 mb-1">
              Ana sayfadaki &quot;Çok Satanlar&quot; vitrini ve <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs">/indirimli-parfum</code> sayfası burada işaretlediğiniz ürünleri gösterir. Her vitrin en fazla <strong>10 ürünle</strong> sınırlıdır; hiç seçim yapılmazsa &quot;Çok Satanlar&quot; otomatik seçime döner.
            </p>
            <div className="flex items-center gap-4 mt-3 text-xs font-semibold">
              <span className={`px-2.5 py-1 rounded-full ${products.filter((p: any) => p.is_featured).length >= 10 ? 'bg-rose-100 text-rose-700' : 'bg-indigo-50 text-indigo-700'}`}>
                Çok Satanlar: {products.filter((p: any) => p.is_featured).length} / 10
              </span>
              <span className={`px-2.5 py-1 rounded-full ${products.filter((p: any) => p.is_on_sale).length >= 10 ? 'bg-rose-100 text-rose-700' : 'bg-amber-50 text-amber-700'}`}>
                İndirimde: {products.filter((p: any) => p.is_on_sale).length} / 10
              </span>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm">
            <div className="relative mb-4">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="SKU veya ürün adıyla ara..."
                value={showcaseSearch}
                onChange={e => setShowcaseSearch(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-10 pr-4 py-2.5 text-sm"
              />
            </div>

            <div className="overflow-x-auto max-h-[560px] overflow-y-auto">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-white">
                  <tr className="border-b border-gray-200 text-left text-xs text-gray-500 uppercase tracking-wider">
                    <th className="px-3 py-2">SKU</th>
                    <th className="px-3 py-2">Ürün</th>
                    <th className="px-3 py-2 text-center">Çok Satanlar</th>
                    <th className="px-3 py-2 text-center">İndirimde</th>
                  </tr>
                </thead>
                <tbody>
                  {products
                    .filter((p: any) => {
                      if (!showcaseSearch) return true
                      const q = showcaseSearch.toLowerCase()
                      return p.sku.toLowerCase().includes(q) || (p.original_name || '').toLowerCase().includes(q)
                    })
                    .map((p: any) => (
                      <tr key={p.sku} className="border-b border-gray-100 last:border-0 hover:bg-gray-50/50">
                        <td className="px-3 py-2 font-mono font-bold text-gray-800">{p.sku}</td>
                        <td className="px-3 py-2 text-gray-600 truncate max-w-[240px]">{p.seo_name || p.original_name}</td>
                        <td className="px-3 py-2 text-center">
                          <button
                            onClick={() => onToggleShowcase(p, 'is_featured')}
                            disabled={!p.is_featured && products.filter((x: any) => x.is_featured).length >= 10}
                            className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                              p.is_featured ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                            }`}
                          >
                            {p.is_featured ? 'Seçili' : 'Seç'}
                          </button>
                        </td>
                        <td className="px-3 py-2 text-center">
                          <button
                            onClick={() => onToggleShowcase(p, 'is_on_sale')}
                            disabled={!p.is_on_sale && products.filter((x: any) => x.is_on_sale).length >= 10}
                            className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                              p.is_on_sale ? 'bg-amber-500 text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                            }`}
                          >
                            {p.is_on_sale ? 'Seçili' : 'Seç'}
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {productSubTab === 'dealer' && (
        <DealerPricesTab
          products={products}
          adminFetch={adminFetch}
          showMsg={showMsg}
          onDealerPriceSaved={(sku, dealerPrice) =>
            setProducts((prev: any[]) => prev.map((p: any) => p.sku === sku ? { ...p, dealer_price: dealerPrice } : p))
          }
        />
      )}

      {/* SUBTAB 2: TOPLU FIYAT GUNCELLEME */}
      {productSubTab === 'bulk_price' && (
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
          <h3 className="font-semibold text-gray-900 mb-2">Toplu Fiyat Değişikliği (% Zam / % İndirim)</h3>
          <p className="text-sm text-gray-500 mb-6">Seçilen platformdaki tüm parfümlerin fiyatlarını tek tıkla toplu olarak artırın veya azaltın.</p>
          <form onSubmit={onBulkPriceUpdate} className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1 text-gray-700">Hedef Platform</label>
              <select value={bulkPriceData.platform} onChange={e => setBulkPriceData({ ...bulkPriceData, platform: e.target.value })} className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 text-sm">
                <option value="all">Tüm Platformlar &amp; Kendi Sitemiz</option>
                <option value="trendyol">Yalnızca Trendyol</option>
                <option value="hepsiburada">Yalnızca Hepsiburada</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1 text-gray-700">Ürün Grubu (Koku Ailesi)</label>
              <select value={bulkPriceData.family} onChange={e => setBulkPriceData({ ...bulkPriceData, family: e.target.value })} className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 text-sm">
                <option value="all">Tüm Ürünler</option>
                <option value="Odunsu">Odunsu</option>
                <option value="Çiçeksi">Çiçeksi</option>
                <option value="Baharatlı">Baharatlı</option>
                <option value="Ferah">Ferah</option>
                <option value="Oryantal">Oryantal</option>
                <option value="Tatlı">Tatlı</option>
                <option value="Meyveli">Meyveli</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1 text-gray-700">İşlem Tipi</label>
              <select value={bulkPriceData.type} onChange={e => setBulkPriceData({ ...bulkPriceData, type: e.target.value })} className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 text-sm">
                <option value="zam">Fiyat Artışı (% Zam)</option>
                <option value="indirim">Fiyat Düşüşü (% İndirim)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1 text-gray-700">Yüzde (%)</label>
              <input type="number" step="0.01" placeholder="Örn: 15" value={bulkPriceData.percentage} onChange={e => setBulkPriceData({ ...bulkPriceData, percentage: e.target.value })} className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 text-sm" required />
            </div>
            <div className="sm:col-span-4">
              <button type="submit" disabled={savingId === 'bulk_price'} className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium px-6 py-3 rounded-xl text-xs transition-colors shadow-sm">
                {savingId === 'bulk_price' ? 'Güncelleniyor...' : 'Fiyatları Toplu Güncelle'}
              </button>
            </div>
          </form>
        </div>
      )}

      {productSubTab === 'excel' && (
        <ProductExcelPanel adminFetch={adminFetch} onApplied={onRefreshProducts} />
      )}

      {/* SUBTAB 3: EXCEL TOPLU AKTARIM */}
      {productSubTab === 'excel' && (
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
          <h3 className="font-semibold text-gray-900 mb-2">Excel Ürün Aktarımı (Toplu Yükleme / Güncelleme)</h3>
          <p className="text-sm text-gray-500 mb-6">Trendyol veya sistem formatındaki Excel dosyasını seçerek ürünleri anında güncelleyin veya yeni ürünler ekleyin.</p>
          <label className="border-2 border-dashed border-gray-300 hover:border-indigo-500 rounded-2xl p-8 flex flex-col items-center justify-center cursor-pointer transition-colors bg-gray-50/50">
            <UploadCloud size={48} className="text-indigo-600 mb-2" />
            <span className="text-sm font-semibold text-gray-900">Excel Dosyası Seçin</span>
            <span className="text-xs text-gray-500 mt-1">.xlsx veya .xls formatı</span>
            <input type="file" accept=".xlsx, .xls" onChange={onFileUpload} className="hidden" />
          </label>
          {importProgress && (
            <div className="mt-4 p-4 bg-indigo-50 rounded-xl border border-indigo-100">
              <div className="flex justify-between text-xs font-semibold text-indigo-900 mb-1">
                <span>Aktarılıyor...</span>
                <span>{importProgress.current} / {importProgress.total}</span>
              </div>
              <div className="w-full bg-indigo-200 rounded-full h-2">
                <div className="bg-indigo-600 h-2 rounded-full transition-all" style={{ width: `${(importProgress.current / importProgress.total) * 100}%` }} />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
