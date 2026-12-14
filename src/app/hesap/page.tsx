'use client'

import Link from 'next/link'
import { useT, useLang } from '@/lib/i18n'
import { ArrowLeft, Eye, EyeOff, Copy, Check } from 'lucide-react'
import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'

// useSearchParams() bir Suspense sınırı içinde olmadan build'i kırıyordu ("Error
// occurred prerendering page /hesap") — Next.js bunu statik olarak önceden
// oluşturamıyor. Asıl sayfayı ayrı bir bileşene taşıyıp dışarıdan Suspense'e sarıyoruz.
export default function AccountPage() {
  return (
    <Suspense fallback={null}>
      <AccountPageInner />
    </Suspense>
  )
}

function AccountPageInner() {
  const t = useT()
  const lang = useLang()
  // Login State
  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [showLoginPwd, setShowLoginPwd] = useState(false)
  const [loginLoading, setLoginLoading] = useState(false)
  const [loginError, setLoginError] = useState('')

  // Signup State
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')

  // QR kutu sayfasından (/hosgeldin) "Kurucu Üyeliğimi Tamamla" ile gelen müşterinin
  // az önce bıraktığı telefon numarasını burada tekrar yazdırmıyoruz — form baştan
  // dolu geliyor, "üyelik formunu doldurmaktan üşenme" sürtünmesini azaltıyor.
  const searchParams = useSearchParams()
  useEffect(() => {
    const qrPhone = searchParams.get('phone')
    if (qrPhone) setPhone(qrPhone)
  }, [searchParams])

  const [birthYear, setBirthYear] = useState('')
  const [birthMonthDay, setBirthMonthDay] = useState('')
  const [profession, setProfession] = useState('')
  const [referralCodeInput, setReferralCodeInput] = useState('')

  // Navbar zaten ?ref= veya ?elci= linkiyle gelenlerin kodunu localStorage'a
  // yazıyor (pn_referral_code) — üyelik formunda varsa otomatik dolduruyoruz,
  // kullanıcı isterse elle de değiştirebilir/silebilir.
  useEffect(() => {
    try {
      const saved = localStorage.getItem('pn_referral_code')
      if (saved) setReferralCodeInput(saved)
    } catch {}
  }, [])
  
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [showRegPwd, setShowRegPwd] = useState(false)
  const [showRegPwdConfirm, setShowRegPwdConfirm] = useState(false)
  
  const [termsConsent, setTermsConsent] = useState(false)
  const [emailConsent, setEmailConsent] = useState(false)
  const [smsConsent, setSmsConsent] = useState(false)
  const [wantsSalesRep, setWantsSalesRep] = useState(false)
  
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [couponCode, setCouponCode] = useState('')
  const [ownReferralCode, setOwnReferralCode] = useState('')
  const [referralBonusApplied, setReferralBonusApplied] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const gErr = new URLSearchParams(window.location.search).get('google_error')
    if (!gErr) return
    const msg =
      gErr === 'not_configured'
        ? t('Google ile giriş henüz yapılandırılmadı.', 'Google Sign-In is not configured yet.', 'تسجيل الدخول عبر Google غير مُعد بعد.')
        : gErr === 'cancelled'
        ? t('Google girişi iptal edildi.', 'Google sign-in was cancelled.', 'تم إلغاء تسجيل الدخول عبر Google.')
        : t('Google ile giriş başarısız oldu, lütfen tekrar deneyin.', 'Google sign-in failed, please try again.', 'فشل تسجيل الدخول عبر Google، يرجى المحاولة مرة أخرى.')
    setLoginError(msg)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleGoogleAuth = () => {
    const storedRef = referralCodeInput.trim() || localStorage.getItem('pn_referral_code') || ''
    const q = storedRef ? `?ref=${encodeURIComponent(storedRef)}` : ''
    window.location.href = `/api/auth/google${q}`
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoginError('')
    
    if (!loginEmail || !loginPassword) {
      setLoginError(t("Lütfen e-posta ve şifrenizi girin.", "Please enter your email and password.", "يرجى إدخال البريد الإلكتروني وكلمة المرور."))
      return
    }

    setLoginLoading(true)
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword })
      })
      
      const data = await res.json()
      
      if (!res.ok) {
        throw new Error(data.error || t("Giriş yapılamadı.", "Could not sign in.", "تعذّر تسجيل الدخول."))
      }
      
      localStorage.setItem('user', JSON.stringify(data.user))
      // Bu token olmadan /api/user/* ve ilişkili uçlar artık isteği reddediyor —
      // hesap sahipliği artık gerçekten doğrulanıyor (bkz. src/lib/customerAuth.ts).
      if (data.token) localStorage.setItem('pn_session', data.token)
      window.location.href = '/profil'
    } catch (err: any) {
      setLoginError(err.message)
    } finally {
      setLoginLoading(false)
    }
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    
    if (!firstName || !lastName || !email || !password || !passwordConfirm || !birthYear) {
      setError(t("Lütfen tüm zorunlu alanları (Doğum Yılı dahil) doldurun.", "Please fill in all required fields (including Birth Year).", "يرجى ملء جميع الحقول المطلوبة (بما في ذلك سنة الميلاد)."))
      return
    }
    
    if (password !== passwordConfirm) {
      setError(t("Şifreler birbiriyle eşleşmiyor.", "Passwords do not match.", "كلمتا المرور غير متطابقتين."))
      return
    }

    if (password.length < 6) {
      setError(t("Şifre en az 6 karakter olmalıdır.", "Password must be at least 6 characters.", "يجب ألا تقل كلمة المرور عن 6 أحرف."))
      return
    }

    if (!termsConsent) {
      setError(t("Üyelik Koşulları ve Kişisel Verilerimin Korunması metinlerini onaylamanız gerekmektedir.", "You must accept the Membership Terms and the Personal Data Protection text.", "يجب الموافقة على شروط العضوية ونص حماية البيانات الشخصية."))
      return
    }

    setLoading(true)
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName, lastName, email, phone,
          birthYear: parseInt(birthYear),
          birthDate: birthMonthDay || null,
          profession: profession || null,
          password, emailConsent, smsConsent,
          referralCode: referralCodeInput.trim() || null,
          wantsSalesRep
        })
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || t("Kayıt sırasında bir hata oluştu.", "An error occurred during registration.", "حدث خطأ أثناء التسجيل."))
      }

      // Auto login after register
      localStorage.setItem('user', JSON.stringify(data.user))
      if (data.token) localStorage.setItem('pn_session', data.token)
      // Referans kodu kullanıldıysa artık gereksiz — bir sonraki siparişte tekrar
      // uygulanıp mükerrer bonusa yol açmasın diye temizliyoruz.
      if (data.referralBonusApplied) localStorage.removeItem('pn_referral_code')
      setSuccess(true)
      setCouponCode(data.coupon)
      setOwnReferralCode(data.user?.referral_code || '')
      setReferralBonusApplied(Boolean(data.referralBonusApplied))
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const copyCode = () => {
    navigator.clipboard.writeText(couponCode)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="min-h-[calc(100vh-80px)] bg-background pt-10 pb-20 relative">
      <div className="max-w-5xl mx-auto px-6">
        <Link href="/" className="inline-flex items-center text-sm font-medium text-accent-gold hover:text-accent-rose transition-colors mb-12">
          <ArrowLeft size={16} className="mr-2" /> Ana Sayfaya Dön
        </Link>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-16 md:gap-24 relative items-start">
          
          {/* Giriş Yap */}
          <div className="flex flex-col">
            <h1 className="text-3xl font-light tracking-wide mb-10">{t("Giriş Yap", "Sign In", "تسجيل الدخول")}</h1>
            
            <form onSubmit={handleLogin} className="space-y-8 flex-1 flex flex-col">
              {loginError && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-600 p-4 rounded-xl text-sm">
                  {loginError}
                </div>
              )}
              <div className="flex flex-col">
                <label htmlFor="loginEmail" className="text-xs uppercase tracking-widest text-foreground/60 mb-2">{t("E-posta adresi", "Email address", "البريد الإلكتروني")}</label>
                <input 
                  id="loginEmail"
                  name="email"
                  type="email" 
                  autoComplete="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="w-full bg-transparent border-b border-foreground/20 py-2 focus:outline-none focus:border-accent-gold transition-colors"
                  placeholder="isim@ornek.com"
                />
              </div>
              
              <div className="flex flex-col">
                <label htmlFor="loginPassword" className="text-xs uppercase tracking-widest text-foreground/60 mb-2">{t("Şifre", "Password", "كلمة المرور")}</label>
                <div className="relative">
                  <input 
                    id="loginPassword"
                    name="password"
                    type={showLoginPwd ? "text" : "password"}
                    autoComplete="current-password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full bg-transparent border-b border-foreground/20 py-2 focus:outline-none focus:border-accent-gold transition-colors pr-10"
                    placeholder="••••••••"
                  />
                  <button type="button" onClick={() => setShowLoginPwd(!showLoginPwd)} className="absolute right-0 top-2 text-foreground/40 hover:text-foreground transition-colors">
                    {showLoginPwd ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
              
              <div className="flex justify-start">
                <a href="/hesap/sifre" className="text-xs underline text-foreground/60 hover:text-accent-rose transition-colors">{t("Şifreni mi unuttun?", "Forgot your password?", "هل نسيت كلمة المرور؟")}</a>
              </div>
              
              <div className="pt-6 mt-auto space-y-3">
                <button type="submit" disabled={loginLoading} className="w-full bg-foreground text-background py-4 uppercase tracking-widest text-sm font-medium hover:bg-accent-gold transition-colors disabled:opacity-50">
                  {loginLoading ? t("Giriş Yapılıyor...", "Signing in...", "جارٍ تسجيل الدخول...") : t("Giriş Yap", "Sign In", "تسجيل الدخول")}
                </button>
                <div className="relative flex items-center py-1">
                  <div className="flex-grow border-t border-foreground/10"></div>
                  <span className="flex-shrink mx-3 text-[11px] uppercase tracking-widest text-foreground/40">{t("veya", "or", "أو")}</span>
                  <div className="flex-grow border-t border-foreground/10"></div>
                </div>
                <button
                  type="button"
                  onClick={handleGoogleAuth}
                  className="w-full border border-foreground/20 bg-white/80 hover:bg-white text-foreground py-3.5 text-sm font-medium transition-colors flex items-center justify-center gap-3"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"/>
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"/>
                    <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"/>
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"/>
                  </svg>
                  {t("Google ile Devam Et", "Continue with Google", "المتابعة باستخدام Google")}
                </button>
              </div>
            </form>
          </div>
          
          {/* Divider on desktop */}
          <div className="hidden md:block absolute left-1/2 top-4 bottom-4 w-px bg-foreground/10 -translate-x-1/2"></div>
          
          {/* Üye Ol */}
          <div className="flex flex-col h-full">
            <h1 className="text-3xl font-light tracking-wide mb-6">{t("Üye Ol", "Create Account", "إنشاء حساب")}</h1>
            {!success && (
              <div className="mb-8">
                <button
                  type="button"
                  onClick={handleGoogleAuth}
                  className="w-full border border-foreground/20 bg-white/80 hover:bg-white text-foreground py-3.5 text-sm font-medium transition-colors flex items-center justify-center gap-3"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"/>
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"/>
                    <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"/>
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"/>
                  </svg>
                  {t("Google ile Hızlı Üye Ol", "Sign up with Google", "التسجيل السريع عبر Google")}
                </button>
                <div className="relative flex items-center pt-5">
                  <div className="flex-grow border-t border-foreground/10"></div>
                  <span className="flex-shrink mx-3 text-[11px] uppercase tracking-widest text-foreground/40">{t("veya e-posta ile", "or with email", "أو بالبريد الإلكتروني")}</span>
                  <div className="flex-grow border-t border-foreground/10"></div>
                </div>
              </div>
            )}
            
            {success ? (
              <div className="flex-1 flex flex-col justify-center items-center text-center space-y-6">
                <div className="w-16 h-16 rounded-full bg-accent-gold/20 flex items-center justify-center text-accent-gold mb-4">
                  <Check size={32} />
                </div>
                <h2 className="text-2xl font-light">{t("Aramıza Hoş Geldiniz!", "Welcome to the Club!", "أهلًا بك بيننا!")}</h2>
                <p className="text-foreground/70 leading-relaxed max-w-sm">
                  {t("Üyeliğiniz başarıyla oluşturuldu ve sisteme giriş yapıldı. PN Parfüm ayrıcalıklarını keşfetmeye başlayabilirsiniz.", "Your account has been created and you are signed in. You can start exploring PN Parfüm privileges.", "تم إنشاء حسابك وتسجيل دخولك. يمكنك البدء باكتشاف مزايا PN Parfüm.")}
                </p>
                <div className="bg-foreground/5 p-6 rounded-2xl border border-foreground/10 w-full mt-4">
                  <p className="text-sm uppercase tracking-widest text-foreground/60 mb-2">{t("İlk Üyeliğe Özel Kuponunuz", "Your First-Membership Coupon", "قسيمتك الخاصة بأول عضوية")}</p>
                  
                  <div className="flex items-center justify-center gap-4 mt-2">
                    <p className="text-3xl font-medium tracking-wider text-accent-gold">{couponCode}</p>
                    <button 
                      onClick={copyCode}
                      className="w-10 h-10 bg-foreground/10 text-foreground rounded-lg flex items-center justify-center hover:bg-accent-gold hover:text-white transition-colors"
                      title={t("Kodu Kopyala", "Copy code", "نسخ الرمز")}
                    >
                      {copied ? <Check size={18} /> : <Copy size={18} />}
                    </button>
                  </div>
                  {copied && <p className="text-xs text-accent-gold mt-2">{t("Kopyalandı!", "Copied!", "تم النسخ!")}</p>}
                </div>

                {referralBonusApplied && (
                  <div className="bg-accent-gold/10 border border-accent-gold/20 p-4 rounded-2xl w-full text-sm text-foreground/80">
                    🎁 {t("Referans kodu kullanıldı — sizi davet eden üye de bir indirim kuponu kazandı, size özel ek bir kupon da hesabınıza tanımlandı. İkisini de", "Referral code used — the member who invited you earned a discount coupon, and an extra coupon was added to your account. You can see both on your", "تم استخدام رمز الإحالة — ربح العضو الذي دعاك قسيمة خصم، وأُضيفت قسيمة إضافية إلى حسابك. يمكنك رؤية الاثنتين في")} <Link href="/profil" className="underline underline-offset-4 text-accent-gold">{t("Profilim", "Profile", "ملفي الشخصي")}</Link> {t("sayfasından görebilirsiniz.", "page.", "صفحة.")}
                  </div>
                )}

                {ownReferralCode && (
                  <div className="bg-foreground/5 p-5 rounded-2xl border border-foreground/10 w-full">
                    <p className="text-xs uppercase tracking-widest text-foreground/60 mb-1">{t("Kendi Referans Kodunuz", "Your Own Referral Code", "رمز الإحالة الخاص بك")}</p>
                    <p className="text-lg font-medium tracking-wider text-accent-gold font-mono">{ownReferralCode}</p>
                    <p className="text-[11px] text-foreground/50 mt-1">{t("Arkadaşlarınıza bu kodu verin, ikiniz de kazanın.", "Give this code to your friends, you both win.", "أعطِ هذا الرمز لأصدقائك، وستربحان معًا.")}</p>
                  </div>
                )}

                <Link href="/profil" className="mt-8 border border-foreground text-foreground px-8 py-3 uppercase tracking-widest text-sm font-medium hover:bg-foreground hover:text-background transition-colors inline-block">
                  {t("Profilime Git", "Go to My Profile", "انتقل إلى ملفي الشخصي")}
                </Link>
              </div>
            ) : (
            <form onSubmit={handleRegister} className="space-y-8 flex-1 flex flex-col">
              {error && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-600 p-4 rounded-xl text-sm">
                  {error}
                </div>
              )}
              <div className="grid grid-cols-2 gap-6">
                <div className="flex flex-col">
                  <label htmlFor="firstName" className="text-xs uppercase tracking-widest text-foreground/60 mb-2">{t("Ad", "First name", "الاسم")}</label>
                  <input 
                    id="firstName"
                    name="firstName"
                    autoComplete="given-name"
                    type="text" 
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full bg-transparent border-b border-foreground/20 py-2 focus:outline-none focus:border-accent-gold transition-colors"
                  />
                </div>
                <div className="flex flex-col">
                  <label htmlFor="lastName" className="text-xs uppercase tracking-widest text-foreground/60 mb-2">{t("Soyad", "Last name", "اللقب")}</label>
                  <input 
                    id="lastName"
                    name="lastName"
                    autoComplete="family-name"
                    type="text" 
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full bg-transparent border-b border-foreground/20 py-2 focus:outline-none focus:border-accent-gold transition-colors"
                  />
                </div>
              </div>
              
              <div className="flex flex-col">
                <label htmlFor="registerEmail" className="text-xs uppercase tracking-widest text-foreground/60 mb-2">E-posta adresi</label>
                <input 
                  id="registerEmail"
                  name="registerEmail"
                  autoComplete="email"
                  type="email" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-transparent border-b border-foreground/20 py-2 focus:outline-none focus:border-accent-gold transition-colors"
                />
              </div>
              
              <div className="flex flex-col">
                <label htmlFor="registerPhone" className="text-xs uppercase tracking-widest text-foreground/60 mb-2">{t("Telefon Numarası", "Phone number", "رقم الهاتف")}</label>
                <input 
                  id="registerPhone"
                  name="registerPhone"
                  autoComplete="tel"
                  type="tel" 
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-transparent border-b border-foreground/20 py-2 focus:outline-none focus:border-accent-gold transition-colors"
                  placeholder={t("0 (5XX) XXX XX XX", "+XX XXX XXX XXXX", "+XX XXX XXX XXXX")}
                />
              </div>

              <div className="bg-accent-gold/5 border border-accent-gold/15 rounded-2xl px-4 py-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-accent-gold mb-1.5">
                  Satın Al &rarr; Memnun Ol &rarr; Tavsiye Et &rarr; Kazan
                </p>
                <p className="text-[11px] text-foreground/60 leading-relaxed">
                  Kazandığınız kuponları ürüne dönüştürebilir, yeni gelen kokularımızı satışa çıkmadan önce test etme şansını yakalayabilirsiniz.
                </p>
              </div>

              <div className="flex flex-col">
                <label htmlFor="referralCode" className="text-xs uppercase tracking-widest text-foreground/60 mb-2 flex items-center justify-between">
                  {t("Referans Kodu veya Telefon Numarası", "Referral Code or Phone Number", "رمز الإحالة أو رقم الهاتف")} <span className="text-[10px] text-foreground/40 normal-case tracking-normal">{t("Opsiyonel", "Optional", "اختياري")}</span>
                </label>
                <input
                  id="referralCode"
                  name="referralCode"
                  type="text"
                  value={referralCodeInput}
                  onChange={(e) => setReferralCodeInput(e.target.value.toUpperCase())}
                  className="w-full bg-transparent border-b border-foreground/20 py-2 focus:outline-none focus:border-accent-gold transition-colors font-mono tracking-wider"
                  placeholder={t("Örn: 0532 123 45 67 veya PN-AYSE123", "e.g. +90 532 123 45 67 or PN-AYSE123", "مثال: 0532 123 45 67 أو PN-AYSE123")}
                />
                <p className="text-[10px] text-foreground/50 mt-1 leading-tight">{t("Sizi tavsiye eden bir arkadaşınızın telefon numarasını ya da bir elçimizin kodunu girin — ikiniz de hediye kazanır.", "Enter the phone number of the friend who referred you or an ambassador's code — you both win a gift.", "أدخل رقم هاتف صديق رشّحك أو رمز أحد سفرائنا — وستربحان هدية معًا.")}</p>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div className="flex flex-col">
                  <label htmlFor="birthYear" className="text-xs uppercase tracking-widest text-foreground/60 mb-2">{t("Doğum Yılı *", "Birth year *", "سنة الميلاد *")}</label>
                  <input 
                    id="birthYear"
                    name="bday-year"
                    type="number" 
                    min="1920" max="2015"
                    value={birthYear}
                    onChange={(e) => setBirthYear(e.target.value)}
                    className="w-full bg-transparent border-b border-foreground/20 py-2 focus:outline-none focus:border-accent-gold transition-colors"
                    placeholder="YYYY"
                  />
                </div>
                <div className="flex flex-col">
                  <label htmlFor="birthMonthDay" className="text-xs uppercase tracking-widest text-foreground/60 mb-2 flex items-center justify-between">
                    {t("Doğum Günü", "Birthday", "عيد الميلاد")} <span className="text-[10px] text-foreground/40 normal-case tracking-normal">{t("Opsiyonel", "Optional", "اختياري")}</span>
                  </label>
                  <input 
                    id="birthMonthDay"
                    name="bday-day"
                    type="text" 
                    value={birthMonthDay}
                    onChange={(e) => setBirthMonthDay(e.target.value)}
                    className="w-full bg-transparent border-b border-foreground/20 py-2 focus:outline-none focus:border-accent-gold transition-colors"
                    placeholder={t("GG/AA", "DD/MM", "يوم/شهر")}
                  />
                  <p className="text-[10px] text-foreground/50 mt-1 leading-tight">{t("Size özel sürpriz doğum günü ayrıcalıkları için.", "For special birthday surprises.", "لمفاجآت عيد ميلاد خاصة بك.")}</p>
                </div>
              </div>

              <div className="flex flex-col">
                <label htmlFor="profession" className="text-xs uppercase tracking-widest text-foreground/60 mb-2 flex items-center justify-between">
                  {t("Meslek", "Occupation", "المهنة")} <span className="text-[10px] text-foreground/40 normal-case tracking-normal">{t("Opsiyonel", "Optional", "اختياري")}</span>
                </label>
                <input 
                  id="profession"
                  name="organization-title"
                  type="text" 
                  value={profession}
                  onChange={(e) => setProfession(e.target.value)}
                  className="w-full bg-transparent border-b border-foreground/20 py-2 focus:outline-none focus:border-accent-gold transition-colors"
                  placeholder={t("Mimar, Avukat, Tasarımcı vb.", "Architect, Lawyer, Designer, etc.", "مهندس معماري، محامٍ، مصمم، إلخ.")}
                />
                <p className="text-[10px] text-foreground/50 mt-1 leading-tight">{t("Yaşam tarzınıza ve mesleğinize en uygun koku profillerini size önerebilmemiz için.", "So we can recommend the fragrance profiles that best suit your lifestyle and profession.", "لنتمكن من اقتراح ملفات العطور الأنسب لأسلوب حياتك ومهنتك.")}</p>
              </div>
              
              <div className="grid grid-cols-2 gap-6">
                <div className="flex flex-col">
                  <label htmlFor="registerPassword" className="text-xs uppercase tracking-widest text-foreground/60 mb-2">Şifre</label>
                  <div className="relative">
                     <input 
                       id="registerPassword"
                       name="registerPassword"
                       autoComplete="new-password"
                       type={showRegPwd ? "text" : "password"}
                       value={password}
                       onChange={(e) => setPassword(e.target.value)}
                       className="w-full bg-transparent border-b border-foreground/20 py-2 focus:outline-none focus:border-accent-gold transition-colors pr-10"
                     />
                     <button type="button" onClick={() => setShowRegPwd(!showRegPwd)} className="absolute right-0 top-2 text-foreground/40 hover:text-foreground transition-colors">
                       {showRegPwd ? <EyeOff size={18} /> : <Eye size={18} />}
                     </button>
                  </div>
                </div>
                <div className="flex flex-col">
                  <label htmlFor="registerPasswordConfirm" className="text-xs uppercase tracking-widest text-foreground/60 mb-2">{t("Şifre Tekrar", "Confirm password", "تأكيد كلمة المرور")}</label>
                   <div className="relative">
                     <input 
                       id="registerPasswordConfirm"
                       name="registerPasswordConfirm"
                       autoComplete="new-password"
                       type={showRegPwdConfirm ? "text" : "password"}
                       value={passwordConfirm}
                       onChange={(e) => setPasswordConfirm(e.target.value)}
                       className="w-full bg-transparent border-b border-foreground/20 py-2 focus:outline-none focus:border-accent-gold transition-colors pr-10"
                     />
                     <button type="button" onClick={() => setShowRegPwdConfirm(!showRegPwdConfirm)} className="absolute right-0 top-2 text-foreground/40 hover:text-foreground transition-colors">
                       {showRegPwdConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                     </button>
                  </div>
                </div>
              </div>
              
              <div className="space-y-4 pt-2">
                <label className="flex items-start gap-3 cursor-pointer group">
                  <input type="checkbox" checked={termsConsent} onChange={(e) => setTermsConsent(e.target.checked)} className="mt-0.5 w-4 h-4 rounded border-foreground/30 text-accent-gold focus:ring-accent-gold bg-transparent cursor-pointer" />
                  <span className="text-xs text-foreground/80 group-hover:text-foreground transition-colors leading-relaxed">
                    {lang === 'tr' ? (<><a href="#" className="underline hover:text-accent-gold transition-colors">Üyelik Koşulları</a>'nı ve <a href="#" className="underline hover:text-accent-gold transition-colors">Kişisel Verilerimin Korunması</a>'nı kabul ediyorum.</>) : lang === 'ar' ? (<>أوافق على <a href="#" className="underline hover:text-accent-gold transition-colors">شروط العضوية</a> و<a href="#" className="underline hover:text-accent-gold transition-colors">حماية بياناتي الشخصية</a>.</>) : (<>I accept the <a href="#" className="underline hover:text-accent-gold transition-colors">Membership Terms</a> and the <a href="#" className="underline hover:text-accent-gold transition-colors">Personal Data Protection</a> notice.</>)}
                  </span>
                </label>
                <label className="flex items-start gap-3 cursor-pointer group">
                  <input type="checkbox" checked={emailConsent} onChange={(e) => setEmailConsent(e.target.checked)} className="mt-0.5 w-4 h-4 rounded border-foreground/30 text-accent-gold focus:ring-accent-gold bg-transparent cursor-pointer" />
                  <span className="text-xs text-foreground/80 group-hover:text-foreground transition-colors leading-relaxed">
                    {t("Kampanya, duyuru, bilgilendirmelerden", "I would like to be informed about campaigns and announcements by", "أرغب في تلقّي الحملات والإعلانات عبر")} <strong>{t("e-posta", "email", "البريد الإلكتروني")}</strong>{lang === 'tr' ? ' ile haberdar olmak istiyorum.' : '.'}
                  </span>
                </label>
                <label className="flex items-start gap-3 cursor-pointer group">
                  <input type="checkbox" checked={smsConsent} onChange={(e) => setSmsConsent(e.target.checked)} className="mt-0.5 w-4 h-4 rounded border-foreground/30 text-accent-gold focus:ring-accent-gold bg-transparent cursor-pointer" />
                  <span className="text-xs text-foreground/80 group-hover:text-foreground transition-colors leading-relaxed">
                    {t("Kampanya, duyuru, bilgilendirmelerden", "I would like to be informed about campaigns and announcements by", "أرغب في تلقّي الحملات والإعلانات عبر")} <strong>{t("sms", "SMS", "رسالة نصية")}</strong>{lang === 'tr' ? ' ile haberdar olmak istiyorum.' : '.'}
                  </span>
                </label>
                <label className="flex items-start gap-3 cursor-pointer group bg-accent-gold/5 border border-accent-gold/15 rounded-xl px-3 py-2.5 -mx-3">
                  <input type="checkbox" checked={wantsSalesRep} onChange={(e) => setWantsSalesRep(e.target.checked)} className="mt-0.5 w-4 h-4 rounded border-foreground/30 text-accent-gold focus:ring-accent-gold bg-transparent cursor-pointer" />
                  <span className="text-xs text-foreground/80 group-hover:text-foreground transition-colors leading-relaxed">
                    <strong>{t("Satış Temsilcisi olmak istiyorum", "I want to become a Sales Representative", "أرغب في أن أصبح مندوب مبيعات")}</strong> — {t("sizinle iletişime geçelim.", "we'll get in touch with you.", "سنتواصل معك.")}
                  </span>
                </label>
              </div>
              
              <div className="pt-6 mt-auto">
                <button 
                  type="submit" 
                  disabled={loading}
                  className="w-full border border-foreground text-foreground py-4 uppercase tracking-widest text-sm font-medium hover:bg-foreground hover:text-background transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? t("İşleniyor...", "Processing...", "جارٍ المعالجة...") : t("Üye Ol", "Create Account", "إنشاء حساب")}
                </button>
                <p className="text-center text-xs text-foreground/60 mt-4 leading-relaxed">
                  {t("İlk üyelerimize özel", "Your exclusive", "رمز")} <span className="uppercase underline font-bold text-foreground">{t("İNDİRİM KUPONU", "DISCOUNT COUPON", "قسيمة الخصم")}</span> {t("kodunuz kayıt sonrası ekranda verilecektir.", "code will be shown on screen after registration.", "الخاصة بأوائل الأعضاء ستظهر على الشاشة بعد التسجيل.")}
                </p>
              </div>
            </form>
            )}
          </div>
          
        </div>
      </div>
    </div>
  )
}
