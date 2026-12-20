'use client'

import { MessageSquare, RefreshCw, Star, Trash2 } from 'lucide-react'

interface ReviewsTabProps {
  reviews: any[]
  reviewFilter: 'all' | 'pending' | 'approved'
  setReviewFilter: (val: 'all' | 'pending' | 'approved') => void
  loading: boolean
  onRefresh: () => void
  onToggleApproval: (id: string, isApproved: boolean) => void
  onDelete: (id: string) => void
}

export default function ReviewsTab({
  reviews,
  reviewFilter,
  setReviewFilter,
  loading,
  onRefresh,
  onToggleApproval,
  onDelete,
}: ReviewsTabProps) {
  return (
    <div className="space-y-6">
      {/* Filter bar */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setReviewFilter('all')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${reviewFilter === 'all' ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
          >
            Tümü ({reviews.length})
          </button>
          <button
            onClick={() => setReviewFilter('pending')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${reviewFilter === 'pending' ? 'bg-amber-600 text-white' : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'}`}
          >
            Onay Bekleyenler ({reviews.filter(r => !r.isApproved).length})
          </button>
          <button
            onClick={() => setReviewFilter('approved')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${reviewFilter === 'approved' ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'}`}
          >
            Yayındakiler ({reviews.filter(r => r.isApproved).length})
          </button>
        </div>

        <button
          onClick={onRefresh}
          className="px-4 py-2 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-xl text-xs font-medium text-gray-700 flex items-center gap-2"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Listeyi Yenile
        </button>
      </div>

      {/* Reviews List */}
      {reviews.length === 0 ? (
        <div className="p-16 bg-white rounded-2xl border border-gray-200 text-center text-gray-400 text-sm">
          <MessageSquare className="mx-auto mb-2 text-gray-300" size={32} />
          Henüz müşteri yorumu bulunmuyor.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reviews
            .filter(r => {
              if (reviewFilter === 'pending') return !r.isApproved
              if (reviewFilter === 'approved') return r.isApproved
              return true
            })
            .map((rev) => (
              <div key={rev.id} className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-mono text-xs font-bold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded border border-indigo-100">
                          PN {rev.product?.sku || rev.productSku}
                        </span>
                        <span className="text-xs font-semibold text-gray-800">
                          {rev.product?.original_name || 'Parfüm'}
                        </span>
                      </div>
                      <div className="text-xs text-gray-600 font-medium flex items-center gap-2">
                        <span>{rev.customerName}</span>
                        <span className="text-[10px] text-gray-400 font-mono">
                          {new Date(rev.createdAt).toLocaleDateString('tr-TR')}
                        </span>
                      </div>
                    </div>

                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      rev.isApproved
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        : 'bg-amber-100 text-amber-800 border border-amber-200'
                    }`}>
                      {rev.isApproved ? 'Yayında' : 'Onay Bekliyor'}
                    </span>
                  </div>

                  {/* Rating Stars */}
                  <div className="flex items-center gap-1 text-amber-400 mb-2">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star key={s} size={14} className={s <= rev.rating ? 'fill-amber-400 text-amber-400' : 'text-gray-300'} />
                    ))}
                    <span className="text-xs font-bold text-gray-700 ml-1.5">{rev.rating}/5</span>
                  </div>

                  {/* Comment */}
                  <p className="text-xs text-gray-700 bg-gray-50 p-3 rounded-xl border border-gray-100 italic leading-relaxed">
                    &quot;{rev.comment}&quot;
                  </p>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center justify-between gap-3 mt-4 pt-3 border-t border-gray-100">
                  <button
                    onClick={() => onToggleApproval(rev.id, rev.isApproved)}
                    className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 ${
                      rev.isApproved
                        ? 'bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200'
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    }`}
                  >
                    {rev.isApproved ? 'Yayından Kaldır' : '✓ Onayla ve Yayınla'}
                  </button>

                  <button
                    onClick={() => onDelete(rev.id)}
                    className="py-2 px-3 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl text-xs font-medium transition-colors"
                    title="Yorumu Sil"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
        </div>
      )}
    </div>
  )
}
