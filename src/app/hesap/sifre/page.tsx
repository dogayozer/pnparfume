'use client'

import Link from 'next/link'
import { Suspense, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useLang } from '@/lib/i18n'
import PasswordForm, { authButton, authInput } from '@/components/b2b/PasswordForm'

const T = {
  tr: {
    title: 'Şifre yenileme', ask: 'E-posta adresinizi yazın, size yenileme bağlantısı gönderelim.', email: 'E-posta', send: 'Bağlantı gönder',
    sent: 'Bu adresle bir üyelik varsa yenileme bağlantısı gönderildi. Gelmediyse gereksiz (spam) klasörüne bakın.',
    save: 'Şifremi kaydet', done: 'Şifreniz değişti. Yeni şifrenizle giriş yapabilirsiniz.',
    invalid: 'Bu bağlantı geçersiz, süresi dolmuş ya da kullanılmış. Yeni bir bağlantı isteyin.',
    again: 'Yeni bağlantı iste', login: 'Giriş sayfasına git', error: 'Bir hata oluştu. Lütfen daha sonra tekrar deneyin.',
  },
  en: {
    title: 'Reset password', ask: 'Enter your email and we will send you a reset link.', email: 'Email', send: 'Send link',
    sent: 'If an account exists for this address, a reset link has been sent. Check your spam folder if you cannot see it.',
    save: 'Save password', done: 'Your password has been changed. Sign in with the new one.',
    invalid: 'This link is invalid, expired or already used. Request a new one.',
    again: 'Request a new link', login: 'Go to sign in', error: 'Something went wrong. Please try again later.',
  },
}

function Reset() {
  const params = useSearchParams()
  const siteLang = useLang()
  const token = params.get('token')
  const lang = (params.get('lang') || siteLang) === 'tr' ? 'tr' : 'en'
  const t = T[lang]
  const [email, setEmail] = useState('')
  const [step, setStep] = useState<'form' | 'sent' | 'done' | 'invalid'>('form')
  const [error, setError] = useState('')

  const post = async (body: Record<string, string>) => {
    setError('')
    try {
      const res = await fetch('/api/auth/reset', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      return await res.json()
    } catch {
      return { ok: false }
    }
  }

  const requestLink = async (e: React.FormEvent) => {
    e.preventDefault()
    const data = await post({ email, lang })
    if (data.ok) setStep('sent')
    else setError(t.error)
  }

  const save = async (password: string) => {
    const data = await post({ token: token!, password })
    if (data.ok) setStep('done')
    else if (data.code === 'invalid') setStep('invalid')
    else setError(t.error)
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16 space-y-6" lang={lang}>
      <h1 className="text-3xl font-light">{t.title}</h1>
      {step === 'form' && token && <PasswordForm lang={lang} submitLabel={t.save} onSubmit={save} />}
      {step === 'form' && !token && (
        <form onSubmit={requestLink} className="space-y-4">
          <p className="text-sm text-foreground/70">{t.ask}</p>
          <input type="email" required autoComplete="email" aria-label={t.email} placeholder={t.email} className={authInput} value={email} onChange={(e) => setEmail(e.target.value)} />
          <button type="submit" className={authButton}>{t.send}</button>
        </form>
      )}
      {step !== 'form' && <p className="text-sm text-foreground/70">{t[step]}</p>}
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      {step === 'invalid' && <a href={`/hesap/sifre?lang=${lang}`} className="block text-sm text-accent-gold underline">{t.again}</a>}
      <Link href="/hesap" className="block text-sm text-accent-gold underline">{t.login}</Link>
    </div>
  )
}

export default function ResetPage() {
  return (
    <Suspense fallback={null}>
      <Reset />
    </Suspense>
  )
}
