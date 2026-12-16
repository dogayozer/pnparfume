import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireCustomer } from '@/lib/customerAuth'

export async function POST(req: Request) {
  const auth = requireCustomer(req)
  if (!auth) return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 })

  try {
    const body = await req.json()
    const cleanCode = String(body?.code || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '')

    if (cleanCode.length < 3 || cleanCode.length > 24) {
      return NextResponse.json(
        { error: 'Kod 3 ile 24 karakter arasında (yalnızca harf, rakam, - ve _) olmalıdır.' },
        { status: 400 }
      )
    }

    const customer = await prisma.customer.findUnique({
      where: { id: auth.id },
      select: { id: true, referral_code: true },
    })
    if (!customer) {
      return NextResponse.json({ error: 'Kullanıcı bulunamadı' }, { status: 404 })
    }

    const oldCode = customer.referral_code
    if (oldCode && oldCode.toUpperCase() === cleanCode) {
      return NextResponse.json({ success: true, referral_code: cleanCode })
    }

    const [existingCustomer, existingCoupon] = await Promise.all([
      prisma.customer.findFirst({
        where: {
          referral_code: { equals: cleanCode, mode: 'insensitive' },
          id: { not: customer.id },
        },
        select: { id: true },
      }),
      prisma.coupon.findFirst({
        where: {
          code: { equals: cleanCode, mode: 'insensitive' },
          ...(oldCode ? { code: { not: oldCode } } : {}),
        },
        select: { id: true, ownerId: true },
      }),
    ])

    if (existingCustomer || (existingCoupon && existingCoupon.ownerId !== customer.id)) {
      return NextResponse.json({ error: `"${cleanCode}" kodu başka bir kullanıcıda kullanımda.` }, { status: 409 })
    }

    await prisma.$transaction(async (tx) => {
      await tx.customer.update({
        where: { id: customer.id },
        data: { referral_code: cleanCode },
      })

      if (oldCode) {
        await tx.coupon.updateMany({
          where: { ownerId: customer.id, code: oldCode },
          data: { code: cleanCode },
        })
        await tx.customer.updateMany({
          where: { referredByCode: oldCode },
          data: { referredByCode: cleanCode },
        })
      }
    })

    return NextResponse.json({ success: true, referral_code: cleanCode })
  } catch (e: any) {
    console.error('Rename referral code error:', e)
    return NextResponse.json({ error: e?.message || 'Kod değiştirilemedi' }, { status: 500 })
  }
}
