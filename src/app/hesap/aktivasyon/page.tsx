'use client'

import Link from 'next/link'
import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import PasswordForm, { authButton } from '@/components/b2b/PasswordForm'

const T = {
  tr: {
    title: 'Üyelik aktivasyonu', loading: 'Bağlantı kontrol ediliyor…',
    invalid: 'Bu bağlantı geçersiz, süresi dolmuş ya da daha önce kullanılmış. Üyeliğiniz açıksa giriş yapabilir veya "Şifreni mi unuttun?" ile yeni şifre alabilirsiniz.',
    hello: (n: string) => `Merhaba ${n}, şifrenizi belirleyin; üyeliğiniz ve bayi fiyatlarınız açılsın.`,
    existing: (n: string) => `Merhaba ${n}, bu e-posta ile zaten üyeliğiniz var. Bayi fiyatlarını açmak için onaylayın; şifreniz değişmez.`,
    submit: 'Üyeliğimi aktifleştir', done: 'Bayi fiyatlarınız açıldı. Mevcut şifrenizle giriş yapabilirsiniz.',
    login: 'Giriş sayfasına git', error: 'Bir hata oluştu. Lütfen tekrar deneyin.',
  },
  en: {
    title: 'Account activation', loading: 'Checking the link…',
    invalid: 'This link is invalid, expired or already used. If your account is active, sign in or reset your password.',
    hello: (n: string) => `Hello ${n}, set your password to activate your account and dealer prices.`,
    existing: (n: string) => `Hello ${n}, you already have an account with this email. Confirm to enable dealer prices; your password stays the same.`,
    submit: 'Activate my account', done: 'Dealer prices are enabled. Sign in with your current password.',
    login: 'Go to sign in', error: 'Something went wrong. Please try again.',
  },
}

type State =
  | { step: 'loading' } | { step: 'invalid' } | { step: 'done' }
  | { step: 'ready'; name: string; needsPassword: boolean }

function Activation() {
  const params = useSearchParams()
  const token = params.get('token') || ''
  const lang = params.get('lang') === 'en' ? 'en' : 'tr'
  const t = T[lang]
  const [state, setState] = useState<State>({ step: 'loading' })
  const [error, setError] = useState('')

  useEffect(() => {
    fetch(`/api/catalog-request/activate?token=${encodeURIComponent(token)}`)
      .then((r) => r.json())
      .then((d) => setState(d.ok ? { step: 'ready', name: d.name, needsPassword: d.needsPassword } : { step: 'invalid' }))
      .catch(() => setState({ step: 'invalid' }))
  }, [token])

  const activate = async (password?: string) => {
    setError('')
    try {
      const res = await fetch('/api/catalog-request/activate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      })
      const data = await res.json()
      if (!data.ok) return data.code === 'invalid' ? setState({ step: 'invalid' }) : setError(t.error)
      if (!data.token) return setState({ step: 'done' })
      // /hesap girişiyle aynı oturum anahtarları
      localStorage.setItem('user', JSON.stringify(data.user))
      localStorage.setItem('pn_session', data.token)
      window.location.href = '/profil'
    } catch {
      setError(t.error)
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16 space-y-6" lang={lang}>
      <h1 className="text-3xl font-light">{t.title}</h1>
      {state.step === 'loading' && <p className="text-sm text-foreground/60">{t.loading}</p>}
      {state.step === 'invalid' && <p className="text-sm text-foreground/70">{t.invalid}</p>}
      {state.step === 'done' && <p className="text-sm text-foreground/70">{t.done}</p>}
      {state.step === 'ready' && (
        <>
          <p className="text-sm text-foreground/70">{state.needsPassword ? t.hello(state.name) : t.existing(state.name)}</p>
          {state.needsPassword
            ? <PasswordForm lang={lang} submitLabel={t.submit} onSubmit={activate} />
            : <button type="button" className={authButton} onClick={() => activate()}>{t.submit}</button>}
        </>
      )}
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      {(state.step === 'invalid' || state.step === 'done') && <Link href="/hesap" className="text-sm text-accent-gold underline">{t.login}</Link>}
    </div>
  )
}

export default function ActivationPage() {
  return (
    <Suspense fallback={null}>
      <Activation />
    </Suspense>
  )
}
