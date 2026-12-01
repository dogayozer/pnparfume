import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireCustomer } from '@/lib/customerAuth'
import { withCustomerInvoiceInfo } from '@/lib/customerOrder'

export async function POST(request: Request) {
  try {
    const { userId } = await request.json()

    if (!userId) {
      return NextResponse.json({ error: 'Kullanıcı ID gereklidir' }, { status: 400 })
    }

    // Önceden herhangi bir userId gönderildiğinde o müşterinin TÜM siparişlerini,
    // cüzdan bakiyesini ve referans kazancını dönüyordu — kimlik doğrulaması yoktu.
    // Artık istek, tam olarak bu userId'ye ait geçerli bir oturum token'ı taşımalı.
    if (!requireCustomer(request, userId)) {
      return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 })
    }

    let user = await prisma.customer.findUnique({
      where: { id: userId },
      include: {
        orders: {
          orderBy: { createdAt: 'desc' },
          include: {
            orderItems: true
          }
        },
        referredOrders: {
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            orderNumber: true,
            totalAmount: true,
            status: true,
            affiliateEarned: true,
            isCommissionPaid: true,
            createdAt: true
          }
        },
        coupons: {
          where: { is_active: true }
        }
      }
    })

    if (!user) {
      return NextResponse.json({ error: 'Kullanıcı bulunamadı' }, { status: 404 })
    }

    // Generate referral code if user doesn't have one
    if (!user.referral_code) {
      const cleanName = (user.name || 'VIP').replace(/[^a-zA-Z0-9]/g, '').slice(0, 5).toUpperCase()
      const randNum = Math.floor(100 + Math.random() * 900)
      const generatedCode = `PN-${cleanName}-${randNum}`

      user = await prisma.customer.update({
        where: { id: user.id },
        data: { referral_code: generatedCode },
        include: {
          orders: {
            orderBy: { createdAt: 'desc' },
            include: {
              orderItems: true
            }
          },
          referredOrders: {
            orderBy: { createdAt: 'desc' },
            select: {
              id: true,
              orderNumber: true,
              totalAmount: true,
              status: true,
              affiliateEarned: true,
              isCommissionPaid: true,
              createdAt: true
            }
          },
          coupons: {
            where: { is_active: true }
          }
        }
      })
    }

    const { password, ...userRest } = user
    // Paraşüt alanları (fatura kimliği, hata metni, numara) müşteriye gitmez; yalnız "fatura hazır mı" bilgisi gider.
    const safeUser = { ...userRest, orders: userRest.orders.map((o) => withCustomerInvoiceInfo(o)) }

    return NextResponse.json(safeUser)
  } catch (error) {
    console.error('Fetch user error:', error)
    return NextResponse.json({ error: 'Sunucu hatası' }, { status: 500 })
  }
}
