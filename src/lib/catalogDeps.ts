// catalogRequest.ts akışlarının gerçek bağlantıları: Prisma, SMTP, Vercel Blob, n8n.
import nodemailer from 'nodemailer'
import { get } from '@vercel/blob'
import { prisma } from '@/lib/prisma'
import { getIntegrationSettings } from '@/lib/integrationSettings'
import { notifyN8n } from '@/lib/n8n'
import type { Deps, CustomerRow, ApplicationRow } from '@/lib/catalogRequest'

const customerFields = { id: true, email: true, password: true, name: true, phone: true, address: true, is_dealer: true } as const

export const catalogDeps: Deps = {
  // İstek başlığından DEĞİL sabit adresten: sahte Host ile bağlantı yönlendirilemesin.
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL || 'https://pnparfume.com').replace(/\/$/, ''),
  adminEmails: ['dogayozer@gmail.com', 'pnparfumsales@gmail.com'],
  db: {
    countRecent: (email, since) => prisma.dealerApplication.count({ where: { email, createdAt: { gte: since } } }),
    createApplication: async (data) => (await prisma.dealerApplication.create({ data })) as ApplicationRow,
    getApplication: async (id) => (await prisma.dealerApplication.findUnique({ where: { id } })) as ApplicationRow | null,
    markActivated: async (id, customerId) => {
      await prisma.dealerApplication.update({ where: { id }, data: { activatedAt: new Date(), customerId } })
    },
    findCustomerByEmail: async (email): Promise<CustomerRow | null> =>
      (await prisma.customer.findUnique({ where: { email }, select: customerFields }))
      // ILIKE "_" ve "%" karakterlerini joker sayabilir: sonuç birebir karşılaştırılır.
      ?? (await prisma.customer.findMany({ where: { email: { equals: email, mode: 'insensitive' } }, select: customerFields }))
        .find((c) => c.email.toLowerCase() === email.toLowerCase()) ?? null,
    findCustomerById: (id) => prisma.customer.findUnique({ where: { id }, select: customerFields }),
    phoneInUse: async (phone, exceptEmail) => {
      const last10 = phone.replace(/\D/g, '').slice(-10)
      if (last10.length < 10) return false
      const found = await prisma.customer.findFirst({
        where: { phone: { endsWith: last10 }, NOT: { email: { equals: exceptEmail, mode: 'insensitive' } } },
        select: { id: true },
      })
      return !!found
    },
    createCustomer: (data) => prisma.customer.create({ data, select: customerFields }),
    updateCustomer: (id, data) => prisma.customer.update({ where: { id }, data, select: customerFields }),
  },
  mail: async ({ attachment, ...message }) => {
    const { smtpHost, smtpUser, smtpPass, smtpPort } = await getIntegrationSettings()
    if (!smtpUser || !smtpPass) throw new Error('SMTP tanımlı değil')
    const transporter = nodemailer.createTransport({
      host: smtpHost || 'smtp.gmail.com', port: smtpPort, secure: smtpPort === 465,
      auth: { user: smtpUser, pass: smtpPass },
    })
    await transporter.sendMail({
      from: `"PN Parfüm" <${smtpUser}>`,
      ...message,
      ...(attachment ? { attachments: [{ ...attachment, contentType: 'application/pdf' }] } : {}),
    })
  },
  // Fiyatlı kataloglar herkese açık depoya değil, kapalı (private) Blob alanına yüklenir.
  catalog: async (lang) => {
    const file = await get(`kataloglar/fiyatli-${lang}.pdf`, { access: 'private' })
    if (!file?.stream) throw new Error(`Fiyatlı katalog bulunamadı: ${lang}`)
    return Buffer.from(await new Response(file.stream).arrayBuffer())
  },
  notify: (event, data) => notifyN8n(event, data),
}
