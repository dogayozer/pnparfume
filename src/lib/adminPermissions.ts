import { prisma } from '@/lib/prisma'
export { ADMIN_TABS, type AdminTabKey } from './adminTabs'

const PERMS_KEY = 'ADMIN_USER_PERMISSIONS'

// Record<userId, string[] | null> — null veya ['*'] => tüm sekmelere tam yetki (Süper Admin)
export type PermissionsMap = Record<string, string[] | null>

export async function getAllUserPermissions(): Promise<PermissionsMap> {
  const row = await prisma.scenarioRule.findUnique({ where: { rule_key: PERMS_KEY } })
  if (!row?.description) return {}
  try {
    const parsed = JSON.parse(row.description)
    return parsed && typeof parsed === 'object' ? (parsed as PermissionsMap) : {}
  } catch {
    return {}
  }
}

export async function getUserAllowedTabs(userId: string): Promise<string[] | null> {
  const map = await getAllUserPermissions()
  if (!(userId in map)) return null // Kaydı olmayan mevcut adminler tam yetkili kalır
  const val = map[userId]
  if (!Array.isArray(val) || val.includes('*')) return null
  return val
}

export async function saveUserAllowedTabs(userId: string, allowedTabs: string[] | null): Promise<PermissionsMap> {
  const map = await getAllUserPermissions()
  map[userId] = allowedTabs
  await prisma.scenarioRule.upsert({
    where: { rule_key: PERMS_KEY },
    update: { description: JSON.stringify(map), is_active: true },
    create: { rule_key: PERMS_KEY, rule_value: 1, description: JSON.stringify(map), is_active: true },
  })
  return map
}

export async function deleteUserPermissions(userId: string): Promise<void> {
  const map = await getAllUserPermissions()
  if (userId in map) {
    delete map[userId]
    await prisma.scenarioRule.upsert({
      where: { rule_key: PERMS_KEY },
      update: { description: JSON.stringify(map) },
      create: { rule_key: PERMS_KEY, rule_value: 1, description: JSON.stringify(map), is_active: true },
    })
  }
}
