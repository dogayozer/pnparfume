import { NextResponse } from 'next/server'
import { completeConnect } from '@/lib/parasutAuth'

// Paraşüt yetkilendirme dönüşü. Admin kimliği burada yok; güvenlik tek kullanımlık, 10 dk geçerli `state` ile sağlanır.
export async function GET(req: Request) {
  const url = new URL(req.url)
  const code = url.searchParams.get('code') ?? ''
  const state = url.searchParams.get('state') ?? ''
  const back = (result: 'connected' | 'error') => NextResponse.redirect(new URL(`/admin?parasut=${result}`, url.origin))
  if (!code || !state) return back('error')
  try {
    await completeConnect({ code, state })
    return back('connected')
  } catch (e) {
    console.error('Parasut callback error:', e instanceof Error ? e.message : 'bilinmeyen hata')
    return back('error')
  }
}
