'use client'

import { useEffect, useState } from 'react'
import { useT } from '@/lib/i18n'
import Link from 'next/link'
import { Loader2, AlertCircle } from 'lucide-react'

export default function DealerLoginForm() {
  const t = useT()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notDealer, setNotDealer] = useState(false)

  useEffect(() => {
    const err = new URLSearchParams(window.location.search).get('dealer_error')
    if (err === 'not_dealer') setNotDealer(true)
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setNotDealer(false)

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, loginChannel: 'dealer' })
      })
      const data = await res.json()
      if (!res.ok) {
        if (data?.code === 'NOT_DEALER') {
          setNotDealer(true)
          return
        }
        throw new Error(data.error || t("Giriş yapılamadı.", "Could not sign in.", "تعذّر تسجيل الدخول."))
      }

      localStorage.setItem('user', JSON.stringify(data.user))
      if (data.token) localStorage.setItem('pn_session', data.token)

      // Bayi statüsünü sunucuya soruyoruz; onaylıysa doğrudan hesap yönetimine (/profil) geçiyoruz.
      const check = await fetch('/api/dealer/prices', { headers: { Authorization: `Bearer ${data.token}` } })
      if (check.ok) {
        window.location.href = '/profil'
      } else {
        localStorage.removeItem('user')
        localStorage.removeItem('pn_session')
        setNotDealer(true)
      }
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const inputClass = 'w-full bg-foreground/5 border border-transparent rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-accent-gold focus:bg-background transition-colors'

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="p-4 rounded-xl flex items-start gap-3 border bg-red-50 border-red-200 text-red-800 text-sm">
          <AlertCircle className="shrink-0 mt-0.5" size={18} />
          <span>{error}</span>
        </div>
      )}

      {notDealer && (
        <div className="p-4 rounded-xl border border-accent-gold/40 bg-accent-gold/10 text-sm text-foreground/80 leading-relaxed">
          {t("Giriş yaptınız, ancak hesabınız henüz bayi olarak onaylanmamış. Bayilik için", "You are signed in, but your account has not yet been approved as a dealer. For dealership, you can fill in the", "لقد سجلت الدخول، لكن حسابك لم يُعتمد كوكيل بعد. للوكالة يمكنك ملء")}{' '}
          <Link href="/kurumsal/bayilik" className="text-accent-gold font-medium hover:underline">{t("başvuru formunu", "application form", "نموذج الطلب")}</Link>{' '}
          {t("doldurabilirsiniz; onaylandığında bayi fiyatları otomatik olarak açılır.", "; once approved, dealer prices open automatically.", "؛ وعند الموافقة تُفعَّل أسعار الوكلاء تلقائيًا.")}
        </div>
      )}

      <div>
        <label htmlFor="dealerEmail" className="block text-xs font-medium uppercase tracking-widest text-foreground/50 mb-2">{t("E-posta", "Email", "البريد الإلكتروني")}</label>
        <input id="dealerEmail" type="email" required value={email} onChange={e => setEmail(e.target.value)} className={inputClass} />
      </div>
      <div>
        <label htmlFor="dealerPassword" className="block text-xs font-medium uppercase tracking-widest text-foreground/50 mb-2">{t("Şifre", "Password", "كلمة المرور")}</label>
        <input id="dealerPassword" type="password" required value={password} onChange={e => setPassword(e.target.value)} className={inputClass} />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full bg-foreground text-background py-3 rounded-full text-sm font-medium hover:bg-accent-gold transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
      >
        {loading ? <Loader2 size={18} className="animate-spin" /> : t("Bayi Olarak Giriş Yap", "Sign In as Dealer", "تسجيل الدخول كوكيل")}
      </button>

      <div className="relative flex items-center py-1">
        <div className="flex-grow border-t border-foreground/10" />
        <span className="px-3 text-[11px] uppercase tracking-widest text-foreground/40">{t("veya", "or", "أو")}</span>
        <div className="flex-grow border-t border-foreground/10" />
      </div>

      <a
        href="/api/auth/google?source=dealer"
        className="w-full border border-foreground/15 bg-background hover:bg-foreground/5 text-foreground py-3 rounded-full text-sm font-medium transition-colors flex items-center justify-center gap-2.5"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
          <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
          <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
          <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
          <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
        </svg>
        {t("Google ile Giriş Yap", "Continue with Google", "المتابعة باستخدام Google")}
      </a>

      <p className="text-center text-xs text-foreground/50 pt-2">
        {t("Hesabınız yok mu? Önce", "Don't have an account? First", "ليس لديك حساب؟ أولًا")} <Link href="/hesap" className="text-accent-gold hover:underline">{t("üye olun", "sign up", "سجّل")}</Link>{t(", ardından bayilik başvurusu yapın.", ", then apply for dealership.", "، ثم قدّم طلب الوكالة.")}
      </p>
    </form>
  )
}
