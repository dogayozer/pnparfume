'use client'

import ApiKeyPanel from './ApiKeyPanel'

export type MarketplaceStoreItem = {
  id: string
  name: string
  platform: string
  sellerId: string
  isActive: boolean
  createdAt: string
}

export type NewStoreFormState = {
  name: string
  platform: string
  sellerId: string
  apiKey: string
  apiSecret: string
}

interface ApiStoresTabProps {
  stores: MarketplaceStoreItem[]
  newStore: NewStoreFormState
  setNewStore: (next: NewStoreFormState) => void
  savingId: string | null
  onAddStore: (e: React.FormEvent) => void
  adminFetch: (url: string, init?: RequestInit) => Promise<Response>
  showMsg: (type: 'success' | 'error', text: string) => void
}

export default function ApiStoresTab({
  stores,
  newStore,
  setNewStore,
  savingId,
  onAddStore,
  adminFetch,
  showMsg,
}: ApiStoresTabProps) {
  return (
    <div className="space-y-8">
      <ApiKeyPanel adminFetch={adminFetch} showMsg={showMsg} />

      <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
        <h3 className="font-semibold text-gray-900 mb-4">Yeni Bayi / Pazaryeri Ekle</h3>
        <form onSubmit={onAddStore} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Mağaza Adı</label>
            <input
              type="text"
              value={newStore.name}
              onChange={e => setNewStore({ ...newStore, name: e.target.value })}
              className="w-full border rounded-lg p-2.5 text-sm"
              required
              placeholder="Örn: PN Trendyol Ana Mağaza"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Platform</label>
            <select
              value={newStore.platform}
              onChange={e => setNewStore({ ...newStore, platform: e.target.value })}
              className="w-full border rounded-lg p-2.5 text-sm"
            >
              <option value="trendyol">Trendyol</option>
              <option value="hepsiburada">Hepsiburada</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Satıcı ID (Seller ID)</label>
            <input
              type="text"
              value={newStore.sellerId}
              onChange={e => setNewStore({ ...newStore, sellerId: e.target.value })}
              className="w-full border rounded-lg p-2.5 text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">API Key</label>
            <input
              type="text"
              value={newStore.apiKey}
              onChange={e => setNewStore({ ...newStore, apiKey: e.target.value })}
              className="w-full border rounded-lg p-2.5 text-sm"
              required
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold mb-1">API Secret</label>
            <input
              type="password"
              value={newStore.apiSecret}
              onChange={e => setNewStore({ ...newStore, apiSecret: e.target.value })}
              className="w-full border rounded-lg p-2.5 text-sm"
              required
            />
          </div>
          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={savingId === 'add_store'}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium px-6 py-2.5 rounded-lg text-sm transition-colors"
            >
              Bayi Bağla
            </button>
          </div>
        </form>
      </div>

      <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
        <div className="p-6 border-b">
          <h3 className="font-semibold text-gray-900">Bağlı Mağazalar</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-50 border-b text-sm">
              <tr className="text-gray-500">
                <th className="px-6 py-4">Mağaza</th>
                <th className="px-6 py-4">Platform</th>
                <th className="px-6 py-4">Satıcı ID</th>
                <th className="px-6 py-4">Durum</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {stores.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-8 text-center text-gray-500">
                    Kayıtlı mağaza bulunmuyor
                  </td>
                </tr>
              ) : (
                stores.map(s => (
                  <tr key={s.id} className="hover:bg-gray-50 text-sm">
                    <td className="px-6 py-4 font-medium">{s.name}</td>
                    <td className="px-6 py-4 capitalize">{s.platform}</td>
                    <td className="px-6 py-4 font-mono text-xs">{s.sellerId}</td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-semibold ${
                          s.isActive ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {s.isActive ? 'Aktif' : 'Pasif'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
