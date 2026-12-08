'use client'

import { useState } from 'react'
import { Download, Loader2 } from 'lucide-react'
import { useDealer } from '@/contexts/DealerContext'
import { useT } from '@/lib/i18n'

// Yalnız bayi hesabında görünür. İstek oturum token'ı taşıdığı için düz bağlantı kullanılamaz.
export default function DealerCatalogCard() {
  const t = useT()
  const { isDealer } = useDealer()
  const [loading, setLoading] = useState<'tr' | 'en' | null>(null)
  const [failed, setFailed] = useState(false)

  if (!isDealer) return null

  const download = async (lang: 'tr' | 'en') => {
    setLoading(lang)
    setFailed(false)
    try {
      const res = await fetch(`/api/dealer/catalog?lang=${lang}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('pn_session')}` },
      })
      if (!res.ok) throw new Error(String(res.status))
      const url = URL.createObjectURL(await res.blob())
      const a = document.createElement('a')
      a.href = url
      a.download = lang === 'tr' ? 'PN-Parfum-Fiyatli-Katalog.pdf' : 'PN-Parfume-Price-Catalogue.pdf'
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 10000)
    } catch {
      setFailed(true)
    } finally {
      setLoading(null)
    }
  }

  return (
    // relative z-10 + dolu zemin: alttaki cüzdan kartının dönen çerçevesi üstüne taşmasın.
    <div className="relative z-10 bg-background border border-foreground/10 rounded-3xl p-8">
      <p className="text-xs uppercase tracking-widest text-accent-gold font-bold mb-2">{t('Bayilere Özel', 'Dealers Only', 'للوكلاء فقط')}</p>
      <h3 className="text-xl font-light text-foreground mb-1.5">{t('Fiyatlı Katalog', 'Price Catalogue', 'كتالوج الأسعار')}</h3>
      <p className="text-xs text-foreground/70 font-light mb-4">
        {t('Güncel toptan fiyat kataloğunu PDF olarak indirin.', 'Download the current wholesale price catalogue as a PDF.', 'نزّل كتالوج أسعار الجملة الحالي بصيغة PDF.')}
      </p>
      <div className="flex flex-col sm:flex-row gap-3">
        {(['tr', 'en'] as const).map((lang) => (
          <button
            key={lang}
            onClick={() => download(lang)}
            disabled={loading !== null}
            className="bg-foreground text-background px-5 py-3 rounded-xl text-xs font-medium hover:bg-accent-gold transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading === lang ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
            {lang === 'tr' ? 'Türkçe PDF' : 'English PDF'}
          </button>
        ))}
      </div>
      {failed && (
        <p role="status" className="mt-3 text-xs text-red-700">
          {t('Katalog indirilemedi. Çıkış yapıp tekrar giriş yapın ya da biraz sonra deneyin.', 'The catalogue could not be downloaded. Sign in again or try shortly.', 'تعذّر تنزيل الكتالوج. سجّل الدخول مجددًا أو حاول لاحقًا.')}
        </p>
      )}
    </div>
  )
}
