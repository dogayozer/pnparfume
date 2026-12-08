import { NextResponse } from 'next/server'
import { parseApplication, submitApplication } from '@/lib/catalogRequest'
import { catalogDeps } from '@/lib/catalogDeps'
import { checkRateLimit, getClientIp } from '@/lib/rateLimit'

export const maxDuration = 60 // ekli mail yavaş SMTP'de birkaç saniyeyi aşabilir

export async function POST(request: Request) {
  try {
    if (!checkRateLimit(`catalog:${getClientIp(request)}`, 5, 60 * 60 * 1000)) {
      return NextResponse.json({ ok: false, code: 'limit' }, { status: 429 })
    }
    const parsed = parseApplication(await request.json().catch(() => null))
    if (!parsed.ok) return NextResponse.json(parsed, { status: 400 })
    const result = await submitApplication(catalogDeps, parsed.data)
    return NextResponse.json(result, { status: result.ok ? 200 : result.code === 'limit' ? 429 : 502 })
  } catch (error) {
    console.error('Katalog başvurusu hatası:', error)
    return NextResponse.json({ ok: false, code: 'server' }, { status: 500 })
  }
}
