'use client'

import { useState } from 'react'
import { Loader2 } from 'lucide-react'

export const authInput =
  'w-full bg-background border border-foreground/10 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-accent-gold transition-colors'
export const authButton =
  'flex w-full items-center justify-center rounded-full bg-foreground px-8 py-3 text-sm font-medium text-background transition-colors hover:bg-accent-gold disabled:opacity-50'

const T = {
  tr: { password: 'Yeni şifre (en az 6 karakter)', again: 'Şifre tekrar', mismatch: 'Şifreler eşleşmiyor.', short: 'Şifre en az 6 karakter olmalıdır.' },
  en: { password: 'New password (at least 6 characters)', again: 'Repeat password', mismatch: 'Passwords do not match.', short: 'Password must be at least 6 characters.' },
}

// İki kez şifre girilen form; aktivasyon ve şifre yenileme ortak kullanır.
export default function PasswordForm({ lang, submitLabel, onSubmit }: { lang: 'tr' | 'en'; submitLabel: string; onSubmit: (password: string) => Promise<void> }) {
  const t = T[lang]
  const [password, setPassword] = useState('')
  const [again, setAgain] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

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
      <input type="password" autoComplete="new-password" required aria-label={t.password} placeholder={t.password} className={authInput} value={password} onChange={(e) => setPassword(e.target.value)} />
      <input type="password" autoComplete="new-password" required aria-label={t.again} placeholder={t.again} className={authInput} value={again} onChange={(e) => setAgain(e.target.value)} />
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <button type="submit" disabled={loading} className={authButton}>
        {loading ? <Loader2 size={18} className="animate-spin" /> : submitLabel}
      </button>
    </form>
  )
}
