import { NextResponse } from 'next/server'
import { activate, activationInfo } from '@/lib/catalogRequest'
import { catalogDeps } from '@/lib/catalogDeps'
import { signCustomerToken } from '@/lib/customerAuth'
import { prisma } from '@/lib/prisma'

const noStore = { 'Cache-Control': 'private, no-store' }

export async function GET(request: Request) {
  try {
    const result = await activationInfo(catalogDeps, new URL(request.url).searchParams.get('token') || '')
    return NextResponse.json(result, { status: result.ok ? 200 : 400, headers: noStore })
  } catch (error) {
    console.error('Aktivasyon bilgisi hatası:', error)
    return NextResponse.json({ ok: false, code: 'server' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const { token, password } = await request.json()
    const result = await activate(catalogDeps, String(token || ''), typeof password === 'string' ? password : undefined)
    if (!result.ok) return NextResponse.json(result, { status: 400 })
    if (!result.loginCustomerId) return NextResponse.json({ ok: true }, { headers: noStore })

    const user = await prisma.customer.update({ where: { id: result.loginCustomerId }, data: { lastLogin: new Date() } })
    const { password: _, ...safe } = user
    return NextResponse.json({ ok: true, user: safe, token: signCustomerToken(user.id) }, { headers: noStore })
  } catch (error) {
    console.error('Aktivasyon hatası:', error)
    return NextResponse.json({ ok: false, code: 'server' }, { status: 500 })
  }
}
