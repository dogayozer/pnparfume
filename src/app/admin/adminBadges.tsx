import { Award, CheckCircle, Clock, Gift, Landmark, Settings, Truck, XCircle } from 'lucide-react'

type OrderLike = {
  status: string
  paymentNote?: string | null
  paymentMethod?: string | null
  createdAt: string
}

export function getPaymentInfo(o: OrderLike): { text: string; tone: 'error' | 'warn' } | null {
  if (o.status === 'awaiting_transfer' && !o.paymentNote) {
    return { text: 'Havale/EFT bekleniyor — ödeme hesaba ulaşınca "Ödeme Alındı" yapın', tone: 'warn' }
  }
  if (o.paymentNote) return { text: o.paymentNote, tone: o.status === 'awaiting_transfer' ? 'warn' : 'error' }
  if (o.status === 'failed') return { text: 'Ödeme başarısız (neden kaydedilmemiş)', tone: 'error' }
  if (o.status === 'pending' && Date.now() - new Date(o.createdAt).getTime() > 30 * 60 * 1000) {
    return { text: 'PayTR yanıtı 30 dakikadan uzun süredir gelmedi — ödeme tamamlanmamış', tone: 'warn' }
  }
  return null
}

export function getStatusBadge(status: string) {
  switch (status) {
    case 'pending':
      return <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-1 rounded-full text-xs font-semibold"><Clock size={12} /> Ödeme Bekliyor</span>
    case 'awaiting_transfer':
      return <span className="inline-flex items-center gap-1 bg-orange-50 text-orange-700 border border-orange-200 px-2.5 py-1 rounded-full text-xs font-semibold"><Landmark size={12} /> Havale Bekliyor</span>
    case 'paid':
      return <span className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-1 rounded-full text-xs font-semibold"><Settings size={12} /> Hazırlanıyor / İşlemde</span>
    case 'shipped':
      return <span className="inline-flex items-center gap-1 bg-purple-50 text-purple-700 border border-purple-200 px-2.5 py-1 rounded-full text-xs font-semibold"><Truck size={12} /> Kargoya Verildi</span>
    case 'delivered':
      return <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-full text-xs font-semibold"><CheckCircle size={12} /> Teslim Edildi</span>
    case 'cancelled':
      return <span className="inline-flex items-center gap-1 bg-rose-50 text-rose-700 border border-rose-200 px-2.5 py-1 rounded-full text-xs font-semibold"><XCircle size={12} /> İptal Edildi</span>
    case 'failed':
      return <span className="inline-flex items-center gap-1 bg-red-50 text-red-700 border border-red-200 px-2.5 py-1 rounded-full text-xs font-semibold"><XCircle size={12} /> Ödeme Başarısız</span>
    default:
      return <span className="bg-gray-100 text-gray-700 px-2.5 py-1 rounded-full text-xs font-semibold">{status}</span>
  }
}

export function getPaytrBadge(o: OrderLike) {
  if (o.paymentMethod && o.paymentMethod !== 'card') return null
  let label: string, cls: string
  if (['paid', 'shipped', 'delivered'].includes(o.status)) { label = 'PayTR: Ödendi'; cls = 'bg-emerald-50 text-emerald-700 border-emerald-200' }
  else if (o.status === 'failed') { label = 'PayTR: Başarısız'; cls = 'bg-red-50 text-red-700 border-red-200' }
  else if (o.status === 'pending') { label = 'PayTR: Bekliyor'; cls = 'bg-amber-50 text-amber-700 border-amber-200' }
  else return null
  return <span className={`inline-flex items-center border px-2 py-0.5 rounded-full text-[10px] font-semibold ${cls}`}>{label}</span>
}

export function getPartnerBadge(partner_type: string) {
  switch (partner_type) {
    case 'influencer':
      return <span className="inline-flex items-center gap-1 bg-gradient-to-r from-amber-500 to-amber-600 text-white px-2.5 py-0.5 rounded-full text-[11px] font-bold shadow-sm"><Award size={12} /> Influencer Elçi</span>
    case 'b2b_sampler':
      return <span className="inline-flex items-center gap-1 bg-purple-100 text-purple-800 border border-purple-200 px-2.5 py-0.5 rounded-full text-[11px] font-semibold"><Gift size={12} /> B2B Sampler</span>
    default:
      return <span className="bg-gray-100 text-gray-600 px-2.5 py-0.5 rounded-full text-[11px] font-medium">Bireysel Müşteri</span>
  }
}
