'use client'

import { useEffect, useState } from 'react'
import OrderSummaryView, { type OrderView } from './OrderSummaryView'
import { useT } from '@/lib/i18n'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { CheckCircle2, PackageCheck, Sparkles, ArrowRight, ShoppingBag, ShieldCheck, Truck, MessageCircle } from 'lucide-react'
import { useCart } from '@/contexts/CartContext'

export default function BasariliPage() {
  const t = useT()
  const { clearCart } = useCart()

  useEffect(() => {
    // Clear cart in local storage and state upon successful payment confirmation
    clearCart()
  }, [])

  // undefined: yükleniyor; null: bu tarayıcıda sipariş yok → genel teşekkür ekranı.
  const [order, setOrder] = useState<OrderView | null | undefined>(undefined)
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    let tries = 0
    const load = async () => {
      const res = await fetch('/api/orders/summary', { cache: 'no-store' }).catch(() => null)
      const data: OrderView | null = res?.ok ? await res.json() : null
      setOrder(data)
      // PayTR bildirimi yönlendirmeden sonra gelebilir: onaylanana kadar birkaç kez daha bak.
      if (data?.status === 'pending' && ++tries < 5) timer = setTimeout(load, 3000)
    }
    load()
    return () => clearTimeout(timer)
  }, [])

  if (order === undefined) return <main className="min-h-screen bg-background" />
  if (order) return <OrderSummaryView order={order} />

  return (
    <main className="min-h-screen bg-background text-foreground pt-32 pb-20 px-4 sm:px-6 relative overflow-hidden flex items-center justify-center">
      {/* Ambient background glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-accent-gold/10 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-2xl w-full mx-auto text-center relative z-10">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5, type: 'spring' }}
          className="w-20 h-20 sm:w-24 sm:h-24 mx-auto mb-8 rounded-3xl bg-gradient-to-tr from-emerald-500/20 to-accent-gold/20 border border-emerald-500/30 flex items-center justify-center shadow-2xl"
        >
          <CheckCircle2 className="w-10 h-10 sm:w-12 sm:h-12 text-emerald-400" />
        </motion.div>

        <motion.span
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-xs uppercase tracking-[0.3em] text-accent-gold font-semibold block mb-3"
        >
          {t("Ödeme Onaylandı & Sipariş Alındı", "Payment Confirmed & Order Received", "تم تأكيد الدفع واستلام الطلب", "Pagesa u konfirmua dhe porosia u pranua")}
        </motion.span>

        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="text-3xl sm:text-4xl font-extralight tracking-wide text-foreground mb-4"
        >
          {t("İmza Kokunuz", "Your Signature Scent is", "عطرك المميز", "Aroma juaj personale")} <span className="font-serif italic font-normal text-accent-gold">{t("Hazırlanıyor", "Being Prepared", "قيد التحضير", "po përgatitet")}</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="text-sm text-foreground/70 font-light max-w-lg mx-auto leading-relaxed mb-10"
        >
          {t("Siparişiniz başarıyla oluşturuldu. Özel PN Parfüm kutunuz özenle paketlenip 24 saat içerisinde kargoya teslim edilecektir.", "Your order has been created successfully. Your special PN Parfüm box will be carefully packed and handed to the courier within 24 hours.", "تم إنشاء طلبك بنجاح. سيتم تغليف علبة PN Parfüm الخاصة بك بعناية وتسليمها لشركة الشحن خلال 24 ساعة.", "Porosia juaj u krijua me sukses. Kutia juaj e veçantë PN Parfüm do të paketohet me kujdes dhe do t'i dorëzohet korrierit brenda 24 orëve.")}
        </motion.p>

        {/* Info Cards Grid */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10 text-left"
        >
          <div className="bg-foreground/[0.03] border border-foreground/10 rounded-2xl p-4">
            <div className="w-8 h-8 rounded-xl bg-accent-gold/10 text-accent-gold flex items-center justify-center mb-3">
              <Truck size={18} />
            </div>
            <h4 className="text-xs font-semibold text-foreground mb-1">{t("Hızlı & Sigortalı Kargo", "Fast & Insured Shipping", "شحن سريع ومؤمَّن", "Dërgesë e shpejtë dhe e siguruar")}</h4>
            <p className="text-[11px] text-foreground/60 leading-relaxed font-light">{t("Özel korumalı ambalajında güvenle kapınıza gelir.", "Arrives safely at your door in protective packaging.", "يصل إلى بابك بأمان في عبوة واقية.", "Mbërrin e sigurt te dera juaj në paketim mbrojtës.")}</p>
          </div>

          <div className="bg-foreground/[0.03] border border-foreground/10 rounded-2xl p-4">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center mb-3">
              <MessageCircle size={18} />
            </div>
            <h4 className="text-xs font-semibold text-foreground mb-1">{t("SMS & Takip Bildirimi", "SMS & Tracking Notification", "رسالة نصية وإشعار التتبع", "Njoftim me SMS dhe gjurmim")}</h4>
            <p className="text-[11px] text-foreground/60 leading-relaxed font-light">{t("Kargo takip numaranız SMS ve WhatsApp ile iletilir.", "Your tracking number is sent by SMS and WhatsApp.", "يُرسل رقم تتبع الشحنة عبر الرسائل النصية وواتساب.", "Numri i gjurmimit dërgohet me SMS dhe WhatsApp.")}</p>
          </div>

          <div className="bg-foreground/[0.03] border border-foreground/10 rounded-2xl p-4">
            <div className="w-8 h-8 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center mb-3">
              <ShieldCheck size={18} />
            </div>
            <h4 className="text-xs font-semibold text-foreground mb-1">{t("%100 Memnuniyet", "100% Satisfaction", "رضا بنسبة 100%", "100% kënaqësi")}</h4>
            <p className="text-[11px] text-foreground/60 leading-relaxed font-light">{t("Koku kalıcılığı ve yayılım garantisiyle üretilmiştir.", "Made with a guarantee of fragrance longevity and projection.", "صُنع مع ضمان ثبات العطر وانتشاره.", "E prodhuar me garanci për qëndrueshmëri dhe përhapje të aromës.")}</p>
          </div>
        </motion.div>

        {/* Action Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-3.5"
        >
          <Link
            href="/profil"
            className="w-full sm:w-auto px-7 py-3.5 rounded-full bg-foreground text-background font-medium text-xs tracking-wider uppercase hover:bg-accent-gold transition-all duration-300 shadow-xl flex items-center justify-center gap-2"
          >
            <PackageCheck size={16} /> {t("Siparişlerimi İncele", "View My Orders", "عرض طلباتي", "Shiko porositë e mia")}
          </Link>

          <Link
            href="/katalog"
            className="w-full sm:w-auto px-7 py-3.5 rounded-full bg-foreground/5 hover:bg-foreground/10 text-foreground border border-foreground/15 font-medium text-xs tracking-wider uppercase transition-colors flex items-center justify-center gap-2"
          >
            <ShoppingBag size={16} /> {t("Koleksiyona Göz At", "Browse the Collection", "تصفح المجموعة", "Shfletoni koleksionin")}
          </Link>
        </motion.div>
      </div>
    </main>
  )
}
