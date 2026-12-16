import { NextResponse } from 'next/server'
import { signToken } from '@/lib/sessionAuth'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim()
  const url = new URL(req.url)
  const origin = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') || url.origin

  if (!clientId) {
    return NextResponse.redirect(`${origin}/hesap?google_error=not_configured`)
  }

  const ref = url.searchParams.get('ref')?.trim() || ''
  const source = url.searchParams.get('source') === 'dealer' ? 'dealer' : 'retail'
  const state = signToken({ type: 'google_oauth', ref, source }, 10 * 60 * 1000)
  const redirectUri = `${origin}/api/auth/google/callback`

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    prompt: 'select_account',
  })

  return NextResponse.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`)
}
