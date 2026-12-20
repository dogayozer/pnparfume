'use client'

import { PackagePlus, X } from 'lucide-react'
import { productLabel } from '@/lib/collections'

interface ProductModalProps {
  mode: 'create' | 'edit'
  productForm: any
  setProductForm: (next: any) => void
  savingId: string | null
  onClose: () => void
  onSubmit: (e: React.FormEvent) => void
}

export default function ProductModal({
  mode,
  productForm,
  setProductForm,
  savingId,
  onClose,
  onSubmit,
}: ProductModalProps) {
  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-hidden shadow-2xl flex flex-col animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
              <PackagePlus size={20} />
            </div>
            <div>
              <h3 className="font-bold text-gray-900">
                {mode === 'create' ? 'Yeni Parfüm Ekle' : `Parfüm Düzenle: ${productLabel(productForm.sku)}`}
              </h3>
              <p className="text-xs text-gray-500">Koku piramidi, notalar, fiyat ve stok bilgilerini yapılandırın</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={onSubmit} className="p-6 overflow-y-auto space-y-4 flex-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">SKU / Parfüm Kodu *</label>
              <input
                type="text"
                placeholder="Örn: 201 veya PN-201"
                value={productForm.sku}
                onChange={e => setProductForm({ ...productForm, sku: e.target.value })}
                disabled={mode === 'edit'}
                required
                className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-gray-100"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Parfüm İsmi / İlham *</label>
              <input
                type="text"
                placeholder="Örn: Noir Extrême"
                value={productForm.original_name}
                onChange={e => setProductForm({ ...productForm, original_name: e.target.value })}
                required
                className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {mode === 'edit' && (
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Barkod (8-14 rakam, boş = barkodu kaldır)</label>
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="Örn: 8680000000012"
                  value={productForm.barcode}
                  onChange={e => setProductForm({ ...productForm, barcode: e.target.value })}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Cinsiyet</label>
              <select
                value={productForm.gender}
                onChange={e => setProductForm({ ...productForm, gender: e.target.value })}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="Unisex">Unisex</option>
                <option value="Erkek">Erkek</option>
                <option value="Kadın">Kadın</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Koku Ailesi</label>
              <select
                value={productForm.fragrance_family}
                onChange={e => setProductForm({ ...productForm, fragrance_family: e.target.value })}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="Odunsu">Odunsu</option>
                <option value="Çiçeksi">Çiçeksi</option>
                <option value="Ferah">Ferah / Su</option>
                <option value="Baharatlı">Baharatlı</option>
                <option value="Oryantal">Oryantal</option>
                <option value="Meyvemsi">Meyvemsi</option>
                <option value="Gurme">Gurme / Tatlı</option>
                <option value="Deri">Deri / Dumansı</option>
              </select>
            </div>
          </div>

          {/* Koku Piramidi */}
          <div className="bg-indigo-50/50 p-4 rounded-2xl border border-indigo-100 space-y-3">
            <h4 className="text-xs font-bold text-indigo-900 uppercase tracking-wider">Koku Piramidi (Notalar)</h4>
            <div>
              <label className="block text-[11px] font-semibold text-gray-600 mb-1">Üst Notalar (İlk Hissedilen)</label>
              <input
                type="text"
                placeholder="Örn: Bergamot, Kakule, Pembe Biber"
                value={productForm.top_notes}
                onChange={e => setProductForm({ ...productForm, top_notes: e.target.value })}
                className="w-full bg-white border border-indigo-200 rounded-xl p-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-gray-600 mb-1">Kalp Notalar (Karakter &amp; Gövde)</label>
              <input
                type="text"
                placeholder="Örn: Gül, Yasemin, Paçuli, Kahve"
                value={productForm.heart_notes}
                onChange={e => setProductForm({ ...productForm, heart_notes: e.target.value })}
                className="w-full bg-white border border-indigo-200 rounded-xl p-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-gray-600 mb-1">Dip Notalar (Kalıcılık &amp; İz)</label>
              <input
                type="text"
                placeholder="Örn: Sandal Ağacı, Amber, Vanilya, Beyaz Misk"
                value={productForm.base_notes}
                onChange={e => setProductForm({ ...productForm, base_notes: e.target.value })}
                className="w-full bg-white border border-indigo-200 rounded-xl p-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Kalıcılık & Yayılım & Nöropazarlama */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Kalıcılık Puanı: <span className="text-indigo-600 font-bold">{productForm.longevity_score}/10</span>
              </label>
              <input
                type="range"
                min="1"
                max="10"
                value={productForm.longevity_score}
                onChange={e => setProductForm({ ...productForm, longevity_score: parseInt(e.target.value) || 9 })}
                className="w-full accent-indigo-600 cursor-pointer"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Yayılım (Sillage) Puanı: <span className="text-indigo-600 font-bold">{productForm.sillage_score}/10</span>
              </label>
              <input
                type="range"
                min="1"
                max="10"
                value={productForm.sillage_score}
                onChange={e => setProductForm({ ...productForm, sillage_score: parseInt(e.target.value) || 8 })}
                className="w-full accent-indigo-600 cursor-pointer"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Ruh Hali / Tarz (Mood Tag)</label>
              <input
                type="text"
                placeholder="Örn: Karizmatik & Çekici"
                value={productForm.mood_tag}
                onChange={e => setProductForm({ ...productForm, mood_tag: e.target.value })}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Mevsim / Kullanım</label>
              <select
                value={productForm.season_tag}
                onChange={e => setProductForm({ ...productForm, season_tag: e.target.value })}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-xs"
              >
                <option value="Dört Mevsim">Dört Mevsim</option>
                <option value="Sonbahar / Kış">Sonbahar / Kış</option>
                <option value="İlkbahar / Yaz">İlkbahar / Yaz</option>
              </select>
            </div>
          </div>

          {/* Fiyat, Stok ve Durum */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-gray-50 p-4 rounded-2xl border border-gray-200">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Satış Fiyatı (TL) *</label>
              <input
                type="number"
                value={productForm.price}
                onChange={e => setProductForm({ ...productForm, price: parseFloat(e.target.value) || 0 })}
                required
                className="w-full bg-white border border-gray-200 rounded-xl p-2 text-xs font-bold text-gray-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Maliyet (TL)</label>
              <input
                type="number"
                value={productForm.base_cost}
                onChange={e => setProductForm({ ...productForm, base_cost: parseFloat(e.target.value) || 0 })}
                className="w-full bg-white border border-gray-200 rounded-xl p-2 text-xs text-gray-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Stok Adedi *</label>
              <input
                type="number"
                value={productForm.stock}
                onChange={e => setProductForm({ ...productForm, stock: parseInt(e.target.value) || 0 })}
                required
                className="w-full bg-white border border-gray-200 rounded-xl p-2 text-xs font-bold text-gray-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Yayın Durumu</label>
              <select
                value={productForm.publish_status}
                onChange={e => setProductForm({ ...productForm, publish_status: e.target.value })}
                className="w-full bg-white border border-gray-200 rounded-xl p-2 text-xs font-semibold text-gray-800"
              >
                <option value="ACTIVE">Aktif (Satışta)</option>
                <option value="PASSIVE">Pasif (Gizli)</option>
              </select>
            </div>
          </div>

          {/* Görsel */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Görsel URL veya Kasap Image Dosyası</label>
            <input
              type="text"
              placeholder="Örn: 201.jpg veya https://.../image.jpg (Boş bırakılırsa varsayılan şişe kullanılır)"
              value={productForm.image}
              onChange={e => setProductForm({ ...productForm, image: e.target.value })}
              className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-xs font-mono"
            />
          </div>

          {/* Buttons */}
          <div className="pt-3 border-t border-gray-100 flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 py-3 rounded-xl text-xs font-semibold transition-colors"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              disabled={savingId === 'save_product'}
              className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl text-xs font-semibold transition-colors shadow-sm disabled:opacity-50"
            >
              {savingId === 'save_product' ? 'Kaydediliyor...' : 'Parfümü Kaydet'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
