'use client'

import { useState } from 'react'
import { Eye, EyeOff, Loader2 } from 'lucide-react'

export const authInput =
  'w-full bg-background border border-foreground/10 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-accent-gold transition-colors'
export const authButton =
  'flex w-full items-center justify-center rounded-full bg-foreground px-8 py-3 text-sm font-medium text-background transition-colors hover:bg-accent-gold disabled:opacity-50'

const T = {
  tr: { password: 'Yeni şifre (en az 6 karakter)', again: 'Şifre tekrar', mismatch: 'Şifreler eşleşmiyor.', short: 'Şifre en az 6 karakter olmalıdır.', show: 'Şifreyi göster', hide: 'Şifreyi gizle' },
  en: { password: 'New password (at least 6 characters)', again: 'Repeat password', mismatch: 'Passwords do not match.', short: 'Password must be at least 6 characters.', show: 'Show password', hide: 'Hide password' },
}

// İki kez şifre girilen form; aktivasyon ve şifre yenileme ortak kullanır.
export default function PasswordForm({ lang, submitLabel, onSubmit }: { lang: 'tr' | 'en'; submitLabel: string; onSubmit: (password: string) => Promise<void> }) {
  const t = T[lang]
  const [password, setPassword] = useState('')
  const [again, setAgain] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [show, setShow] = useState(false)

  const toggle = (
    <button type="button" onClick={() => setShow(!show)} aria-label={show ? t.hide : t.show} className="absolute inset-y-0 right-3 text-foreground/40 hover:text-foreground transition-colors">
      {show ? <EyeOff size={18} /> : <Eye size={18} />}
    </button>
  )

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (password.length < 6) return setError(t.short)
    if (password !== again) return setError(t.mismatch)
    setError('')
    setLoading(true)
    await onSubmit(password)
    setLoading(false)
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="relative">
        <input type={show ? 'text' : 'password'} autoComplete="new-password" autoCapitalize="none" spellCheck={false} required aria-label={t.password} placeholder={t.password} className={`${authInput} pr-11`} value={password} onChange={(e) => setPassword(e.target.value)} />
        {toggle}
      </div>
      <div className="relative">
        <input type={show ? 'text' : 'password'} autoComplete="new-password" autoCapitalize="none" spellCheck={false} required aria-label={t.again} placeholder={t.again} className={`${authInput} pr-11`} value={again} onChange={(e) => setAgain(e.target.value)} />
        {toggle}
      </div>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <button type="submit" disabled={loading} className={authButton}>
        {loading ? <Loader2 size={18} className="animate-spin" /> : submitLabel}
      </button>
    </form>
  )
}
