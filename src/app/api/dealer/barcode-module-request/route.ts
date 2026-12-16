import { NextResponse } from 'next/server'
import nodemailer from 'nodemailer'
import { prisma } from '@/lib/prisma'
import { requireCustomer } from '@/lib/customerAuth'
import { getIntegrationSettings } from '@/lib/integrationSettings'
import { DEALER_TIER_META, normalizeDealerTier } from '@/lib/dealerPrice'

export async function POST(req: Request) {
  const auth = requireCustomer(req)
  if (!auth) return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 })

  const customer = await prisma.customer.findUnique({
    where: { id: auth.id },
    select: { id: true, name: true, email: true, phone: true, is_dealer: true, dealer_tier: true },
  })
  if (!customer?.is_dealer) {
    return NextResponse.json({ error: 'Yalnızca bayi hesapları başvurabilir' }, { status: 403 })
  }

  const tier = normalizeDealerTier(customer.dealer_tier)
  if (tier !== 'tier1_store' && tier !== 'tier2_digital') {
    return NextResponse.json(
      { error: 'Barkodlu Satış Modülü yalnızca Pien Mağaza ve Satış Noktası bayilikleri içindir' },
      { status: 403 }
    )
  }

  const tierLabel = DEALER_TIER_META[tier].label
  const dealerName = customer.name || customer.email

  try {
    const { smtpHost, smtpUser, smtpPass, smtpPort } = await getIntegrationSettings()
    if (smtpUser && smtpPass) {
      const transporter = nodemailer.createTransport({
        host: smtpHost || 'smtp.gmail.com',
        port: smtpPort,
        secure: smtpPort === 465,
        auth: { user: smtpUser, pass: smtpPass },
      })
      await transporter.sendMail({
        from: `"PN Parfüm Bayi Paneli" <${smtpUser}>`,
        to: 'muhasebe@pienparfume.com.tr',
        subject: `Barkodlu Satış Modülü Başvurusu — ${dealerName} (${tierLabel})`,
        html: `
          <h2>Barkodlu Satış Modülü Başvurusu</h2>
          <p><strong>Bayi Adı:</strong> ${dealerName}</p>
          <p><strong>Bayi Grubu:</strong> ${tierLabel}</p>
          <p><strong>E-posta:</strong> ${customer.email}</p>
          <p><strong>Telefon:</strong> ${customer.phone || '-'}</p>
        `,
      })
    }
  } catch (err) {
    console.error('Barcode module request mail error:', err)
  }

  return NextResponse.json({ success: true })
}
