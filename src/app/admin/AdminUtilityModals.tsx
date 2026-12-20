'use client'

import { Eye, EyeOff, History, Printer, ShieldCheck, Tag, X } from 'lucide-react'
import { printTrendyolLabel } from './TrendyolOrdersTab'

interface PasswordModalProps {
  currentPassInput: string
  setCurrentPassInput: (v: string) => void
  showCurrentPass: boolean
  setShowCurrentPass: (v: boolean) => void
  newUsernameInput: string
  setNewUsernameInput: (v: string) => void
  newPassInput: string
  setNewPassInput: (v: string) => void
  showNewPass: boolean
  setShowNewPass: (v: boolean) => void
  newPassConfirm: string
  setNewPassConfirm: (v: string) => void
  savingId: string | null
  onClose: () => void
  onSubmit: (e: React.FormEvent) => void
}

export function PasswordModal({
  currentPassInput,
  setCurrentPassInput,
  showCurrentPass,
  setShowCurrentPass,
  newUsernameInput,
  setNewUsernameInput,
  newPassInput,
  setNewPassInput,
  showNewPass,
  setShowNewPass,
  newPassConfirm,
  setNewPassConfirm,
  savingId,
  onClose,
  onSubmit,
}: PasswordModalProps) {
  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full p-8 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
              <ShieldCheck size={20} />
            </div>
            <div>
              <h3 className="font-bold text-gray-900">Admin Hesap &amp; Şifre Yönetimi</h3>
              <p className="text-xs text-gray-500">Yönetici kimlik bilgilerinizi güncelleyin</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Mevcut Şifreniz *</label>
            <div className="relative">
              <input
                type={showCurrentPass ? 'text' : 'password'}
                value={currentPassInput}
                onChange={e => setCurrentPassInput(e.target.value)}
                placeholder="Mevcut yönetici şifreniz"
                className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-3 pr-10 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
              <button
                type="button"
                onClick={() => setShowCurrentPass(!showCurrentPass)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showCurrentPass ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div className="pt-2 border-t border-gray-100">
            <label className="block text-xs font-semibold text-gray-700 mb-1">Kullanıcı Adı</label>
            <input
              type="text"
              value={newUsernameInput}
              onChange={e => setNewUsernameInput(e.target.value)}
              placeholder="admin"
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Yeni Şifre (Değiştirmek istemiyorsanız boş bırakın)</label>
            <div className="relative">
              <input
                type={showNewPass ? 'text' : 'password'}
                value={newPassInput}
                onChange={e => setNewPassInput(e.target.value)}
                placeholder="En az 6 karakter"
                className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-3 pr-10 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="button"
                onClick={() => setShowNewPass(!showNewPass)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showNewPass ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {newPassInput && (
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Yeni Şifre Tekrar</label>
              <input
                type="password"
                value={newPassConfirm}
                onChange={e => setNewPassConfirm(e.target.value)}
                placeholder="Yeni şifreyi tekrar girin"
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>
          )}

          <div className="pt-3 flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 py-2.5 rounded-xl text-xs font-medium transition-colors"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              disabled={savingId === 'change_pass'}
              className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-xl text-xs font-medium transition-colors shadow-sm disabled:opacity-50"
            >
              {savingId === 'change_pass' ? 'Kaydediliyor...' : 'Bilgileri Güncelle'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

interface CouponModalProps {
  newCoupon: { code: string; discount_type: string; value: number; min_order_amount: string; usage_limit: string; expiresInDays: string }
  setNewCoupon: (next: any) => void
  savingId: string | null
  onClose: () => void
  onSubmit: (e: React.FormEvent) => void
}

export function CouponModal({
  newCoupon,
  setNewCoupon,
  savingId,
  onClose,
  onSubmit,
}: CouponModalProps) {
  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full p-8 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
              <Tag size={20} />
            </div>
            <div>
              <h3 className="font-bold text-gray-900">Yeni Kupon Oluştur</h3>
              <p className="text-xs text-gray-500">Elle, özel bir kampanya kodu tanımlayın</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Kupon Kodu *</label>
            <input
              type="text"
              value={newCoupon.code}
              onChange={e => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })}
              placeholder="ÖRN: YILBASI2026"
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Tür</label>
              <select
                value={newCoupon.discount_type}
                onChange={e => setNewCoupon({ ...newCoupon, discount_type: e.target.value })}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="percentage">Yüzde (%)</option>
                <option value="fixed">Sabit Tutar (TL)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Değer *</label>
              <input
                type="number"
                value={newCoupon.value}
                onChange={e => setNewCoupon({ ...newCoupon, value: Number(e.target.value) })}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Min. Sepet Tutarı (TL)</label>
            <input
              type="number"
              value={newCoupon.min_order_amount}
              onChange={e => setNewCoupon({ ...newCoupon, min_order_amount: e.target.value })}
              placeholder="Boş = limitsiz (Örn: 2300)"
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Kullanım Limiti</label>
              <input
                type="number"
                value={newCoupon.usage_limit}
                onChange={e => setNewCoupon({ ...newCoupon, usage_limit: e.target.value })}
                placeholder="Boş = sınırsız"
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Geçerlilik (Gün)</label>
              <input
                type="number"
                value={newCoupon.expiresInDays}
                onChange={e => setNewCoupon({ ...newCoupon, expiresInDays: e.target.value })}
                placeholder="Boş = süresiz"
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="pt-3 flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 py-2.5 rounded-xl text-xs font-medium transition-colors"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              disabled={savingId === 'create_coupon'}
              className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-xl text-xs font-medium transition-colors shadow-sm disabled:opacity-50"
            >
              {savingId === 'create_coupon' ? 'Oluşturuluyor...' : 'Kuponu Oluştur'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

interface VersionModalProps {
  systemVersion: string
  buildDate: string
  changelog: Array<{
    version: string
    code: string
    date: string
    type: string
    badgeColor: string
    title: string
    changes: string[]
  }>
  onClose: () => void
}

export function VersionModal({
  systemVersion,
  buildDate,
  changelog,
  onClose,
}: VersionModalProps) {
  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-hidden shadow-2xl flex flex-col animate-in fade-in zoom-in-95 duration-200">
        <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
              <History size={20} />
            </div>
            <div>
              <h3 className="font-bold text-gray-900">PN Parfüm Sürüm &amp; Değişiklik Günlüğü</h3>
              <p className="text-xs text-gray-500">Güncel Canlı Versiyon: <span className="font-mono font-bold text-indigo-600">{systemVersion}</span> (Build {buildDate})</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-700 rounded-full">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {changelog.map((rel, idx) => (
            <div key={idx} className="bg-gray-50/80 rounded-2xl p-5 border border-gray-100 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-gray-900 text-base">{rel.version}</span>
                  <span className="font-mono text-[11px] bg-gray-200 text-gray-700 px-2 py-0.5 rounded font-semibold">{rel.code}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${rel.badgeColor}`}>{rel.type}</span>
                  <span className="text-xs text-gray-400 font-mono">{rel.date}</span>
                </div>
              </div>

              <h4 className="text-sm font-semibold text-gray-800">{rel.title}</h4>

              <ul className="space-y-1.5 text-xs text-gray-600 list-disc list-inside">
                {rel.changes.map((c, cIdx) => (
                  <li key={cIdx}>{c}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

interface LabelPickerModalProps {
  target: { title: string; order: any }
  onClose: () => void
}

export function LabelPickerModal({ target, onClose }: LabelPickerModalProps) {
  return (
    <div className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-gray-900">Etiket Tasarımı Seçin (10×10 cm)</h3>
            <p className="text-xs text-gray-500 mt-0.5">Sipariş #{target.title}</p>
          </div>
          <button onClick={onClose} className="p-1.5 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-100">
            <X size={18} />
          </button>
        </div>
        <div className="grid grid-cols-1 gap-2.5">
          <button
            onClick={() => {
              printTrendyolLabel(target.order, true)
              onClose()
            }}
            className="w-full text-left p-4 rounded-xl border-2 border-indigo-200 bg-indigo-50/60 hover:bg-indigo-100/70 transition-colors"
          >
            <div className="font-bold text-sm text-indigo-900 flex items-center gap-2"><Printer size={15} /> Sipariş Açıklaması Var</div>
            <div className="text-xs text-indigo-700 mt-0.5">Ürün/paket içeriği kutusu etikette görünür (10×10 cm).</div>
          </button>
          <button
            onClick={() => {
              printTrendyolLabel(target.order, false)
              onClose()
            }}
            className="w-full text-left p-4 rounded-xl border-2 border-gray-200 bg-gray-50 hover:bg-gray-100 transition-colors"
          >
            <div className="font-bold text-sm text-gray-900 flex items-center gap-2"><Printer size={15} /> Sipariş Açıklaması Yok</div>
            <div className="text-xs text-gray-600 mt-0.5">Ürün içeriği gizlenir; yalnızca alıcı, adres ve barkod basılır (10×10 cm).</div>
          </button>
        </div>
      </div>
    </div>
  )
}
