'use client'

import Link from 'next/link'
import { Check, Clock, XCircle } from 'lucide-react'
import { useT, useMoney } from '@/lib/i18n'
import type { OrderSummary } from '@/lib/orderSummary'
import type { PublicBankAccount } from '@/lib/bankAccounts'

export type OrderView = OrderSummary & { accounts: PublicBankAccount[] }

const card = 'border border-foreground/10 rounded-2xl bg-foreground/[0.02]'

export default function OrderSummaryView({ order }: { order: OrderView }) {
  const t = useT()
  const money = useMoney()

  const transfer = order.paymentMethod === 'bank_transfer' || order.paymentMethod === 'bank_transfer_intl'
  const pending = order.status === 'pending'
  const failed = order.status === 'failed'
  const awaiting = order.status === 'awaiting_transfer'
  const Icon = failed ? XCircle : pending || awaiting ? Clock : Check

  const [title, text] = failed
    ? [t('Ödeme alınamadı', 'Payment failed', 'تعذّر الدفع', "Pagesa dështoi"), t('Kartınızdan tahsilat yapılamadı. Lütfen tekrar deneyin.', 'Your card was not charged. Please try again.', 'لم يتم الخصم من بطاقتك. يرجى المحاولة مرة أخرى.', "Kartës suaj nuk iu tërhoq shumë. Ju lutemi provoni përsëri.")]
    : pending
      ? [t('Ödemeniz onaylanıyor', 'Confirming your payment', 'جارٍ تأكيد الدفع', "Pagesa juaj po konfirmohet"), t('Bankadan onay geldiğinde size SMS göndereceğiz.', 'We will send you an SMS once the bank confirms.', 'سنرسل لك رسالة نصية عند تأكيد البنك.', "Do t'ju dërgojmë SMS sapo banka ta konfirmojë.")]
      : awaiting
        ? [t('Siparişiniz alındı, havaleniz bekleniyor', 'Order received, awaiting your transfer', 'تم استلام طلبك، بانتظار التحويل', "Porosia u pranua, po presim transfertën tuaj"), t('Ödemeniz hesabımıza ulaşınca siparişiniz hazırlanıp kargoya verilir.', 'Your order is prepared and shipped once the payment reaches our account.', 'يتم تجهيز طلبك وشحنه عند وصول الدفعة إلى حسابنا.', "Porosia përgatitet dhe dërgohet pasi pagesa të mbërrijë në llogarinë tonë.")]
        : [t('Siparişiniz doğrulandı', 'Your order is confirmed', 'تم تأكيد طلبك', "Porosia juaj u konfirmua"), t('Siparişiniz özenle paketlenip 24 saat içerisinde kargoya teslim edilecektir.', 'Your order will be carefully packed and handed to the courier within 24 hours.', 'سيتم تغليف طلبك بعناية وتسليمه لشركة الشحن خلال 24 ساعة.', "Porosia juaj do të paketohet me kujdes dhe do t'i dorëzohet korrierit brenda 24 orëve.")]

  const address = order.address.replace(/\s+/g, ' ').trim()
  const shipping = order.shipping === null
    ? t('Sonradan bildirilecek', 'To be confirmed', 'تُحدَّد لاحقًا', "Do të njoftohet më vonë")
    : order.shipping === 0 ? t('ÜCRETSİZ', 'FREE', 'مجاني', "FALAS") : money(order.shipping)

  const info: [string, React.ReactNode][] = [
    [t('İletişim bilgileri', 'Contact', 'معلومات الاتصال', "Kontakti"), <>{order.email}<br /><span dir="ltr">{order.phone}</span></>],
    [t('Ödeme yöntemi', 'Payment method', 'طريقة الدفع', "Mënyra e pagesës"), <>{transfer ? t('Havale / EFT', 'Bank transfer', 'تحويل بنكي', "Transfertë bankare") : t('Kredi / banka kartı', 'Credit / debit card', 'بطاقة ائتمان', "Kartë krediti / debiti")} · {money(order.total)}</>],
    [t('Teslimat adresi', 'Shipping address', 'عنوان التسليم', "Adresa e dorëzimit"), <>{order.name}<br />{order.address}</>],
    [t('Kargo', 'Shipping', 'الشحن', "Dërgesa"), <>{t('Sigortalı kargo', 'Insured shipping', 'شحن مؤمَّن', "Dërgesë e siguruar")} · {shipping}</>],
  ]

  return (
    <main className="min-h-screen bg-background text-foreground pt-28 pb-20 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto grid lg:grid-cols-[1.35fr_1fr] gap-6 items-start">
        <div className="space-y-5 min-w-0">
          <div className="flex items-center gap-4">
            <div className={`w-12 h-12 flex-shrink-0 rounded-full border-2 flex items-center justify-center ${failed ? 'border-red-400 text-red-400' : 'border-accent-gold text-accent-gold'}`}>
              <Icon size={24} />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-foreground/50 break-all">{t('Sipariş no:', 'Order no:', 'رقم الطلب:', "Nr. i porosisë:")} {order.orderNumber}</p>
              <h1 className="text-2xl font-light">
                {failed ? title : <>{t('Teşekkür ederiz', 'Thank you', 'شكرًا لك', "Faleminderit")} <span className="font-serif italic text-accent-gold">{order.firstName}</span></>}
              </h1>
            </div>
          </div>

          <div className={`${card} overflow-hidden`}>
            {address && (
              <iframe
                title={t('Teslimat adresi haritası', 'Delivery address map', 'خريطة عنوان التسليم', "Harta e adresës së dorëzimit")}
                src={`https://maps.google.com/maps?q=${encodeURIComponent(address)}&z=15&output=embed`}
                className="w-full h-56 border-0"
                loading="lazy"
                referrerPolicy="no-referrer"
              />
            )}
            <div className="p-4">
              <h2 className="text-sm font-semibold mb-1">{title}</h2>
              <p className="text-sm text-foreground/60 font-light">{text}</p>
              {failed && <Link href="/sepet" className="inline-block mt-3 text-sm text-accent-gold hover:underline">{t('Sepete dön', 'Back to cart', 'العودة إلى السلة', "Kthehu te shporta")}</Link>}
            </div>
          </div>

          {awaiting && (
            <div className={`${card} p-4 space-y-3`}>
              <h2 className="text-sm font-semibold">{t('Havale / EFT bilgileri', 'Bank transfer details', 'بيانات التحويل البنكي', "Të dhënat për transfertë bankare")}</h2>
              {order.accounts.map((a) => (
                <div key={a.iban} className="border border-foreground/10 rounded-xl p-3 text-sm space-y-1" dir="ltr">
                  <div className="flex justify-between gap-2"><span className="font-medium">{a.bankName}</span><span className="text-xs text-accent-gold font-semibold">{a.currency}</span></div>
                  <div className="text-foreground/70">{a.accountHolder}</div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[13px] break-all select-all">{a.iban.replace(/(.{4})/g, '$1 ').trim()}</span>
                    <button type="button" onClick={() => navigator.clipboard?.writeText(a.iban)} className="text-xs text-accent-gold hover:underline flex-shrink-0">{t('Kopyala', 'Copy', 'نسخ', "Kopjo")}</button>
                  </div>
                  {a.swift && <div className="text-foreground/70">SWIFT/BIC: {a.swift}</div>}
                  {a.branch && <div className="text-foreground/70">{a.branch}</div>}
                  {a.note && <div className="text-xs text-foreground/60">{a.note}</div>}
                </div>
              ))}
              <p className="text-xs text-foreground/60">
                {order.accounts.length
                  ? <>{t('Havale açıklamasına sipariş numaranızı yazın:', 'Include your order number in the transfer description:', 'اكتب رقم طلبك في وصف التحويل:', "Shkruani numrin e porosisë te përshkrimi i transfertës:")} <strong className="break-all">{order.orderNumber}</strong></>
                  : t('Banka hesap bilgileri e-posta ile size iletilecektir.', 'Our bank account details will be sent to you by email.', 'سنرسل لك بيانات الحساب البنكي عبر البريد الإلكتروني.', "Të dhënat e llogarisë bankare do t'ju dërgohen me email.")}
              </p>
            </div>
          )}

          <div className={`${card} p-4`}>
            <h2 className="text-sm font-semibold mb-3">{t('Sipariş bilgileri', 'Order details', 'تفاصيل الطلب', "Detajet e porosisë")}</h2>
            <dl className="grid sm:grid-cols-2 gap-4">
              {info.map(([label, value]) => (
                <div key={label} className="min-w-0">
                  <dt className="text-xs font-semibold mb-1">{label}</dt>
                  <dd className="text-sm text-foreground/60 font-light break-words">{value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <Link href="/katalog" className="px-7 py-3.5 rounded-full bg-foreground text-background text-xs font-medium uppercase tracking-wider text-center hover:bg-accent-gold transition-colors">{t('Alışverişe devam et', 'Continue shopping', 'متابعة التسوق', "Vazhdo blerjen")}</Link>
            <Link href="/profil" className="px-7 py-3.5 rounded-full border border-foreground/15 text-xs font-medium uppercase tracking-wider text-center hover:bg-foreground/5 transition-colors">{t('Siparişlerimi İncele', 'View My Orders', 'عرض طلباتي', "Shiko porositë e mia")}</Link>
          </div>
        </div>

        <aside className={`${card} p-4 lg:sticky lg:top-28`}>
          <ul className="space-y-4 max-h-[50vh] overflow-y-auto pt-2 pr-2">
            {order.items.map((item, i) => (
              <li key={i} className="flex items-center gap-3">
                <div className="relative w-16 h-16 flex-shrink-0 rounded-xl border border-foreground/10 bg-foreground/5">
                  {item.imageUrl && <img src={item.imageUrl} alt={item.label} className="w-full h-full object-cover rounded-xl" />}
                  <span className="absolute -top-2 -right-2 min-w-5 h-5 px-1 rounded-full bg-foreground text-background text-[11px] font-semibold flex items-center justify-center">{item.quantity}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm">{item.label}</p>
                  <p className="text-xs text-foreground/50 truncate">{[item.name, item.size].filter(Boolean).join(' · ')}</p>
                </div>
                <span className="text-sm whitespace-nowrap">{money(item.lineTotal)}</span>
              </li>
            ))}
          </ul>

          <div className="mt-4 pt-4 border-t border-foreground/10 space-y-2 text-sm">
            <div className="flex justify-between"><span>{t('Ara toplam', 'Subtotal', 'المجموع الفرعي', "Nëntotali")}</span><span>{money(order.subtotal)}</span></div>
            {order.discount > 0 && <div className="flex justify-between text-emerald-500"><span>{t('Sipariş indirimi', 'Order discount', 'خصم الطلب', "Zbritje e porosisë")}</span><span>-{money(order.discount)}</span></div>}
            <div className="flex justify-between"><span>{t('Kargo', 'Shipping', 'الشحن', "Dërgesa")}</span><span>{shipping}</span></div>
            <div className="flex justify-between items-baseline pt-3 text-lg font-semibold"><span>{t('Toplam', 'Total', 'الإجمالي', "Totali")}</span><span>{money(order.total)}</span></div>
            <p className="text-xs text-foreground/50">{t('KDV dahil', 'VAT included', 'شامل ضريبة القيمة المضافة', "TVSH e përfshirë")}</p>
            {order.discount > 0 && <p className="text-sm font-semibold pt-1">{t('Toplam tasarruf', 'You saved', 'وفّرت', "Kursimi total")} {money(order.discount)}</p>}
          </div>
        </aside>
      </div>
    </main>
  )
}
