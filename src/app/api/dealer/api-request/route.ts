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
    return NextResponse.json({ error: 'Yalnızca bayi hesapları API talebinde bulunabilir' }, { status: 403 })
  }

  let note = ''
  try {
    const body = await req.json()
    note = String(body?.note || '').trim().slice(0, 500)
  } catch {}

  const tier = normalizeDealerTier(customer.dealer_tier)
  const tierLabel = DEALER_TIER_META[tier].label

  try {
    const { smtpHost, smtpUser, smtpPass, smtpPort, adminOrderEmail } = await getIntegrationSettings()
    if (smtpUser && smtpPass) {
      const transporter = nodemailer.createTransport({
        host: smtpHost || 'smtp.gmail.com',
        port: smtpPort,
        secure: smtpPort === 465,
        auth: { user: smtpUser, pass: smtpPass },
      })
      const recipients = Array.from(new Set([
        'dogayozer@gmail.com',
        'pnparfumsales@gmail.com',
        ...(adminOrderEmail ? [adminOrderEmail] : []),
      ]))
      await transporter.sendMail({
        from: `"PN Parfüm Bayi Paneli" <${smtpUser}>`,
        to: recipients,
        subject: `Bayi API / XML Talebi — ${customer.name || customer.email} (${tierLabel})`,
        html: `
          <h2>Yeni Bayi API / XML Entegrasyon Talebi</h2>
          <p><strong>Bayi Adı:</strong> ${customer.name || '-'}</p>
          <p><strong>E-posta:</strong> ${customer.email}</p>
          <p><strong>Telefon:</strong> ${customer.phone || '-'}</p>
          <p><strong>Bayi Sınıfı:</strong> ${tierLabel}</p>
          <p><strong>Not / Web Sitesi:</strong> ${note || '-'}</p>
        `,
      })
    }
  } catch (err) {
    console.error('Dealer API request mail error:', err)
  }

  return NextResponse.json({ success: true })
}
