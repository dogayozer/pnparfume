'use client'

import { Tag, X } from 'lucide-react'

interface CouponsTabProps {
  coupons: any[]
  onOpenCreate: () => void
  onToggleCoupon: (coupon: any) => void
  onDeleteCoupon: (coupon: any) => void
}

export default function CouponsTab({
  coupons,
  onOpenCreate,
  onToggleCoupon,
  onDeleteCoupon,
}: CouponsTabProps) {
  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-gray-200 p-5 flex items-center justify-between gap-4 shadow-sm">
        <span className="text-sm text-gray-500">{coupons.length} kupon</span>
        <button
          onClick={onOpenCreate}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold flex items-center gap-2"
        >
          <Tag size={14} /> Yeni Kupon Oluştur
        </button>
      </div>

      {coupons.length === 0 ? (
        <div className="p-16 bg-white rounded-2xl border border-gray-200 text-center text-gray-400 text-sm">
          <Tag className="mx-auto mb-2 text-gray-300" size={32} />
          Henüz kupon bulunmuyor.
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-left text-xs text-gray-500 uppercase tracking-wider">
                <th className="px-5 py-3">Kod</th>
                <th className="px-5 py-3">Değer</th>
                <th className="px-5 py-3">Kaynak</th>
                <th className="px-5 py-3">Sahibi</th>
                <th className="px-5 py-3">Kullanım</th>
                <th className="px-5 py-3">Son Kullanma</th>
                <th className="px-5 py-3">Durum</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {coupons.map((c: any) => {
                const isExpired = c.expiresAt && new Date(c.expiresAt) < new Date()
                return (
                  <tr key={c.id} className="border-b border-gray-100 last:border-0 hover:bg-gray-50/50">
                    <td className="px-5 py-3 font-mono font-bold text-gray-800">{c.code}</td>
                    <td className="px-5 py-3 text-gray-700">
                      {c.value == null ? <span className="text-rose-500 text-xs">Değer yok (bozuk kayıt)</span> : c.discount_type === 'percentage' ? `%${c.value}` : `${c.value} TL`}
                    </td>
                    <td className="px-5 py-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gray-100 text-gray-600 uppercase tracking-wide">{c.source}</span>
                    </td>
                    <td className="px-5 py-3 text-xs text-gray-500">{c.customer?.name || c.customer?.email || '—'}</td>
                    <td className="px-5 py-3 text-xs text-gray-500">{c.usage_count}{c.usage_limit ? ` / ${c.usage_limit}` : ' / ∞'}</td>
                    <td className="px-5 py-3 text-xs text-gray-500">
                      {c.expiresAt ? new Date(c.expiresAt).toLocaleDateString('tr-TR') : 'Süresiz'}
                      {isExpired && <span className="ml-1.5 text-[10px] font-bold text-rose-600">SÜRESİ DOLDU</span>}
                    </td>
                    <td className="px-5 py-3">
                      <button
                        onClick={() => onToggleCoupon(c)}
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide transition-colors ${
                          c.is_active && !isExpired
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200 hover:bg-emerald-200'
                            : 'bg-gray-100 text-gray-500 border border-gray-200 hover:bg-gray-200'
                        }`}
                      >
                        {c.is_active ? 'Aktif' : 'Pasif'}
                      </button>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        onClick={() => onDeleteCoupon(c)}
                        className="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                        title="Sil"
                      >
                        <X size={14} />
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
