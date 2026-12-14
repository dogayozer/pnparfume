import { NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/adminAuth'
import {
  ADMIN_TABS,
  deleteUserPermissions,
  getAllUserPermissions,
  getUserAllowedTabs,
  saveUserAllowedTabs,
} from '@/lib/adminPermissions'

export const dynamic = 'force-dynamic'

async function requireUsersTabAccess(req: Request): Promise<{ id: string } | NextResponse> {
  const admin = requireAdmin(req)
  if (!admin) return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 })
  const allowed = await getUserAllowedTabs(admin.id)
  if (allowed !== null && !allowed.includes('users')) {
    return NextResponse.json({ error: 'Kullanıcı yönetimi yetkiniz yok' }, { status: 403 })
  }
  return admin
}

export async function GET(req: Request) {
  const auth = await requireUsersTabAccess(req)
  if (auth instanceof NextResponse) return auth

  const [users, permsMap] = await Promise.all([
    prisma.adminUser.findMany({
      orderBy: { createdAt: 'asc' },
      select: { id: true, username: true, name: true, createdAt: true, updatedAt: true },
    }),
    getAllUserPermissions(),
  ])

  const enriched = users.map((u) => {
    const raw = u.id in permsMap ? permsMap[u.id] : null
    const allowedTabs = Array.isArray(raw) && !raw.includes('*') ? raw : null
    return {
      ...u,
      allowedTabs, // null => Tüm sekmelere yetkili (Süper Admin)
      isSuperAdmin: allowedTabs === null,
    }
  })

  return NextResponse.json({ users: enriched, tabs: ADMIN_TABS })
}

export async function POST(req: Request) {
  const auth = await requireUsersTabAccess(req)
  if (auth instanceof NextResponse) return auth

  try {
    const body = await req.json()
    const username = String(body?.username || '').trim()
    const name = String(body?.name || '').trim() || username
    const password = String(body?.password || '')
    const isSuperAdmin = Boolean(body?.isSuperAdmin)
    const allowedTabs: string[] | null = isSuperAdmin
      ? null
      : Array.isArray(body?.allowedTabs)
      ? body.allowedTabs.filter((k: unknown): k is string => typeof k === 'string')
      : []

    if (!username || username.length < 2) {
      return NextResponse.json({ error: 'Kullanıcı adı en az 2 karakter olmalıdır' }, { status: 400 })
    }
    if (password.length < 6) {
      return NextResponse.json({ error: 'Şifre en az 6 karakter olmalıdır' }, { status: 400 })
    }

    const exists = await prisma.adminUser.findUnique({ where: { username } })
    if (exists) {
      return NextResponse.json({ error: 'Bu kullanıcı adı zaten kayıtlı' }, { status: 409 })
    }

    const hashedPassword = await bcrypt.hash(password, 10)
    const created = await prisma.adminUser.create({
      data: { username, name, password: hashedPassword },
      select: { id: true, username: true, name: true, createdAt: true, updatedAt: true },
    })

    await saveUserAllowedTabs(created.id, allowedTabs)

    return NextResponse.json({
      user: { ...created, allowedTabs, isSuperAdmin: allowedTabs === null },
    })
  } catch (e) {
    console.error('Admin user create error:', e)
    return NextResponse.json({ error: 'Kullanıcı oluşturulamadı' }, { status: 500 })
  }
}

export async function PUT(req: Request) {
  const auth = await requireUsersTabAccess(req)
  if (auth instanceof NextResponse) return auth

  try {
    const body = await req.json()
    const id = String(body?.id || '')
    if (!id) return NextResponse.json({ error: 'Kullanıcı ID gereklidir' }, { status: 400 })

    const existing = await prisma.adminUser.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'Kullanıcı bulunamadı' }, { status: 404 })

    const updateData: { name?: string; password?: string } = {}
    if (typeof body?.name === 'string' && body.name.trim()) updateData.name = body.name.trim()
    if (typeof body?.password === 'string' && body.password.length > 0) {
      if (body.password.length < 6) {
        return NextResponse.json({ error: 'Yeni şifre en az 6 karakter olmalıdır' }, { status: 400 })
      }
      updateData.password = await bcrypt.hash(body.password, 10)
    }

    const updated = Object.keys(updateData).length
      ? await prisma.adminUser.update({
          where: { id },
          data: updateData,
          select: { id: true, username: true, name: true, createdAt: true, updatedAt: true },
        })
      : { id: existing.id, username: existing.username, name: existing.name, createdAt: existing.createdAt, updatedAt: existing.updatedAt }

    let allowedTabs: string[] | null = null
    if (body?.isSuperAdmin) {
      allowedTabs = null
    } else if (Array.isArray(body?.allowedTabs)) {
      allowedTabs = body.allowedTabs.filter((k: unknown): k is string => typeof k === 'string')
    }
    await saveUserAllowedTabs(id, allowedTabs)

    return NextResponse.json({
      user: { ...updated, allowedTabs, isSuperAdmin: allowedTabs === null },
    })
  } catch (e) {
    console.error('Admin user update error:', e)
    return NextResponse.json({ error: 'Kullanıcı güncellenemedi' }, { status: 500 })
  }
}

export async function DELETE(req: Request) {
  const auth = await requireUsersTabAccess(req)
  if (auth instanceof NextResponse) return auth

  try {
    const url = new URL(req.url)
    const id = url.searchParams.get('id') || ''
    if (!id) return NextResponse.json({ error: 'Kullanıcı ID gereklidir' }, { status: 400 })
    if (id === auth.id) {
      return NextResponse.json({ error: 'Kendi aktif hesabınızı silemezsiniz' }, { status: 400 })
    }

    await prisma.adminUser.delete({ where: { id } })
    await deleteUserPermissions(id)
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error('Admin user delete error:', e)
    return NextResponse.json({ error: 'Kullanıcı silinemedi' }, { status: 500 })
  }
}
