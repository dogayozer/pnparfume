'use client'

import ParasutPanel from './ParasutPanel'

export type IntegrationFormState = {
  netgsm_usercode: string
  netgsm_password: string
  netgsm_header: string
  smtp_host: string
  smtp_port: string
  smtp_user: string
  smtp_pass: string
  admin_order_email: string
  whatsapp_enabled: boolean
}

interface IntegrationsTabProps {
  integrationForm: IntegrationFormState
  setIntegrationForm: (next: IntegrationFormState) => void
  integrationSettings: any
  savingId: string | null
  onSubmit: (e: React.FormEvent) => void
  adminFetch: (url: string, init?: RequestInit) => Promise<Response>
  showMsg: (type: 'success' | 'error', text: string) => void
}

export default function IntegrationsTab({
  integrationForm,
  setIntegrationForm,
  integrationSettings,
  savingId,
  onSubmit,
  adminFetch,
  showMsg,
}: IntegrationsTabProps) {
  return (
    <>
      <form onSubmit={onSubmit} className="space-y-6 max-w-2xl">
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <h3 className="font-bold text-gray-900 mb-1">SMS (NETGSM)</h3>
          <p className="text-xs text-gray-500 mb-5">Sipariş, kargo, teslimat ve indirim kodu SMS&apos;leri buradan gönderilir. Boş bırakılırsa (henüz hiç girilmediyse) SMS&apos;ler simülasyon modunda kalır, hiçbir şey bozulmaz.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Kullanıcı Kodu</label>
              <input
                type="text"
                value={integrationForm.netgsm_usercode}
                onChange={e => setIntegrationForm({ ...integrationForm, netgsm_usercode: e.target.value })}
                placeholder="NETGSM kullanıcı kodunuz"
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Şifre</label>
              <input
                type="password"
                value={integrationForm.netgsm_password}
                onChange={e => setIntegrationForm({ ...integrationForm, netgsm_password: e.target.value })}
                placeholder={integrationSettings?.hasNetgsmPassword ? '•••••••• (değiştirmek için doldurun)' : 'NETGSM şifreniz'}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-gray-700 mb-1">Mesaj Başlığı (Gönderen Adı)</label>
              <input
                type="text"
                value={integrationForm.netgsm_header}
                onChange={e => setIntegrationForm({ ...integrationForm, netgsm_header: e.target.value })}
                placeholder="PN PARFUM"
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <h3 className="font-bold text-gray-900 mb-1">E-posta (SMTP)</h3>
          <p className="text-xs text-gray-500 mb-5">Her ödemesi onaylanan siparişte aşağıdaki adrese otomatik &quot;Yeni Siparişiniz Var&quot; e-postası gider.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">SMTP Sunucu</label>
              <input
                type="text"
                value={integrationForm.smtp_host}
                onChange={e => setIntegrationForm({ ...integrationForm, smtp_host: e.target.value })}
                placeholder="mail.kurumsaleposta.com"
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Port</label>
              <input
                type="number"
                value={integrationForm.smtp_port}
                onChange={e => setIntegrationForm({ ...integrationForm, smtp_port: e.target.value })}
                placeholder="465"
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Gönderici E-posta / Kullanıcı Adı</label>
              <input
                type="text"
                value={integrationForm.smtp_user}
                onChange={e => setIntegrationForm({ ...integrationForm, smtp_user: e.target.value })}
                placeholder="siparis@pienparfume.com.tr"
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Şifre</label>
              <input
                type="password"
                value={integrationForm.smtp_pass}
                onChange={e => setIntegrationForm({ ...integrationForm, smtp_pass: e.target.value })}
                placeholder={integrationSettings?.hasSmtpPass ? '•••••••• (değiştirmek için doldurun)' : 'E-posta şifreniz'}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-gray-700 mb-1">Sipariş Bildirimi Gidecek Adres</label>
              <input
                type="email"
                value={integrationForm.admin_order_email}
                onChange={e => setIntegrationForm({ ...integrationForm, admin_order_email: e.target.value })}
                placeholder="muhasebe@pienparfume.com.tr"
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
        </div>

        <label className="flex items-center gap-3 bg-white border border-gray-200 rounded-2xl p-4 cursor-pointer">
          <input
            type="checkbox"
            checked={integrationForm.whatsapp_enabled}
            onChange={e => setIntegrationForm({ ...integrationForm, whatsapp_enabled: e.target.checked })}
            className="h-4 w-4"
          />
          <span className="text-sm font-semibold text-gray-800">Sitede WhatsApp butonunu göster</span>
          <span className="text-xs text-gray-500">(değişiklik kaydedince ~5 dk içinde sitede yansır)</span>
        </label>

        <button
          type="submit"
          disabled={savingId === 'integrations'}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-xl font-medium text-sm disabled:opacity-50"
        >
          {savingId === 'integrations' ? 'Kaydediliyor...' : 'Entegrasyon Ayarlarını Kaydet'}
        </button>
      </form>
      <div className="mt-6">
        <ParasutPanel adminFetch={adminFetch} showMsg={showMsg} />
      </div>
    </>
  )
}
