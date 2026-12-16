import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyToken } from '@/lib/sessionAuth'
import { signCustomerToken } from '@/lib/customerAuth'

export const dynamic = 'force-dynamic'

function generateReferralCode(name: string): string {
  const clean = name.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4) || 'PN'
  const rnd = Math.floor(1000 + Math.random() * 9000)
  return `${clean}${rnd}`
}

export async function GET(req: Request) {
  const url = new URL(req.url)
  const origin = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') || url.origin
  const code = url.searchParams.get('code')
  const stateToken = url.searchParams.get('state')
  const errParam = url.searchParams.get('error')

  if (errParam || !code || !stateToken) {
    return NextResponse.redirect(`${origin}/hesap?google_error=cancelled`)
  }

  const statePayload = verifyToken<{ type: string; ref?: string; source?: string }>(stateToken)
  if (!statePayload || statePayload.type !== 'google_oauth') {
    return NextResponse.redirect(`${origin}/hesap?google_error=invalid_state`)
  }

  const clientId = process.env.GOOGLE_CLIENT_ID?.trim()
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim()
  if (!clientId || !clientSecret) {
    return NextResponse.redirect(`${origin}/hesap?google_error=not_configured`)
  }

  const redirectUri = `${origin}/api/auth/google/callback`

  try {
    // 1) Exchange code for access_token
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }).toString(),
    })

    if (!tokenRes.ok) {
      return NextResponse.redirect(`${origin}/hesap?google_error=token_failed`)
    }
    const tokenJson = (await tokenRes.json()) as { access_token?: string }
    if (!tokenJson.access_token) {
      return NextResponse.redirect(`${origin}/hesap?google_error=token_failed`)
    }

    // 2) Fetch Google userinfo
    const userRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    })
    if (!userRes.ok) {
      return NextResponse.redirect(`${origin}/hesap?google_error=userinfo_failed`)
    }
    const gUser = (await userRes.json()) as {
      email?: string
      email_verified?: boolean
      name?: string
      given_name?: string
      family_name?: string
    }

    const email = gUser.email?.trim().toLowerCase()
    if (!email || !gUser.email_verified) {
      return NextResponse.redirect(`${origin}/hesap?google_error=email_unverified`)
    }

    const displayName =
      gUser.name?.trim() ||
      [gUser.given_name, gUser.family_name].filter(Boolean).join(' ').trim() ||
      email.split('@')[0]

    // 3) Find or create customer
    let customer =
      (await prisma.customer.findUnique({ where: { email } })) ??
      (
        await prisma.customer.findMany({
          where: { email: { equals: email, mode: 'insensitive' } },
        })
      ).find((c: { email: string }) => c.email.toLowerCase() === email)

    let referralApplied = false

    if (customer) {
      customer = await prisma.customer.update({
        where: { id: customer.id },
        data: {
          lastLogin: new Date(),
          ...(!customer.name ? { name: displayName } : {}),
        },
      })
    } else {
      const refCode = statePayload.ref?.trim() || ''
      let validReferrerId: string | null = null
      let validReferrerCode: string | null = null

      if (refCode) {
        const referrer = await prisma.customer.findFirst({
          where: { referral_code: { equals: refCode, mode: 'insensitive' } },
          select: { id: true, referral_code: true },
        })
        if (referrer) {
          validReferrerId = referrer.id
          validReferrerCode = referrer.referral_code
        }
      }

      customer = await prisma.customer.create({
        data: {
          email,
          name: displayName,
          email_opt_in: true,
          referral_code: generateReferralCode(displayName),
          referredByCode: validReferrerCode,
          lastLogin: new Date(),
        },
      })

      // İlk üyelik hoş geldin kuponu
      const welcomeCode = `HOSGELDIN${Math.floor(1000 + Math.random() * 9000)}`
      await prisma.coupon.create({
        data: {
          code: welcomeCode,
          discount_type: 'percentage',
          value: 10,
          ownerId: customer.id,
          source: 'system',
          usage_limit: 1,
          expiresAt: new Date(Date.now() + 90 * 86400_000),
        },
      })

      if (validReferrerId) {
        referralApplied = true
        const refNewCode = `DAVET${Math.floor(1000 + Math.random() * 9000)}`
        await prisma.coupon.create({
          data: {
            code: refNewCode,
            discount_type: 'fixed',
            value: 90,
            ownerId: customer.id,
            source: 'referral',
            usage_limit: 1,
            expiresAt: new Date(Date.now() + 90 * 86400_000),
          },
        })
      }
    }

    if (statePayload.source === 'dealer' && !customer.is_dealer) {
      return NextResponse.redirect(`${origin}/bayi-girisi?dealer_error=not_dealer`)
    }
    if (statePayload.source !== 'dealer' && customer.is_dealer) {
      return NextResponse.redirect(`${origin}/hesap?google_error=dealer_only`)
    }

    const userWithoutPassword = { ...customer, password: null }
    const token = signCustomerToken(customer.id)

    // 4) İstemci localStorage oturumunu kurup /profil'e yönlendir
    const safeUserJson = JSON.stringify(userWithoutPassword).replace(/</g, '\\u003c')
    const safeTokenJson = JSON.stringify(token)
    const html = `<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><title>Yönlendiriliyor...</title></head>
<body style="font-family:sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;color:#333;">
  <p>Google ile giriş tamamlanıyor, lütfen bekleyin...</p>
  <script>
    try {
      localStorage.setItem('user', ${JSON.stringify(safeUserJson)});
      localStorage.setItem('pn_session', ${safeTokenJson});
      ${referralApplied ? "localStorage.removeItem('pn_referral_code');" : ''}
    } catch (e) {}
    window.location.replace('/profil');
  </script>
</body></html>`

    return new NextResponse(html, {
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
    })
  } catch (e) {
    console.error('Google OAuth callback error:', e)
    return NextResponse.redirect(`${origin}/hesap?google_error=server_error`)
  }
}
