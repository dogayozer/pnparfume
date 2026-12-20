'use client'

import { useEffect, useState } from 'react'
import { AlertTriangle, X } from 'lucide-react'

export interface ConfirmOptions {
  title?: string
  confirmLabel?: string
  cancelLabel?: string
  tone?: 'danger' | 'default'
}

type PendingConfirm = {
  message: string
  options: ConfirmOptions
  resolve: (value: boolean) => void
}

type Listener = (item: PendingConfirm | null) => void

let currentListener: Listener | null = null

/**
 * Tarayıcının yerel confirm() penceresi yerine modern onay modalı açar.
 * Kullanım: if (!(await adminConfirm('Silmek istediğinize emin misiniz?'))) return
 * Not: Admin sayfası kökünde <AdminConfirmHost /> bileşeninin mount edilmiş olması gerekir.
 */
export function adminConfirm(message: string, options: ConfirmOptions = {}): Promise<boolean> {
  if (!currentListener) {
    // Güvenli yedek: host henüz mount edilmediyse yerel confirm kullan
    return Promise.resolve(typeof window !== 'undefined' ? window.confirm(message) : false)
  }
  return new Promise((resolve) => {
    currentListener?.({ message, options, resolve })
  })
}

export function AdminConfirmHost() {
  const [pending, setPending] = useState<PendingConfirm | null>(null)

  useEffect(() => {
    currentListener = setPending
    return () => {
      if (currentListener === setPending) currentListener = null
    }
  }, [])

  useEffect(() => {
    if (!pending) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        pending.resolve(false)
        setPending(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [pending])

  if (!pending) return null

  const { message, options, resolve } = pending
  const isDanger = (options.tone ?? 'danger') === 'danger'
  const title = options.title ?? (isDanger ? 'İşlemi Onayla' : 'Onay Gerekiyor')
  const confirmLabel = options.confirmLabel ?? (isDanger ? 'Evet, Onayla' : 'Onayla')
  const cancelLabel = options.cancelLabel ?? 'Vazgeç'

  const close = (result: boolean) => {
    resolve(result)
    setPending(null)
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
      onClick={() => close(false)}
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-confirm-title"
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 p-5 border-b border-zinc-100 dark:border-zinc-800">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                isDanger
                  ? 'bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400'
                  : 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400'
              }`}
            >
              <AlertTriangle size={19} />
            </div>
            <h3 id="admin-confirm-title" className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => close(false)}
            className="text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors p-1 rounded-lg"
            aria-label="Kapat"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5 text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed whitespace-pre-line">
          {message}
        </div>

        <div className="flex items-center justify-end gap-2.5 px-5 py-4 bg-zinc-50 dark:bg-zinc-950/60 border-t border-zinc-100 dark:border-zinc-800">
          <button
            type="button"
            onClick={() => close(false)}
            className="px-4 py-2 rounded-xl text-sm font-medium text-zinc-700 dark:text-zinc-300 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            autoFocus
            onClick={() => close(true)}
            className={`px-4 py-2 rounded-xl text-sm font-medium text-white transition-colors ${
              isDanger
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-zinc-900 hover:bg-zinc-800 dark:bg-amber-600 dark:hover:bg-amber-500'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
