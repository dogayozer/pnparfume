'use client'

import { useEffect, useState } from 'react'
import { UserPlus, Shield, Trash2, Save, CheckSquare, Square, Key, X } from 'lucide-react'
import { ADMIN_TABS } from '@/lib/adminTabs'
import { adminConfirm } from './ConfirmDialog'

type AdminFetch = (url: string, options?: RequestInit) => Promise<Response>
type ShowMsg = (type: 'success' | 'error', text: string) => void

type AdminAccount = {
  id: string
  username: string
  name: string
  allowedTabs: string[] | null
  isSuperAdmin: boolean
  createdAt: string
}

export default function AdminUsersTab({
  adminFetch,
  showMsg,
  currentUserId,
  onPermissionsChanged,
}: {
  adminFetch: AdminFetch
  showMsg: ShowMsg
  currentUserId?: string
  onPermissionsChanged?: () => void
}) {
  const [users, setUsers] = useState<AdminAccount[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  // Yeni kullanıcı formu
  const [username, setUsername] = useState('')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [isSuperAdmin, setIsSuperAdmin] = useState(false)
  const [selectedTabs, setSelectedTabs] = useState<string[]>(() => ADMIN_TABS.map((t) => t.key))

  // Düzenleme modalı
  const [editing, setEditing] = useState<AdminAccount | null>(null)
  const [editName, setEditName] = useState('')
  const [editPassword, setEditPassword] = useState('')
  const [editSuper, setEditSuper] = useState(false)
  const [editTabs, setEditTabs] = useState<string[]>([])

  const load = () => {
    setLoading(true)
    adminFetch('/api/admin/users')
      .then(async (r) => {
        const j = await r.json()
        if (r.ok && Array.isArray(j.users)) setUsers(j.users)
        else showMsg('error', j.error || 'Kullanıcılar yüklenemedi')
      })
      .catch(() => showMsg('error', 'Bağlantı hatası oluştu'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminFetch])

  const toggleTab = (key: string, list: string[], setList: (v: string[]) => void) => {
    if (list.includes(key)) setList(list.filter((k) => k !== key))
    else setList([...list, key])
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await adminFetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          name,
          password,
          isSuperAdmin,
          allowedTabs: isSuperAdmin ? null : selectedTabs,
        }),
      })
      const json = await res.json()
      if (!res.ok) { showMsg('error', json.error || 'Kullanıcı eklenemedi'); return }
      setUsers((prev) => [...prev, json.user])
      setUsername('')
      setName('')
      setPassword('')
      setIsSuperAdmin(false)
      setSelectedTabs(ADMIN_TABS.map((t) => t.key))
      showMsg('success', `${json.user.username} kullanıcısı oluşturuldu.`)
    } catch {
      showMsg('error', 'Bağlantı hatası oluştu')
    } finally {
      setSaving(false)
    }
  }

  const openEdit = (u: AdminAccount) => {
    setEditing(u)
    setEditName(u.name)
    setEditPassword('')
    setEditSuper(u.isSuperAdmin)
    setEditTabs(u.allowedTabs ?? ADMIN_TABS.map((t) => t.key))
  }

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editing) return
    setSaving(true)
    try {
      const res = await adminFetch('/api/admin/users', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editing.id,
          name: editName,
          password: editPassword || undefined,
          isSuperAdmin: editSuper,
          allowedTabs: editSuper ? null : editTabs,
        }),
      })
      const json = await res.json()
      if (!res.ok) { showMsg('error', json.error || 'Güncellenemedi'); return }
      setUsers((prev) => prev.map((u) => (u.id === editing.id ? json.user : u)))
      setEditing(null)
      showMsg('success', `${json.user.username} yetkileri güncellendi.`)
      onPermissionsChanged?.()
    } catch {
      showMsg('error', 'Bağlantı hatası oluştu')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (u: AdminAccount) => {
    if (!(await adminConfirm(`"${u.username}" kullanıcısını silmek istediğinize emin misiniz?`, { title: 'Kullanıcıyı Sil', confirmLabel: 'Evet, Sil' }))) return
    try {
      const res = await adminFetch(`/api/admin/users?id=${encodeURIComponent(u.id)}`, { method: 'DELETE' })
      const json = await res.json()
      if (!res.ok) { showMsg('error', json.error || 'Silinemedi'); return }
      setUsers((prev) => prev.filter((x) => x.id !== u.id))
      showMsg('success', `${u.username} silindi.`)
    } catch {
      showMsg('error', 'Bağlantı hatası oluştu')
    }
  }

  const renderTabGrid = (superFlag: boolean, setSuperFlag: (v: boolean) => void, list: string[], setList: (v: string[]) => void) => (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-bold text-indigo-800 bg-indigo-50 border border-indigo-200 px-3 py-1.5 rounded-xl">
          <input type="checkbox" checked={superFlag} onChange={(e) => setSuperFlag(e.target.checked)} className="rounded" />
          Süper Yönetici (Tüm Sekmelere Tam Yetki)
        </label>
        {!superFlag && (
          <div className="flex items-center gap-2 text-xs">
            <button type="button" onClick={() => setList(ADMIN_TABS.map((t) => t.key))} className="text-indigo-600 font-semibold hover:underline">
              Tümünü İşaretle
            </button>
            <span className="text-gray-300">|</span>
            <button type="button" onClick={() => setList([])} className="text-gray-500 hover:underline">
              Temizle
            </button>
          </div>
        )}
      </div>

      {!superFlag && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {ADMIN_TABS.map((tab) => {
            const checked = list.includes(tab.key)
            return (
              <button
                type="button"
                key={tab.key}
                onClick={() => toggleTab(tab.key, list, setList)}
                className={`text-left p-2.5 rounded-xl border transition-all flex items-start gap-2.5 ${
                  checked ? 'bg-emerald-50/70 border-emerald-300 text-gray-900' : 'bg-gray-50/70 border-gray-200 text-gray-500 hover:bg-gray-100'
                }`}
              >
                {checked ? <CheckSquare size={16} className="text-emerald-600 shrink-0 mt-0.5" /> : <Square size={16} className="text-gray-400 shrink-0 mt-0.5" />}
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate">{tab.label}</div>
                  <div className="text-[10px] text-gray-500 line-clamp-1">{tab.description}</div>
                </div>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )

  return (
    <div className="space-y-6">
      {/* Yeni Kullanıcı Tanımlama */}
      <form onSubmit={handleCreate} className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
          <div className="flex items-center gap-2">
            <UserPlus size={18} className="text-indigo-600" />
            <h3 className="font-bold text-gray-900 text-base">Yeni Admin Kullanıcısı Tanımla</h3>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-sm disabled:opacity-50 inline-flex items-center gap-1.5"
          >
            <Save size={14} /> {saving ? 'Kaydediliyor...' : 'Kullanıcı Oluştur'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Kullanıcı Adı *</label>
            <input
              type="text"
              required
              placeholder="ör. depo_personel"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Ad Soyad</label>
            <input
              type="text"
              placeholder="ör. Ahmet Yılmaz"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Giriş Şifresi * (min 6 krk)</label>
            <input
              type="password"
              required
              minLength={6}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div>
          <div className="text-xs font-bold text-gray-700 mb-2">Görebileceği Admin Sekmeleri (Tıkla İşaretle)</div>
          {renderTabGrid(isSuperAdmin, setIsSuperAdmin, selectedTabs, setSelectedTabs)}
        </div>
      </form>

      {/* Mevcut Kullanıcılar */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-2">
          <Shield size={18} className="text-emerald-600" />
          <h3 className="font-bold text-gray-900 text-base">Kayıtlı Kullanıcılar ve Yetkileri ({users.length})</h3>
        </div>
        <div className="divide-y divide-gray-100">
          {loading ? (
            <div className="p-8 text-center text-sm text-gray-400">Yükleniyor...</div>
          ) : users.map((u) => (
            <div key={u.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-gray-50/60">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-gray-900 text-sm">{u.name}</span>
                  <span className="font-mono text-xs bg-gray-100 text-gray-700 px-2 py-0.5 rounded">@{u.username}</span>
                  {u.id === currentUserId && (
                    <span className="text-[10px] font-bold bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full">Aktif Oturum</span>
                  )}
                  {u.isSuperAdmin && (
                    <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">Süper Yönetici (Tüm Sekmeler)</span>
                  )}
                </div>
                {!u.isSuperAdmin && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {(u.allowedTabs ?? []).length === 0 ? (
                      <span className="text-xs text-rose-600 font-medium">Hiçbir sekme yetkisi atanmamış</span>
                    ) : (
                      (u.allowedTabs ?? []).map((k) => {
                        const t = ADMIN_TABS.find((x) => x.key === k)
                        return (
                          <span key={k} className="text-[11px] bg-blue-50 text-blue-800 border border-blue-200 px-2 py-0.5 rounded-lg font-medium">
                            {t?.label || k}
                          </span>
                        )
                      })
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => openEdit(u)}
                  className="px-3.5 py-2 bg-gray-900 hover:bg-black text-white rounded-xl text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Key size={13} /> Yetki / Şifre Düzenle
                </button>
                {u.id !== currentUserId && (
                  <button
                    onClick={() => handleDelete(u)}
                    className="p-2 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl border border-gray-200"
                    title="Kullanıcıyı Sil"
                  >
                    <Trash2 size={15} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Düzenleme Modalı */}
      {editing && (
        <div className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleUpdate} className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-gray-900">Kullanıcı Yetkilerini Düzenle: @{editing.username}</h3>
                <p className="text-xs text-gray-500">Hangi sekmeleri görebileceğini işaretleyip kaydedin.</p>
              </div>
              <button type="button" onClick={() => setEditing(null)} className="p-1.5 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-100">
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Ad Soyad</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Yeni Şifre (opsiyonel)</label>
                <input
                  type="password"
                  minLength={6}
                  placeholder="Değiştirmek istemiyorsanız boş bırakın"
                  value={editPassword}
                  onChange={(e) => setEditPassword(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm"
                />
              </div>
            </div>

            {renderTabGrid(editSuper, setEditSuper, editTabs, setEditTabs)}

            <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
              <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-semibold text-gray-600">
                İptal
              </button>
              <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-50">
                {saving ? 'Kaydediliyor...' : 'Yetkileri Kaydet'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
