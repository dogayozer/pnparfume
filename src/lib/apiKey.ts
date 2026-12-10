// İstekteki API anahtarını doğrular; sorun varsa hazır hata yanıtı döner, yoksa null.
import { NextResponse } from 'next/server'
import { prisma } from './prisma'
import { apiKeyProblem, hashApiKey, readApiKey, type ApiScope } from './apiKeyCore'
import { checkRateLimit, getClientIp } from './rateLimit'

export async function rejectApiRequest(req: Request, scope: ApiScope): Promise<NextResponse | null> {
  if (!checkRateLimit(`apiv1:${getClientIp(req)}`, 120, 60_000)) {
    return NextResponse.json({ error: 'Çok fazla istek; bir dakika sonra tekrar deneyin' }, { status: 429 })
  }
  const key = readApiKey(req)
  if (!key) return NextResponse.json({ error: 'API anahtarı gerekli (Authorization: Bearer …)' }, { status: 401 })
  const row = await prisma.apiKey.findUnique({ where: { keyHash: hashApiKey(key) } })
  const problem = apiKeyProblem(row, scope, new Date())
  if (problem) return NextResponse.json({ error: problem.error }, { status: problem.status })
  await prisma.apiKey.update({ where: { id: row!.id }, data: { lastUsedAt: new Date() } })
  return null
}
