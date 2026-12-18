'use client'

import { useState, useEffect } from 'react'
import { useT } from '@/lib/i18n'
import { useDealer } from '@/contexts/DealerContext'
import { useCart } from '@/contexts/CartContext'
import { summarizeDealerDeposits } from '@/lib/dealerPrice'
import DealerCatalogCard from '@/components/DealerCatalogCard'
import Link from 'next/link'
import { 
  ArrowLeft, Wallet, Gift, Users, Copy, Check, Package, Clock, 
  ShieldCheck, Info, Lock, AlertCircle, Eye, EyeOff, Share2, 
  MessageCircle, TrendingUp, Sparkles, Award, DollarSign, 
  RefreshCw, Send, CheckCircle2, ChevronRight, ExternalLink, Tag, LogOut,
  Truck, FileText, Download, Megaphone, ClipboardList, Search, ShoppingCart, Plus, Trash2
} from 'lucide-react'

export default function ProfilePage() {
  const t = useT()
  const { isDealer, dealerTerms } = useDealer()
  const { addToCart } = useCart()
  const [user, setUser] = useState<any>(null)
  const [activeTab, setActiveTab] = useState<'ozet' | 'kuponlar' | 'siparisler' | 'b2b' | 'calisma' | 'bayi-medya' | 'bayi-teminat' | 'urun-listeleri' | 'toplu-siparis' | 'ayarlar'>('ozet')
  const [bulkRows, setBulkRows] = useState<{ id: string; collection: 'pn' | 'pien' | 'intense' | 'creative' | 'luxury'; sku: string; qty: number }[]>([
    { id: 'br_1', collection: 'pn', sku: '', qty: 1 },
  ])
  const [listQtyMap, setListQtyMap] = useState<Record<string, number>>({})
  const [addedToListSku, setAddedToListSku] = useState<string | null>(null)
  const [savedBulkLists, setSavedBulkLists] = useState<{ id: string; name: string; savedAt: string; rows: any[]; totalQty: number; totalAmount: number }[]>([])
  const [bulkListName, setBulkListName] = useState('')
  const [savingBulkList, setSavingBulkList] = useState(false)
  const [bulkSaveMsg, setBulkSaveMsg] = useState<string | null>(null)
  const [bulkViewMode, setBulkViewMode] = useState<'sheet' | 'rows'>('sheet')
  const [sheetCollection, setSheetCollection] = useState<'pn_men' | 'pn_women' | 'pien' | 'intense' | 'creative' | 'luxury'>('pn_men')
  const [sheetSearch, setSheetSearch] = useState('')
  const [sheetQtys, setSheetQtys] = useState<Record<string, number>>({})

  const detectCollectionForSku = (sku: string): 'pn' | 'pien' | 'intense' | 'creative' | 'luxury' => {
    if (/^Pien LUX/i.test(sku)) return 'luxury'
    if (/^Pien Intense/i.test(sku)) return 'intense'
    if (/^Pien /i.test(sku)) return 'pien'
    if (/^CS-/i.test(sku)) return 'creative'
    return 'pn'
  }

  const addProductToBulkList = (sku: string, qty: number) => {
    const cleanQty = Math.max(1, Math.floor(Number(qty) || 1))
    const col = detectCollectionForSku(sku)
    setBulkRows(prev => {
      const existingIdx = prev.findIndex(r => r.sku.toLowerCase() === sku.toLowerCase())
      if (existingIdx >= 0) {
        return prev.map((r, i) => i === existingIdx ? { ...r, qty: r.qty + cleanQty } : r)
      }
      const emptyIdx = prev.findIndex(r => !r.sku)
      if (emptyIdx >= 0) {
        return prev.map((r, i) => i === emptyIdx ? { ...r, collection: col, sku, qty: cleanQty } : r)
      }
      return [...prev, { id: 'br_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6), collection: col, sku, qty: cleanQty }]
    })
    setAddedToListSku(sku)
    setTimeout(() => setAddedToListSku(cur => (cur === sku ? null : cur)), 1500)
  }
  const [productListAgreed, setProductListAgreed] = useState(false)
  const [productListAccepted, setProductListAccepted] = useState(false)
  const [dealerProductList, setDealerProductList] = useState<any[]>([])
  const [productListLoading, setProductListLoading] = useState(false)
  const [productListSearch, setProductListSearch] = useState('')
  const [productListSeries, setProductListSeries] = useState<'all' | 'pn' | 'pien' | 'intense' | 'creative' | 'luxury'>('all')
  const [productListGender, setProductListGender] = useState('all')
  const [productListMood, setProductListMood] = useState('all')
  const [productListOccasion, setProductListOccasion] = useState('all')
  const [productListFamily, setProductListFamily] = useState('all')
  const [mediaFilter, setMediaFilter] = useState<'all' | 'bulletin' | 'campaign' | 'ad_tool'>('all')
  const [refundAmount, setRefundAmount] = useState('')
  const [refundNote, setRefundNote] = useState('')
  const [refundLoading, setRefundLoading] = useState(false)
  const [refundMsg, setRefundMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [localDeposits, setLocalDeposits] = useState<any[]>([])
  const [apiRequestNote, setApiRequestNote] = useState('')
  const [apiRequestLoading, setApiRequestLoading] = useState(false)
  const [apiRequestMsg, setApiRequestMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [barcodeReqLoading, setBarcodeReqLoading] = useState(false)
  const [barcodeReqMsg, setBarcodeReqMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [orderSubTab, setOrderSubTab] = useState<'aktif' | 'gecmis'>('aktif')
  
  // Address Update State
  const [addressData, setAddressData] = useState({ phone: '', address: '' })
  const [addressMsg, setAddressMsg] = useState<{type: 'success' | 'error', text: string} | null>(null)
  const [addressLoading, setAddressLoading] = useState(false)

  // Password Change State
  const [passwordData, setPasswordData] = useState({ current: '', new: '', confirm: '' })
  const [pwdMsg, setPwdMsg] = useState<{type: 'success' | 'error', text: string} | null>(null)
  const [pwdLoading, setPwdLoading] = useState(false)
  const [showPwd, setShowPwd] = useState(false)

  // State for order address update
  const [orders, setOrders] = useState<any[]>([])
  const [referredOrders, setReferredOrders] = useState<any[]>([])
  const [editingOrderAddr, setEditingOrderAddr] = useState<string | null>(null)
  const [newOrderAddr, setNewOrderAddr] = useState('')
  const [orderAddrMsg, setOrderAddrMsg] = useState<{type: 'success' | 'error', text: string} | null>(null)

  // Ambassador (Affiliate) States
  const [copiedRefCode, setCopiedRefCode] = useState(false)
  const [editingRefCode, setEditingRefCode] = useState(false)
  const [refCodeInput, setRefCodeInput] = useState('')
  const [refCodeSaving, setRefCodeSaving] = useState(false)
  const [refCodeMsg, setRefCodeMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [copiedRefLink, setCopiedRefLink] = useState(false)
  const [applyInstagram, setApplyInstagram] = useState('')
  const [applyType, setApplyType] = useState<'influencer' | 'b2b_sampler'>('influencer')
  const [applyLoading, setApplyLoading] = useState(false)
  const [applyMsg, setApplyMsg] = useState<{type: 'success' | 'error', text: string} | null>(null)

  // Wallet to Coupon State
  const [convertAmount, setConvertAmount] = useState('')
  const [convertLoading, setConvertLoading] = useState(false)
  const [convertMsg, setConvertMsg] = useState<{type: 'success' | 'error', text: string} | null>(null)

  // Tüm /api/user/* ve ilgili çağrılar artık kimlik doğrulaması istiyor (bkz.
  // src/lib/customerAuth.ts) — bu yardımcı, kayıtlı oturum token'ını okuyup
  // Authorization header'ı olarak ekler.
  const authHeaders = () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('pn_session') : null
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    }
  }

  // Kesilmiş resmî faturanın PDF'ini oturumlu istekle indirir (düz bağlantı Authorization başlığı taşıyamaz).
  const [invoiceLoadingId, setInvoiceLoadingId] = useState<string | null>(null)
  const downloadInvoice = async (orderId: string, orderNumber: string) => {
    setInvoiceLoadingId(orderId)
    try {
      const res = await fetch(`/api/orders/${orderId}/invoice`, { headers: authHeaders() })
      if (!res.ok) {
        alert(t("Fatura şu an indirilemedi, lütfen biraz sonra tekrar deneyin.", "The invoice could not be downloaded right now, please try again shortly.", "تعذّر تنزيل الفاتورة الآن، يرجى المحاولة لاحقًا."))
        return
      }
      const blobUrl = URL.createObjectURL(await res.blob())
      const a = document.createElement('a')
      a.href = blobUrl
      a.download = `fatura-${orderNumber}.pdf`
      a.click()
      setTimeout(() => URL.revokeObjectURL(blobUrl), 10000)
    } catch {
      alert(t("Bağlantı hatası oluştu.", "A connection error occurred.", "حدث خطأ في الاتصال."))
    } finally {
      setInvoiceLoadingId(null)
    }
  }

  const fetchUserData = async (userId: string) => {
    try {
      const res = await fetch('/api/user/me', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ userId })
      })
      if (res.ok) {
        const data = await res.json()
        setUser(data)
        if (data.orders) setOrders(data.orders)
        if (data.referredOrders) setReferredOrders(data.referredOrders)
        setAddressData({
          phone: data.phone || '',
          address: data.address || ''
        })
      }
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    const savedUser = localStorage.getItem('user')
    if (savedUser) {
      const parsed = JSON.parse(savedUser)
      setUser(parsed)
      setAddressData({
        phone: parsed.phone || '',
        address: parsed.address || ''
      })
      fetchUserData(parsed.id)
    }
  }, [])

  const handleOrderAddrUpdate = async (orderId: string) => {
    if (!newOrderAddr.trim()) return
    try {
      const res = await fetch('/api/orders/update-address', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ orderId, customerAddress: newOrderAddr })
      })
      const data = await res.json()
      if (res.ok) {
        setOrderAddrMsg({ type: 'success', text: t("Sipariş teslimat adresi güncellendi.", "Order delivery address updated.", "تم تحديث عنوان تسليم الطلب.") })
        setOrders(orders.map((o: any) => o.id === orderId ? { ...o, customerAddress: newOrderAddr } : o))
        setEditingOrderAddr(null)
      } else {
        setOrderAddrMsg({ type: 'error', text: data.error || t("Adres güncellenemedi.", "The address could not be updated.", "تعذّر تحديث العنوان.") })
      }
    } catch (e) {
      setOrderAddrMsg({ type: 'error', text: t("Bağlantı hatası", "Connection error", "خطأ في الاتصال") })
    }
    setTimeout(() => setOrderAddrMsg(null), 4000)
  }

  const handleAddressUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    setAddressLoading(true)
    setAddressMsg(null)

    try {
      const res = await fetch('/api/user/update', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          userId: user.id,
          phone: addressData.phone,
          address: addressData.address
        })
      })

      const data = await res.json()
      if (res.ok) {
        setAddressMsg({ type: 'success', text: t("Teslimat bilgileriniz başarıyla kaydedildi.", "Your delivery details were saved successfully.", "تم حفظ بيانات التسليم بنجاح.") })
        const updated = { ...user, phone: addressData.phone, address: addressData.address }
        setUser(updated)
        localStorage.setItem('user', JSON.stringify(updated))
      } else {
        setAddressMsg({ type: 'error', text: data.error || t("Güncelleme yapılamadı.", "The update could not be made.", "تعذّر إجراء التحديث.") })
      }
    } catch {
      setAddressMsg({ type: 'error', text: t("Bir hata oluştu, lütfen tekrar deneyin.", "An error occurred, please try again.", "حدث خطأ، يرجى المحاولة مرة أخرى.") })
    } finally {
      setAddressLoading(false)
    }
  }

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault()
    if (passwordData.new !== passwordData.confirm) {
      setPwdMsg({ type: 'error', text: t("Yeni şifreler eşleşmiyor.", "The new passwords do not match.", "كلمتا المرور الجديدتان غير متطابقتين.") })
      return
    }
    setPwdLoading(true)
    setPwdMsg(null)

    try {
      const res = await fetch('/api/user/update', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          userId: user.id,
          currentPassword: passwordData.current,
          newPassword: passwordData.new
        })
      })

      const data = await res.json()
      if (res.ok) {
        setPwdMsg({ type: 'success', text: t("Şifreniz başarıyla değiştirildi.", "Your password was changed successfully.", "تم تغيير كلمة المرور بنجاح.") })
        setPasswordData({ current: '', new: '', confirm: '' })
      } else {
        setPwdMsg({ type: 'error', text: data.error || t("Şifre güncellenemedi.", "The password could not be updated.", "تعذّر تحديث كلمة المرور.") })
      }
    } catch {
      setPwdMsg({ type: 'error', text: t("Sunucu hatası oluştu.", "A server error occurred.", "حدث خطأ في الخادم.") })
    } finally {
      setPwdLoading(false)
    }
  }

  const handleAmbassadorApply = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    setApplyLoading(true)
    setApplyMsg(null)

    try {
      const res = await fetch('/api/affiliate/apply', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          userId: user.id,
          instagramHandle: applyInstagram,
          partnerType: applyType
        })
      })

      const data = await res.json()
      if (res.ok && data.success) {
        setApplyMsg({ type: 'success', text: data.message })
        setUser(data.user)
        localStorage.setItem('user', JSON.stringify(data.user))
        fetchUserData(user.id)
      } else {
        setApplyMsg({ type: 'error', text: data.error || t("Başvuru yapılamadı.", "The application could not be submitted.", "تعذّر تقديم الطلب.") })
      }
    } catch {
      setApplyMsg({ type: 'error', text: t("Bağlantı hatası oluştu.", "A connection error occurred.", "حدث خطأ في الاتصال.") })
    } finally {
      setApplyLoading(false)
    }
  }

  const handleConvertToCoupon = async (e: React.FormEvent) => {
    e.preventDefault()
    const amountNum = parseFloat(convertAmount)
    if (!user || !amountNum || amountNum <= 0) return

    setConvertLoading(true)
    setConvertMsg(null)

    try {
      const res = await fetch('/api/affiliate/wallet-to-coupon', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          userId: user.id,
          amount: amountNum
        })
      })

      const data = await res.json()
      if (res.ok && data.success) {
        setConvertMsg({ type: 'success', text: `${data.message} Kodunuz: ${data.coupon}` })
        setConvertAmount('')
        setUser({ ...user, wallet_balance: data.newBalance })
        fetchUserData(user.id)
      } else {
        setConvertMsg({ type: 'error', text: data.error || t("Kupon oluşturulamadı.", "The coupon could not be created.", "تعذّر إنشاء القسيمة.") })
      }
    } catch {
      setConvertMsg({ type: 'error', text: t("Bağlantı hatası oluştu.", "A connection error occurred.", "حدث خطأ في الاتصال.") })
    } finally {
      setConvertLoading(false)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('user')
    // Oturum anahtarı kalırsa bayi fiyatları çıkıştan sonra da görünür.
    localStorage.removeItem('pn_session')
    window.location.href = '/'
  }

  const getOrderStatusText = (status: string) => {
    switch (status) {
      case 'pending': return t("Ödeme Bekliyor", "Awaiting Payment", "بانتظار الدفع")
      case 'paid': return t("Hazırlanıyor / İşlemde", "Preparing / Processing", "قيد التحضير / المعالجة")
      case 'shipped': return t("Kargoya Verildi", "Shipped", "تم الشحن")
      case 'delivered': return t("Teslim Edildi", "Delivered", "تم التسليم")
      case 'cancelled': return t("İptal Edildi", "Cancelled", "أُلغي")
      case 'awaiting_transfer': return t("Havale Bekleniyor", "Awaiting Bank Transfer", "بانتظار التحويل البنكي")
      default: return status
    }
  }

  const displayUser = user || {
    name: t("Değerli Üyemiz", "Valued Member", "عضونا العزيز"),
    email: '',
    partner_type: 'retail',
    referral_code: 'PN-VIP-001',
    wallet_balance: 0,
    earned_samples: 0
  }

  const activeOrders = orders.filter((o: any) => o.status === 'pending' || o.status === 'awaiting_transfer' || o.status === 'paid' || o.status === 'shipped')
  const pastOrders = orders.filter((o: any) => o.status === 'delivered' || o.status === 'cancelled')
  const referralLink = `https://pnparfume.com/?ref=${displayUser.referral_code || ''}`
  const totalReferredCommission = referredOrders.reduce((sum: number, o: any) => sum + (o.affiliateEarned || 0), 0)

  return (
    <div className="min-h-screen bg-background pt-24 pb-20">
      <div className="max-w-6xl mx-auto px-6">
        
        <Link href="/" className="inline-flex items-center text-sm font-medium text-accent-gold hover:text-accent-rose transition-colors mb-8">
          <ArrowLeft size={16} className="mr-2" /> {t("Ana Sayfaya Dön", "Back to Home", "العودة إلى الصفحة الرئيسية")}
        </Link>

        <div className="mb-12 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-4xl font-light tracking-wide mb-2 text-foreground">{t("Hesabım", "My Account", "حسابي")}</h1>
            <p className="text-foreground/60 font-light">{t('Hoş geldin,', 'Welcome,', 'أهلًا بك،')} {displayUser.name}</p>
          </div>

          <div className="flex items-center gap-3">
            {displayUser.partner_type === 'influencer' && (
              <div className="inline-flex items-center gap-2 bg-gradient-to-r from-amber-500/20 to-amber-600/10 border border-amber-500/30 px-4 py-2 rounded-2xl text-accent-gold text-xs font-semibold">
                <Award size={16} /> {t("Resmi Marka Elçisi", "Official Brand Ambassador", "سفير العلامة الرسمي")}
              </div>
            )}

            <button 
              onClick={handleLogout}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 text-xs font-medium transition-colors"
              title={t("Hesaptan Güvenli Çıkış Yap", "Sign out securely", "تسجيل الخروج بأمان")}
            >
              <LogOut size={16} /> {t("Çıkış Yap", "Sign Out", "تسجيل الخروج")}
            </button>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-12">
          
          {/* Sol Menü (Tabs) */}
          <div className="w-full lg:w-64 flex-shrink-0">
            <div className="flex lg:flex-col gap-2 overflow-x-auto pb-4 lg:pb-0">
              <button 
                onClick={() => setActiveTab('ozet')}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors text-left text-sm ${activeTab === 'ozet' ? 'bg-foreground/5 text-foreground font-medium' : 'text-foreground/60 hover:text-foreground hover:bg-foreground/5'}`}
              >
                <Users size={18} /> {t("Hesap Özeti", "Account Summary", "ملخص الحساب")}
              </button>
              <button 
                onClick={() => setActiveTab('siparisler')}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors text-left text-sm ${activeTab === 'siparisler' ? 'bg-foreground/5 text-foreground font-medium' : 'text-foreground/60 hover:text-foreground hover:bg-foreground/5'}`}
              >
                <Package size={18} /> {t("Sipariş Yönetimi", "Order Management", "إدارة الطلبات")}
              </button>
              <button 
                onClick={() => setActiveTab('b2b')}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors text-left text-sm ${activeTab === 'b2b' ? 'bg-accent-gold/15 text-accent-gold font-medium border border-accent-gold/20' : 'text-foreground/60 hover:text-foreground hover:bg-foreground/5'}`}
              >
                <Award size={18} className="text-accent-gold" /> {t("Marka Elçiliği & Kazanç", "Ambassador Program & Earnings", "برنامج السفراء والأرباح")}
              </button>
              <button 
                onClick={() => setActiveTab('kuponlar')}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors text-left text-sm ${activeTab === 'kuponlar' ? 'bg-foreground/5 text-foreground font-medium' : 'text-foreground/60 hover:text-foreground hover:bg-foreground/5'}`}
              >
                <Gift size={18} /> {t("Ayrıcalık & Kuponlar", "Privileges & Coupons", "المزايا والقسائم")}
              </button>
              {(isDealer || displayUser?.is_dealer) && (
                <>
                  <button 
                    onClick={() => setActiveTab('calisma')}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors text-left text-sm ${activeTab === 'calisma' ? 'bg-accent-gold/15 text-accent-gold font-medium border border-accent-gold/20' : 'text-foreground/60 hover:text-foreground hover:bg-foreground/5'}`}
                  >
                    <FileText size={18} className="text-accent-gold" /> {t("Bayinin Çalışma Koşulları", "Dealer Terms & Conditions", "شروط عمل الوكيل")}
                  </button>
                  <button 
                    onClick={() => setActiveTab('bayi-medya')}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors text-left text-sm ${activeTab === 'bayi-medya' ? 'bg-accent-gold/15 text-accent-gold font-medium border border-accent-gold/20' : 'text-foreground/60 hover:text-foreground hover:bg-foreground/5'}`}
                  >
                    <Megaphone size={18} className="text-accent-gold" /> {t("Bülten, Kampanya & Reklamlar", "Bulletins & Ad Tools", "النشرات وأدوات الإعلان")}
                  </button>
                  <button 
                    onClick={() => setActiveTab('bayi-teminat')}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors text-left text-sm ${activeTab === 'bayi-teminat' ? 'bg-accent-gold/15 text-accent-gold font-medium border border-accent-gold/20' : 'text-foreground/60 hover:text-foreground hover:bg-foreground/5'}`}
                  >
                    <Wallet size={18} className="text-accent-gold" /> {t("Teminat & İade Yönetimi", "Deposits & Refunds", "الضمانات والمرتجعات")}
                  </button>
                  <button 
                    onClick={() => {
                      setProductListAccepted(false)
                      setProductListAgreed(false)
                      setActiveTab('urun-listeleri')
                    }}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors text-left text-sm ${activeTab === 'urun-listeleri' ? 'bg-accent-gold/15 text-accent-gold font-medium border border-accent-gold/20' : 'text-foreground/60 hover:text-foreground hover:bg-foreground/5'}`}
                  >
                    <ClipboardList size={18} className="text-accent-gold" /> {t("Ürün Listeleri", "Product Lists", "قوائم المنتجات")}
                  </button>
                  <button 
                    onClick={async () => {
                      setActiveTab('toplu-siparis')
                      const token = localStorage.getItem('pn_session')
                      if (token && savedBulkLists.length === 0) {
                        fetch('/api/dealer/saved-lists', { headers: { Authorization: `Bearer ${token}` } })
                          .then(r => (r.ok ? r.json() : []))
                          .then(list => { if (Array.isArray(list)) setSavedBulkLists(list) })
                          .catch(() => {})
                      }
                      if (dealerProductList.length === 0 && !productListLoading) {
                        setProductListLoading(true)
                        try {
                          const res = await fetch('/api/dealer/product-list', {
                            headers: { Authorization: `Bearer ${token}` },
                          })
                          const data = await res.json()
                          if (res.ok && Array.isArray(data.products)) {
                            setDealerProductList(data.products)
                          }
                        } catch {} finally {
                          setProductListLoading(false)
                        }
                      }
                    }}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors text-left text-sm ${activeTab === 'toplu-siparis' ? 'bg-accent-gold/15 text-accent-gold font-medium border border-accent-gold/20' : 'text-foreground/60 hover:text-foreground hover:bg-foreground/5'}`}
                  >
                    <ShoppingCart size={18} className="text-accent-gold" /> {t("Toplu Sipariş", "Bulk Order", "الطلب بالجملة")}
                  </button>
                </>
              )}
              <button 
                onClick={() => setActiveTab('ayarlar')}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors text-left text-sm ${activeTab === 'ayarlar' ? 'bg-foreground/5 text-foreground font-medium' : 'text-foreground/60 hover:text-foreground hover:bg-foreground/5'}`}
              >
                <Lock size={18} /> {t("Ayarlar ve Güvenlik", "Settings & Security", "الإعدادات والأمان")}
              </button>
              <button 
                onClick={handleLogout}
                className="flex items-center gap-3 px-4 py-3 rounded-xl transition-colors text-left text-sm text-rose-400 hover:bg-rose-500/10 mt-2 border border-rose-500/20"
              >
                <LogOut size={18} /> {t("Çıkış Yap", "Sign Out", "تسجيل الخروج")}
              </button>
            </div>
          </div>

          {/* Sağ İçerik Alanı */}
          <div className="flex-1">
            
            {/* ==================== HESAP OZETI ==================== */}
            {activeTab === 'ozet' && (
              <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                {user && <DealerCatalogCard />}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Cüzdan — pazarlama açısından öne çıkarılsın diye dönen çerçeve */}
                  <div className="rotating-frame rounded-3xl p-[2px]">
                    <div className="bg-background border border-foreground/10 rounded-3xl p-8 relative overflow-hidden h-full">
                      <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
                        <Wallet size={120} />
                      </div>
                      <p className="text-xs uppercase tracking-widest text-foreground/60 mb-2">{t("Cüzdan Bakiyesi", "Wallet Balance", "رصيد المحفظة")}</p>
                      <h2 className="text-4xl font-light text-accent-gold mb-3">{displayUser.wallet_balance} TL</h2>
                      <p className="text-xs text-foreground/70 leading-relaxed font-light mb-4">
                        {t("Tavsiye ve elçilik kazançlarınızı sonraki alışverişlerinizde harcayabilir veya kupona dönüştürebilirsiniz.", "You can spend your referral and ambassador earnings on your next purchases or convert them into coupons.", "يمكنك إنفاق أرباح الإحالة والسفارة في مشترياتك القادمة أو تحويلها إلى قسائم.")}
                      </p>
                      <button
                        onClick={() => setActiveTab('b2b')}
                        className="inline-flex items-center gap-1.5 text-xs text-accent-gold hover:underline font-medium"
                      >
                        {t("Kazanç Paneline Git", "Go to Earnings Panel", "انتقل إلى لوحة الأرباح")} <ChevronRight size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Son Siparişler Özeti */}
                  <div className="bg-foreground/5 border border-foreground/10 rounded-3xl p-8">
                    <p className="text-xs uppercase tracking-widest text-foreground/60 mb-2">{t("Toplam Siparişiniz", "Your Total Orders", "إجمالي طلباتك")}</p>
                    <h2 className="text-4xl font-light text-foreground mb-3">{orders.length} Adet</h2>
                    <p className="text-xs text-foreground/70 leading-relaxed font-light mb-4">
                      {t("Aktif ve geçmiş tüm parfüm siparişlerinizi ve kargo durumunu anlık takip edin.", "Track all your active and past perfume orders and shipping status in real time.", "تابع جميع طلبات العطور النشطة والسابقة وحالة الشحن لحظة بلحظة.")}
                    </p>
                    <button 
                      onClick={() => setActiveTab('siparisler')}
                      className="inline-flex items-center gap-1.5 text-xs text-foreground hover:text-accent-gold transition-colors font-medium"
                    >
                      {t("Siparişleri İncele", "View Orders", "عرض الطلبات")} <ChevronRight size={14} />
                    </button>
                  </div>
                </div>

                {/* Hızlı Davet & Paylaşım Kartı — pazarlama açısından en önemlisi, dönen çerçeve */}
                <div className="rotating-frame rounded-3xl p-[2px]">
                <div className="bg-gradient-to-br from-amber-500/10 via-background to-accent-gold/5 border border-accent-gold/20 rounded-3xl p-8">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div>
                      <span className="text-xs uppercase tracking-widest text-accent-gold font-bold block mb-1">Tavsiye Et & Kazan</span>
                      <h3 className="text-xl font-light text-foreground mb-1.5">{t("Satın Al → Memnun Ol → Tavsiye Et → Kazan", "Buy → Enjoy → Recommend → Earn", "اشترِ ← استمتع ← رشّح ← اربح")}</h3>
                      <p className="text-xs text-foreground/70 font-light max-w-lg mb-2">
                        {t("Sana özel referans kodunla alışveriş yapan her arkadaşın için sipariş tutarının %15'i anında cüzdanına yansır.", "For every friend who shops with your personal referral code, 15% of the order amount is instantly added to your wallet.", "عن كل صديق يتسوق برمز الإحالة الخاص بك، تُضاف 15% من قيمة الطلب فورًا إلى محفظتك.")}
                      </p>
                      <p className="text-xs text-foreground/70 font-light max-w-lg">
                        {t("Kazandığın kuponları ürüne dönüştürebilir, yeni gelen kokularımızı satışa çıkmadan önce test etme şansını yakalayabilirsin.", "You can turn your earned coupons into products and get the chance to test our new scents before they go on sale.", "يمكنك تحويل القسائم التي ربحتها إلى منتجات والحصول على فرصة تجربة عطورنا الجديدة قبل طرحها للبيع.")}
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3">
                      <button 
                        onClick={() => {
                          navigator.clipboard.writeText(referralLink)
                          setCopiedRefLink(true)
                          setTimeout(() => setCopiedRefLink(false), 2000)
                        }}
                        className="bg-foreground text-background px-5 py-3 rounded-xl text-xs font-medium hover:bg-accent-gold transition-colors flex items-center justify-center gap-2"
                      >
                        {copiedRefLink ? <Check size={14} /> : <Copy size={14} />}
                        {copiedRefLink ? t("Link Kopyalandı", "Link Copied", "تم نسخ الرابط") : t("Referans Linkini Kopyala", "Copy Referral Link", "انسخ رابط الإحالة")}
                      </button>

                      <a 
                        href={`https://wa.me/?text=${encodeURIComponent(`PN Parfüm'de sana özel %10 indirim hediyem var! Özel koku koleksiyonunu keşfetmek için linke tıkla: ${referralLink}`)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-3 rounded-xl text-xs font-medium transition-colors flex items-center justify-center gap-2"
                      >
                        <MessageCircle size={14} /> {t("WhatsApp'ta Paylaş", "Share on WhatsApp", "شارك عبر واتساب")}
                      </a>
                    </div>
                  </div>
                </div>
                </div>
              </div>
            )}

            {/* ==================== MARKA ELCILIGI & KAZANC PANELI ==================== */}
            {activeTab === 'b2b' && (
              <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs uppercase tracking-widest text-accent-gold font-bold">{t("PN Marka Elçiliği", "PN Brand Ambassador", "سفير علامة PN")}</span>
                    <span className="bg-accent-gold/20 text-accent-gold text-[10px] font-bold px-2 py-0.5 rounded-full">%15 Komisyon</span>
                  </div>
                  <h2 className="text-3xl font-light text-foreground mb-2">{t("Elçi & Ortaklık Kazanç Paneli", "Ambassador & Partnership Earnings Panel", "لوحة أرباح السفراء والشراكة")}</h2>
                  <p className="text-foreground/60 text-sm font-light">{t("Referans kodunuzla yönlendirdiğiniz siparişleri ve hakedişlerinizi buradan yönetin.", "Manage the orders you referred with your referral code and your earnings here.", "أدر هنا الطلبات التي أحلتها برمز الإحالة الخاص بك ومستحقاتك.")}</p>
                </div>

                {/* Elçilik Metrikleri */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                  <div className="bg-foreground/5 border border-foreground/10 rounded-2xl p-6">
                    <span className="text-xs text-foreground/50 uppercase tracking-widest block mb-1">{t("Kullanılabilir Bakiye", "Available Balance", "الرصيد المتاح")}</span>
                    <div className="text-3xl font-light text-accent-gold">{displayUser.wallet_balance} TL</div>
                    <span className="text-[11px] text-foreground/40 mt-1 block">{t("Alışverişte veya kuponda kullanılabilir", "Usable for shopping or coupons", "يمكن استخدامه في التسوق أو القسائم")}</span>
                  </div>

                  <div className="bg-foreground/5 border border-foreground/10 rounded-2xl p-6">
                    <span className="text-xs text-foreground/50 uppercase tracking-widest block mb-1">{t("Yönlendirilen Sipariş", "Referred Orders", "الطلبات المُحالة")}</span>
                    <div className="text-3xl font-light text-foreground">{referredOrders.length} Adet</div>
                    <span className="text-[11px] text-foreground/40 mt-1 block">{t("Referansınızla tamamlanan", "Completed with your referral", "المكتملة عبر إحالتك")}</span>
                  </div>

                  <div className="bg-foreground/5 border border-foreground/10 rounded-2xl p-6">
                    <span className="text-xs text-foreground/50 uppercase tracking-widest block mb-1">{t("Toplam Hakediş Kazancı", "Total Commission Earned", "إجمالي العمولة المكتسبة")}</span>
                    <div className="text-3xl font-light text-emerald-600">{totalReferredCommission} TL</div>
                    <span className="text-[11px] text-foreground/40 mt-1 block">{t("Bugüne kadar üretilen komisyon", "Commission generated to date", "العمولة المتولدة حتى الآن")}</span>
                  </div>
                </div>

                {/* Özel Paylaşım Araçları */}
                <div className="bg-foreground/5 border border-foreground/10 rounded-3xl p-8 space-y-6">
                  <h3 className="text-lg font-light text-foreground flex items-center gap-2">
                    <Share2 size={18} className="text-accent-gold" /> {t("Paylaşım & Davet Araçlarınız", "Your Sharing & Invitation Tools", "أدوات المشاركة والدعوة")}
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Referans Kodu */}
                    <div className="bg-background p-5 rounded-2xl border border-foreground/10 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-foreground/50 font-medium block">{t("Özel İndirim Kodunuz (%10 İndirim):", "Your Discount Code (10% off):", "رمز الخصم الخاص بك (خصم 10%):")}</span>
                        {!editingRefCode && (
                          <button
                            type="button"
                            onClick={() => {
                              setRefCodeInput(displayUser.referral_code || '')
                              setRefCodeMsg(null)
                              setEditingRefCode(true)
                            }}
                            className="text-[11px] font-medium text-accent-gold hover:underline"
                          >
                            {t("Kodu Değiştir", "Rename Code", "تغيير الرمز")}
                          </button>
                        )}
                      </div>

                      {editingRefCode ? (
                        <div className="flex flex-wrap items-center gap-2 bg-foreground/5 p-2.5 rounded-xl">
                          <input
                            type="text"
                            value={refCodeInput}
                            onChange={e => setRefCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))}
                            placeholder="ORNEK10"
                            maxLength={24}
                            className="flex-1 min-w-[120px] bg-background border border-foreground/15 rounded-lg px-3 py-1.5 font-mono font-bold text-sm text-foreground focus:outline-none focus:border-accent-gold"
                          />
                          <button
                            type="button"
                            disabled={refCodeSaving}
                            onClick={async () => {
                              setRefCodeMsg(null)
                              setRefCodeSaving(true)
                              try {
                                const token = localStorage.getItem('pn_session')
                                const res = await fetch('/api/affiliate/rename-code', {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                                  body: JSON.stringify({ code: refCodeInput }),
                                })
                                const data = await res.json()
                                if (!res.ok) throw new Error(data?.error || 'Kod değiştirilemedi')
                                const updatedUser = { ...displayUser, referral_code: data.referral_code }
                                setUser(updatedUser)
                                try { localStorage.setItem('user', JSON.stringify(updatedUser)) } catch {}
                                setEditingRefCode(false)
                                setRefCodeMsg({ type: 'success', text: t('İndirim kodunuz güncellendi.', 'Your discount code has been updated.', 'تم تحديث رمز الخصم الخاص بك.') })
                              } catch (err: any) {
                                setRefCodeMsg({ type: 'error', text: err?.message || t('Kod değiştirilemedi.', 'Could not rename code.', 'تعذر تغيير الرمز.') })
                              } finally {
                                setRefCodeSaving(false)
                              }
                            }}
                            className="px-3 py-1.5 rounded-lg bg-accent-gold text-background text-xs font-semibold hover:opacity-90 disabled:opacity-50"
                          >
                            {refCodeSaving ? '...' : t("Kaydet", "Save", "حفظ")}
                          </button>
                          <button
                            type="button"
                            onClick={() => { setEditingRefCode(false); setRefCodeMsg(null) }}
                            className="px-2.5 py-1.5 rounded-lg bg-foreground/10 text-foreground/70 text-xs hover:bg-foreground/15"
                          >
                            {t("İptal", "Cancel", "إلغاء")}
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between bg-foreground/5 p-3 rounded-xl">
                          <span className="font-mono font-bold text-accent-gold text-base">{displayUser.referral_code}</span>
                          <button 
                            onClick={() => {
                              navigator.clipboard.writeText(displayUser.referral_code)
                              setCopiedRefCode(true)
                              setTimeout(() => setCopiedRefCode(false), 2000)
                            }}
                            className="text-xs text-foreground hover:text-accent-gold flex items-center gap-1"
                          >
                            {copiedRefCode ? <Check size={13} /> : <Copy size={13} />}
                            {copiedRefCode ? t("Kopyalandı", "Copied", "تم النسخ") : t("Kodu Kopyala", "Copy Code", "انسخ الرمز")}
                          </button>
                        </div>
                      )}
                      {refCodeMsg && (
                        <p className={`text-[11px] ${refCodeMsg.type === 'success' ? 'text-emerald-500' : 'text-rose-500'}`}>
                          {refCodeMsg.text}
                        </p>
                      )}
                      <p className="text-[11px] text-foreground/50">{t("Arkadaşlarınız sepet ekranında bu kodu girerek %10 indirim kazanır.", "Your friends get 10% off by entering this code at checkout.", "يحصل أصدقاؤك على خصم 10% بإدخال هذا الرمز في السلة.")}</p>
                    </div>

                    {/* Referans Linki */}
                    <div className="bg-background p-5 rounded-2xl border border-foreground/10 space-y-2">
                      <span className="text-xs text-foreground/50 font-medium block">Direkt Davet Linkiniz:</span>
                      <div className="flex items-center justify-between bg-foreground/5 p-3 rounded-xl">
                        <span className="font-mono text-xs text-foreground/80 truncate max-w-[180px]">{referralLink}</span>
                        <button 
                          onClick={() => {
                            navigator.clipboard.writeText(referralLink)
                            setCopiedRefLink(true)
                            setTimeout(() => setCopiedRefLink(false), 2000)
                          }}
                          className="text-xs text-foreground hover:text-accent-gold flex items-center gap-1"
                        >
                          {copiedRefLink ? <Check size={13} /> : <Copy size={13} />}
                          {copiedRefLink ? t("Kopyalandı", "Copied", "تم النسخ") : t("Linki Kopyala", "Copy Link", "انسخ الرابط")}
                        </button>
                      </div>
                      <p className="text-[11px] text-foreground/50">{t("Bu linke tıklayarak gelen ziyaretçiler 30 gün boyunca sizinle eşleşir.", "Visitors who arrive through this link are matched with you for 30 days.", "يرتبط بك الزوار القادمون عبر هذا الرابط لمدة 30 يومًا.")}</p>
                    </div>
                  </div>
                </div>

                {/* Bakiye Kullanımı / Kupona Dönüştürme */}
                <div className="bg-foreground/5 border border-foreground/10 rounded-3xl p-8">
                  <h3 className="text-lg font-light text-foreground mb-4 flex items-center gap-2">
                    <Gift size={18} className="text-accent-gold" /> {t("Bakiyeyi Hediye Kuponuna Dönüştür", "Convert Balance to a Gift Coupon", "حوّل الرصيد إلى قسيمة هدية")}
                  </h3>
                  <p className="text-xs text-foreground/60 font-light mb-6">
                    {t("Cüzdanınızdaki bakiyeyi dilediğiniz tutarda PN Parfüm alışveriş çekine (%100 geçerli kupona) anında dönüştürebilirsiniz.", "You can instantly convert your wallet balance, in any amount you like, into a PN Parfüm shopping voucher (a 100% valid coupon).", "يمكنك تحويل رصيد محفظتك فورًا بأي مبلغ تريده إلى قسيمة تسوق من PN Parfüm (قسيمة صالحة 100%).")}
                  </p>

                  {convertMsg && (
                    <div className={`mb-6 p-4 rounded-xl text-xs flex items-center gap-2 border ${convertMsg.type === 'success' ? 'bg-emerald-500/10 text-emerald-700 border-emerald-500/20' : 'bg-rose-500/10 text-rose-700 border-rose-500/20'}`}>
                      <AlertCircle size={15} /> {convertMsg.text}
                    </div>
                  )}

                  <form onSubmit={handleConvertToCoupon} className="flex flex-col sm:flex-row gap-3 max-w-md">
                    <input 
                      type="number"
                      placeholder={`Tutar girin (Maks: ${displayUser.wallet_balance} TL)`}
                      value={convertAmount}
                      onChange={e => setConvertAmount(e.target.value)}
                      max={displayUser.wallet_balance}
                      min="10"
                      className="flex-1 bg-background border border-foreground/10 rounded-xl px-4 py-3 text-sm focus:border-accent-gold outline-none"
                    />
                    <button 
                      type="submit"
                      disabled={convertLoading || !displayUser.wallet_balance || displayUser.wallet_balance <= 0}
                      className="bg-foreground text-background px-6 py-3 rounded-xl text-xs font-medium hover:bg-accent-gold transition-colors disabled:opacity-40 whitespace-nowrap"
                    >
                      {convertLoading ? t("Oluşturuluyor...", "Creating...", "جارٍ الإنشاء...") : t("Kupona Dönüştür", "Convert to Coupon", "حوّل إلى قسيمة")}
                    </button>
                  </form>
                </div>

                {/* Yönlendirilen Siparişler Tablosu */}
                <div>
                  <h3 className="text-lg font-light text-foreground mb-4 flex items-center gap-2">
                    <TrendingUp size={18} className="text-accent-gold" /> Yönlendirilen Siparişler ({referredOrders.length})
                  </h3>

                  <div className="bg-background border border-foreground/10 rounded-3xl overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="bg-foreground/5 border-b border-foreground/10 text-foreground/50 font-semibold">
                          <th className="px-6 py-4">{t("Sipariş No", "Order No", "رقم الطلب")}</th>
                          <th className="px-6 py-4">{t("Tarih", "Date", "التاريخ")}</th>
                          <th className="px-6 py-4">{t("Sipariş Tutarı", "Order Amount", "قيمة الطلب")}</th>
                          <th className="px-6 py-4">{t("Durum", "Status", "الحالة")}</th>
                          <th className="px-6 py-4 text-right">{t("Kazanılan Komisyon (%15)", "Commission Earned (15%)", "العمولة المكتسبة (15%)")}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-foreground/5">
                        {referredOrders.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="p-8 text-center text-foreground/40">
                              {t("Henüz referans kodunuzla verilmiş bir sipariş bulunmuyor. Linkinizi paylaşarak kazanmaya başlayabilirsiniz!", "There are no orders placed with your referral code yet. Start earning by sharing your link!", "لا توجد طلبات بعد برمز الإحالة الخاص بك. ابدأ الربح بمشاركة رابطك!")}
                            </td>
                          </tr>
                        ) : (
                          referredOrders.map((ro: any) => (
                            <tr key={ro.id} className="hover:bg-foreground/[0.02]">
                              <td className="px-6 py-4 font-mono font-medium text-foreground/80">
                                PN-***{ro.orderNumber?.slice(-4)}
                              </td>
                              <td className="px-6 py-4 text-foreground/60">
                                {new Date(ro.createdAt).toLocaleDateString('tr-TR')}
                              </td>
                              <td className="px-6 py-4 font-medium text-foreground">
                                {ro.totalAmount} TL
                              </td>
                              <td className="px-6 py-4">
                                <span className={`px-2.5 py-1 rounded-full text-[10px] font-semibold ${
                                  ro.status === 'delivered' ? 'bg-emerald-500/10 text-emerald-600' :
                                  ro.status === 'paid' ? 'bg-blue-500/10 text-blue-600' : 'bg-foreground/5 text-foreground/60'
                                }`}>
                                  {getOrderStatusText(ro.status)}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-right font-bold text-accent-gold text-sm">
                                +{ro.affiliateEarned || Math.round(ro.totalAmount * 0.15)} TL
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Marka Elçiliği Başvuru / Aktivasyon Alanı (Eğer henüz influencer değilse) */}
                {displayUser.partner_type === 'retail' && (
                  <div className="bg-gradient-to-br from-accent-gold/10 via-background to-foreground/5 border border-accent-gold/30 rounded-3xl p-8">
                    <div className="max-w-xl">
                      <span className="text-xs uppercase tracking-widest text-accent-gold font-bold block mb-1">{t("Ayrıcalıklı Elçi Programı", "Exclusive Ambassador Program", "برنامج السفراء الحصري")}</span>
                      <h3 className="text-2xl font-light text-foreground mb-2">{t("PN Parfüm Marka Elçisi Olun", "Become a PN Parfüm Brand Ambassador", "كن سفيرًا لعلامة PN Parfüm")}</h3>
                      <p className="text-xs text-foreground/70 font-light leading-relaxed mb-6">
                        {t("Sosyal medya takipçilerinize veya çevrenize imza kokularımızı tavsiye ederek her başarılı siparişten anında %15 net komisyon kazanın.", "Recommend our signature scents to your social media followers or circle and earn an instant 15% net commission on every successful order.", "رشّح عطورنا المميزة لمتابعيك أو لمحيطك واربح عمولة صافية 15% فورًا عن كل طلب ناجح.")}
                      </p>

                      {applyMsg && (
                        <div className={`mb-6 p-4 rounded-xl text-xs flex items-center gap-2 border ${applyMsg.type === 'success' ? 'bg-emerald-500/10 text-emerald-700 border-emerald-500/20' : 'bg-rose-500/10 text-rose-700 border-rose-500/20'}`}>
                          <AlertCircle size={15} /> {applyMsg.text}
                        </div>
                      )}

                      <form onSubmit={handleAmbassadorApply} className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input 
                            type="text" 
                            placeholder={t("Instagram / TikTok @kullanıcıadınız", "Instagram / TikTok @yourusername", "Instagram / TikTok @اسم_المستخدم")}
                            value={applyInstagram}
                            onChange={e => setApplyInstagram(e.target.value)}
                            className="bg-background border border-foreground/10 rounded-xl px-4 py-3 text-xs focus:border-accent-gold outline-none"
                          />
                          <select 
                            value={applyType}
                            onChange={e => setApplyType(e.target.value as any)}
                            className="bg-background border border-foreground/10 rounded-xl px-4 py-3 text-xs focus:border-accent-gold outline-none"
                          >
                            <option value="influencer">{t("Influencer / Bireysel Elçi", "Influencer / Individual Ambassador", "مؤثر / سفير فردي")}</option>
                            <option value="b2b_sampler">Kurumsal / B2B Sampler</option>
                          </select>
                        </div>
                        <button 
                          type="submit"
                          disabled={applyLoading}
                          className="bg-foreground text-background px-8 py-3 rounded-xl text-xs font-semibold hover:bg-accent-gold transition-colors shadow-lg"
                        >
                          {applyLoading ? t("Aktif Ediliyor...", "Activating...", "جارٍ التفعيل...") : t("Marka Elçisi Olarak Başla", "Start as a Brand Ambassador", "ابدأ كسفير للعلامة")}
                        </button>
                      </form>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ==================== SIPARISLER ==================== */}
            {activeTab === 'siparisler' && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <h2 className="text-2xl font-light text-foreground">{t("Sipariş Yönetimi", "Order Management", "إدارة الطلبات")}</h2>
                  <div className="flex gap-2 bg-foreground/5 p-1 rounded-xl w-fit">
                    <button 
                      onClick={() => setOrderSubTab('aktif')}
                      className={`px-4 py-2 rounded-lg text-xs font-medium transition-colors ${orderSubTab === 'aktif' ? 'bg-background text-foreground shadow-sm' : 'text-foreground/60 hover:text-foreground'}`}
                    >
                      {t("Aktif Siparişler (", "Active Orders (", "الطلبات النشطة (")}{activeOrders.length})
                    </button>
                    <button 
                      onClick={() => setOrderSubTab('gecmis')}
                      className={`px-4 py-2 rounded-lg text-xs font-medium transition-colors ${orderSubTab === 'gecmis' ? 'bg-background text-foreground shadow-sm' : 'text-foreground/60 hover:text-foreground'}`}
                    >
                      {t("Geçmiş Siparişler (", "Past Orders (", "الطلبات السابقة (")}{pastOrders.length})
                    </button>
                  </div>
                </div>

                {orderAddrMsg && (
                  <div className={`p-4 rounded-xl text-sm flex items-center gap-3 border ${orderAddrMsg.type === 'success' ? 'bg-green-500/10 text-green-700 border-green-500/20' : 'bg-red-500/10 text-red-700 border-red-500/20'}`}>
                    <AlertCircle size={18} /> {orderAddrMsg.text}
                  </div>
                )}

                <div className="space-y-4">
                  {(orderSubTab === 'aktif' ? activeOrders : pastOrders).map((order: any) => (
                    <div key={order.id} className="bg-background border border-foreground/10 rounded-3xl p-6 lg:p-8">
                      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-foreground/10 mb-6">
                        <div>
                          <p className="text-xs uppercase tracking-widest text-foreground/50 mb-1">{t("Sipariş No", "Order No", "رقم الطلب")}</p>
                          <p className="font-mono text-sm text-foreground font-semibold">{order.orderNumber || order.id}</p>
                        </div>
                        <div>
                          <p className="text-xs uppercase tracking-widest text-foreground/50 mb-1">{t("Tarih", "Date", "التاريخ")}</p>
                          <p className="text-sm text-foreground font-light">{new Date(order.createdAt).toLocaleDateString('tr-TR')}</p>
                        </div>
                        <div>
                          <p className="text-xs uppercase tracking-widest text-foreground/50 mb-1">{t("Toplam Tutar", "Total Amount", "المبلغ الإجمالي")}</p>
                          <p className="text-sm font-medium text-accent-gold">{order.totalAmount} TL</p>
                        </div>
                        <div>
                          <p className="text-xs uppercase tracking-widest text-foreground/50 mb-1">{t("Durum", "Status", "الحالة")}</p>
                          <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${
                            order.status === 'delivered' ? 'bg-green-500/10 text-green-700' :
                            order.status === 'shipped' ? 'bg-purple-500/10 text-purple-700' :
                            order.status === 'paid' ? 'bg-blue-500/10 text-blue-700' : 'bg-amber-500/10 text-amber-700'
                          }`}>
                            {getOrderStatusText(order.status)}
                          </span>
                        </div>
                      </div>

                      {/* Kargo Takip Bilgisi */}
                      {(order.status === 'shipped' || order.status === 'delivered') && order.trackingCode && (
                        <div className="bg-purple-500/10 border border-purple-500/20 p-4 rounded-xl mb-4 flex items-center justify-between text-xs">
                          <div>
                            <span className="font-semibold text-purple-600">{order.cargoCompany || 'Kargo'}: </span>
                            <span className="font-mono text-foreground font-medium ml-1">{order.trackingCode}</span>
                          </div>
                          <span className="bg-purple-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">{t("Kargoda", "In Transit", "قيد الشحن")}</span>
                        </div>
                      )}

                      {/* Fatura (muhasebe resmî faturayı kestiyse) */}
                      {order.invoiceReady && (
                        <div className="bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-xl mb-4 flex items-center justify-between text-xs">
                          <span className="font-semibold text-emerald-700">{t("Faturanız hazır", "Your invoice is ready", "فاتورتك جاهزة")}</span>
                          <button
                            onClick={() => downloadInvoice(order.id, order.orderNumber)}
                            disabled={invoiceLoadingId === order.id}
                            className="bg-emerald-600 text-white text-[11px] font-bold px-3 py-1.5 rounded-lg hover:bg-emerald-700 disabled:opacity-50"
                          >
                            {invoiceLoadingId === order.id ? t("İndiriliyor...", "Downloading...", "جارٍ التنزيل...") : t("Faturanı indir", "Download invoice", "تنزيل الفاتورة")}
                          </button>
                        </div>
                      )}

                      {/* Sipariş İçeriği */}
                      <div className="w-full">
                        <p className="text-xs uppercase tracking-widest text-foreground/50 mb-3">{t("Sipariş İçeriği", "Order Contents", "محتويات الطلب")}</p>
                        <ul className="space-y-2 mb-4">
                          {(order.items as any[])?.map((item: any, idx: number) => (
                            <li key={idx} className="flex justify-between items-center text-sm">
                              <span className="text-foreground/80 font-light">{item.quantity}x {item.name}</span>
                              <span className="font-mono text-xs text-foreground/40">{item.price} TL</span>
                            </li>
                          ))}
                        </ul>
                        
                        <div className="bg-foreground/5 p-4 rounded-xl mt-4">
                          <div className="flex justify-between items-start mb-2">
                            <p className="text-xs uppercase tracking-widest text-foreground/50">Teslimat Adresi</p>
                            {(order.status === 'pending' || order.status === 'paid') && (
                              <button 
                                onClick={() => {
                                  setEditingOrderAddr(order.id)
                                  setNewOrderAddr(order.customerAddress || '')
                                }}
                                className="text-xs text-accent-gold hover:underline"
                              >
                                {t("Adresi Değiştir", "Change Address", "تغيير العنوان")}
                              </button>
                            )}
                          </div>
                          
                          {editingOrderAddr === order.id ? (
                            <div className="mt-2 space-y-3">
                              <textarea 
                                value={newOrderAddr}
                                onChange={e => setNewOrderAddr(e.target.value)}
                                className="w-full bg-background border border-foreground/10 rounded-lg p-3 text-sm focus:border-accent-gold outline-none"
                                rows={3}
                              />
                              <div className="flex gap-2">
                                <button onClick={() => handleOrderAddrUpdate(order.id)} className="bg-foreground text-background px-4 py-2 rounded-lg text-xs hover:bg-accent-gold transition-colors">Kaydet</button>
                                <button onClick={() => setEditingOrderAddr(null)} className="px-4 py-2 rounded-lg text-xs hover:bg-foreground/5">{t("İptal", "Cancel", "إلغاء")}</button>
                              </div>
                            </div>
                          ) : (
                            <p className="text-sm text-foreground/80">{order.customerAddress || t("Adres bilgisi bulunamadı", "No address information found", "لم يتم العثور على معلومات العنوان")}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}

                  {(orderSubTab === 'aktif' ? activeOrders : pastOrders).length === 0 && (
                    <div className="text-center py-12 text-foreground/40 font-light bg-foreground/5 rounded-3xl">
                      {t("Bu kategoride siparişiniz bulunmamaktadır.", "You have no orders in this category.", "ليس لديك طلبات في هذه الفئة.")}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ==================== AYRICALIKLAR & KUPONLAR ==================== */}
            {activeTab === 'kuponlar' && (
              <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div>
                  <h2 className="text-2xl font-light mb-2 text-foreground">{t("Kupon ve Ayrıcalık Kasası", "Coupon & Privilege Vault", "خزنة القسائم والمزايا")}</h2>
                  <p className="text-foreground/60 text-sm font-light">{t("Hesabınıza tanımlanmış indirim kuponları ve hediye hakları.", "Discount coupons and gift entitlements assigned to your account.", "قسائم الخصم والهدايا المخصصة لحسابك.")}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {displayUser.coupons?.map((coupon: any, idx: number) => (
                    <div key={idx} className="bg-foreground/5 border border-foreground/10 rounded-2xl p-6 relative flex flex-col justify-between">
                      <div>
                        <span className="text-xs uppercase tracking-widest text-accent-gold block mb-1">
                          {coupon.discount_type === 'bogo' ? '1 Alana 1 Bedava' : coupon.discount_type === 'percentage' ? `%${coupon.value} İndirim` : `${coupon.value} TL İndirim`}
                        </span>
                        <h4 className="text-lg font-light text-foreground mb-4">{t("Özel Kupon", "Special Coupon", "قسيمة خاصة")}</h4>
                      </div>
                      <div className="bg-background p-3 rounded-xl flex items-center justify-between border border-foreground/10">
                        <span className="font-mono text-sm font-bold text-foreground">{coupon.code}</span>
                        <button 
                          onClick={() => {
                            navigator.clipboard.writeText(coupon.code)
                            alert(t("Kupon kodu kopyalandı!", "Coupon code copied!", "تم نسخ رمز القسيمة!"))
                          }}
                          className="text-xs text-accent-gold hover:underline"
                        >
                          Kopyala
                        </button>
                      </div>
                    </div>
                  ))}

                  {(!displayUser.coupons || displayUser.coupons.length === 0) && (
                    <div className="col-span-2 text-center py-12 text-foreground/40 font-light bg-foreground/5 rounded-3xl">
                      {t("Tanımlı kuponunuz bulunmuyor.", "You have no coupons.", "ليس لديك قسائم.")}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ==================== BAYI CALISMA KOSULLARI ==================== */}
            {activeTab === 'calisma' && (isDealer || displayUser?.is_dealer) && (
              <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div>
                  <h2 className="text-2xl font-light mb-2 text-foreground">{t("Bayinin Çalışma Koşulları", "Dealer Terms & Conditions", "شروط عمل الوكيل")}</h2>
                  <p className="text-foreground/60 text-sm font-light">
                    {t("Hesabınıza tanımlı güncel iskonto oranınız ve ücretsiz kargo baremleriniz aşağıdadır.", "Your current discount rate and free shipping thresholds are listed below.", "فيما يلي نسبة الخصم الحالية وحدود الشحن المجاني المخصصة لحسابك.")}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="bg-background border border-accent-gold/30 rounded-3xl p-6 flex flex-col justify-between">
                    <div>
                      <div className="text-xs font-bold uppercase tracking-widest text-accent-gold mb-2">{t("Bayi Sınıfınız", "Dealer Tier", "فئة الوكيل")}</div>
                      <div className="text-xl font-medium text-foreground">{dealerTerms?.dealerTierLabel || 'Dijital Bayilik'}</div>
                      <p className="text-xs text-foreground/50 mt-2">{t("Hesabınıza tanımlı aktif bayi grubunuz.", "Your active dealer group.", "مجموعة الوكيل النشطة لحسابك.")}</p>
                    </div>
                    {(dealerTerms?.dealerTier === 'tier1_store' || dealerTerms?.dealerTier === 'tier2_digital') && (
                      <div className="mt-4 pt-4 border-t border-foreground/10 space-y-2">
                        <button
                          type="button"
                          disabled={barcodeReqLoading}
                          onClick={async () => {
                            setBarcodeReqMsg(null)
                            setBarcodeReqLoading(true)
                            try {
                              const token = localStorage.getItem('pn_session')
                              const res = await fetch('/api/dealer/barcode-module-request', {
                                method: 'POST',
                                headers: { Authorization: `Bearer ${token}` },
                              })
                              if (!res.ok) throw new Error()
                              setBarcodeReqMsg({
                                type: 'success',
                                text: t(
                                  'Barkodlu Satış Modülü başvurunuz muhasebe@pienparfume.com.tr adresine iletildi.',
                                  'Your Barcode Sales Module application has been sent to muhasebe@pienparfume.com.tr.',
                                  'تم إرسال طلب وحدة البيع بالباركود إلى muhasebe@pienparfume.com.tr.'
                                ),
                              })
                            } catch {
                              setBarcodeReqMsg({
                                type: 'error',
                                text: t('Başvuru gönderilemedi, lütfen tekrar deneyin.', 'Could not submit application.', 'تعذر إرسال الطلب.'),
                              })
                            } finally {
                              setBarcodeReqLoading(false)
                            }
                          }}
                          className="w-full px-4 py-2.5 rounded-xl bg-accent-gold text-background text-xs font-semibold hover:opacity-90 transition-opacity disabled:opacity-50"
                        >
                          {barcodeReqLoading
                            ? t('Gönderiliyor...', 'Sending...', 'جارٍ الإرسال...')
                            : t('Barkodlu Satış Modülü Başvur', 'Apply for Barcode Sales Module', 'التقديم لوحدة البيع بالباركود')}
                        </button>
                        {barcodeReqMsg && (
                          <div className={`text-[11px] px-3 py-2 rounded-xl border ${barcodeReqMsg.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-rose-500/10 border-rose-500/30 text-rose-400'}`}>
                            {barcodeReqMsg.text}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="bg-background border border-accent-gold/30 rounded-3xl p-6">
                    <div className="text-xs font-bold uppercase tracking-widest text-accent-gold mb-2">{t("İskonto Oranınız", "Discount Rate", "نسبة الخصم")}</div>
                    <div className="text-3xl font-light text-foreground">%{dealerTerms?.discountPercent ?? 40}</div>
                    <p className="text-xs text-foreground/50 mt-2">{t("Ürün kartlarında \"Size Özel Fiyat\" olarak uygulanır.", "Applied as \"Special Price\" on product pages.", "تُطبق كـ \"سعر خاص لك\" في صفحات المنتجات.")}</p>
                  </div>

                  <div className="bg-background border border-foreground/10 rounded-3xl p-6">
                    <div className="text-xs font-bold uppercase tracking-widest text-foreground/60 mb-2 flex items-center gap-1.5">
                      <Truck size={14} className="text-accent-gold" /> {t("Ücretsiz Kargo Baremleri", "Free Shipping Thresholds", "حدود الشحن المجاني")}
                    </div>
                    <div className="text-lg font-medium text-foreground">
                      {(dealerTerms?.freeShippingMinQty ?? 10)} {t("adet ve üzeri", "pcs or more", "قطعة فأكثر")}
                      <span className="text-foreground/40 mx-1.5">{t("veya", "or", "أو")}</span>
                      {(dealerTerms?.freeShippingMinAmount ?? 4000).toLocaleString('tr-TR')} TL+
                    </div>
                    <p className="text-xs text-foreground/50 mt-2">
                      {t(`Baremlerin altında standart kargo ücreti (${dealerTerms?.shippingCost ?? 120} TL) uygulanır.`, `Below thresholds, standard shipping (${dealerTerms?.shippingCost ?? 120} TL) applies.`, `دون ذلك تُطبق رسوم الشحن القياسية (${dealerTerms?.shippingCost ?? 120} ليرة).`)}
                    </p>
                  </div>
                </div>

                <div className="bg-foreground/[0.02] border border-foreground/10 rounded-3xl p-6 space-y-3 text-sm text-foreground/80">
                  <div className="font-medium text-foreground flex items-center gap-2">
                    <ShieldCheck size={16} className="text-accent-gold" /> {t("Ticari Kurallar Özeti", "Summary of Commercial Rules", "ملخص الشروط التجارية")}
                  </div>
                  <ul className="list-disc list-inside space-y-1.5 text-xs text-foreground/70">
                    <li>{t("Ürün sayfalarında üstte normal perakende ürün fiyatı, altta ise size özel iskontolu fiyat ayrı olarak gösterilir.", "Product pages display both the retail price and your special dealer price separately.", "تعرض صفحات المنتجات سعر التجزئة وسعرك الخاص بشكل منفصل.")}</li>
                    <li>{t(`Sepetinizde toplam ${(dealerTerms?.freeShippingMinQty ?? 10)} adet ve üzeri ürün bulunduğunda VEYA sepet tutarı ${(dealerTerms?.freeShippingMinAmount ?? 4000).toLocaleString('tr-TR')} TL ve üzerine ulaştığında kargo otomatik ücretsiz olur.`, `Shipping is automatically free when your cart reaches ${(dealerTerms?.freeShippingMinQty ?? 10)}+ items OR ${(dealerTerms?.freeShippingMinAmount ?? 4000).toLocaleString('tr-TR')} TL+.`, `يصبح الشحن مجانيًا تلقائيًا عند بلوغ ${(dealerTerms?.freeShippingMinQty ?? 10)} قطع أو أكثر أو ${(dealerTerms?.freeShippingMinAmount ?? 4000).toLocaleString('tr-TR')} ليرة فأكثر.`)}</li>
                    <li>{t("Perakende kampanyaları (2. ürün %50 indirimi vb.) bayi fiyatlarıyla birleştirilmez.", "Retail promos (e.g. 2nd item 50% off) do not stack with dealer pricing.", "لا تتراكم عروض التجزئة مع أسعار الوكلاء.")}</li>
                  </ul>
                </div>

                {dealerTerms?.campaigns && dealerTerms.campaigns.length > 0 && (
                  <div className="bg-background border border-accent-gold/30 rounded-3xl p-6 space-y-3">
                    <div className="font-medium text-foreground flex items-center gap-2">
                      <Sparkles size={16} className="text-accent-gold" /> {t("Size Özel Aktif Bayi Kampanyaları", "Active Dealer Campaigns", "عروض الوكلاء النشطة")}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {dealerTerms.campaigns.map(cp => (
                        <div key={cp.id} className="p-4 rounded-2xl bg-accent-gold/5 border border-accent-gold/20 space-y-1">
                          <div className="font-medium text-sm text-foreground">{cp.title}</div>
                          {cp.description && <p className="text-xs text-foreground/70">{cp.description}</p>}
                          <div className="flex flex-wrap gap-2 pt-1 text-[11px] text-accent-gold font-medium">
                            {cp.extraDiscountPct ? <span>+{cp.extraDiscountPct}% {t("Ek İskonto", "Extra Off", "خصم إضافي")}</span> : null}
                            {cp.minQty ? <span>{t("Min.", "Min", "الحد الأدنى")} {cp.minQty} {t("adet", "pcs", "قطعة")}</span> : null}
                            {cp.minAmountTL ? <span>{t("Min.", "Min", "الحد الأدنى")} {cp.minAmountTL.toLocaleString('tr-TR')} TL</span> : null}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="bg-background border border-accent-gold/30 rounded-3xl p-6 space-y-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-medium text-foreground">{t("XML / API Entegrasyon Talebi", "XML / API Integration Request", "طلب تكامل XML / API")}</h3>
                      <p className="text-xs text-foreground/60 mt-1">
                        {t("Ürün ve stok verilerini kendi sisteminize veya pazaryeri mağazanıza aktarmak için API erişimi talep edebilirsiniz.", "Request API access to sync products and stock with your store or system.", "يمكنك طلب الوصول إلى واجهة برمجة التطبيقات لمزامنة المنتجات والمخزون مع متجرك.")}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <input
                      type="text"
                      value={apiRequestNote}
                      onChange={e => setApiRequestNote(e.target.value)}
                      placeholder={t("Web siteniz veya entegrasyon notunuz (opsiyonel)...", "Your website or integration note (optional)...", "موقعك الإلكتروني أو ملاحظة التكامل (اختياري)...")}
                      className="flex-1 bg-foreground/5 border border-foreground/10 rounded-xl px-4 py-2.5 text-sm text-foreground focus:outline-none focus:border-accent-gold"
                    />
                    <button
                      type="button"
                      disabled={apiRequestLoading}
                      onClick={async () => {
                        setApiRequestMsg(null)
                        setApiRequestLoading(true)
                        try {
                          const token = localStorage.getItem('pn_session')
                          const res = await fetch('/api/dealer/api-request', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                            body: JSON.stringify({ note: apiRequestNote })
                          })
                          if (!res.ok) throw new Error()
                          setApiRequestNote('')
                          setApiRequestMsg({ type: 'success', text: t('API talebiniz ekibimize iletildi, en kısa sürede dönüş yapılacaktır.', 'Your API request has been sent to our team.', 'تم إرسال طلب API الخاص بك إلى فريقنا.') })
                        } catch {
                          setApiRequestMsg({ type: 'error', text: t('Talep gönderilemedi, lütfen tekrar deneyin.', 'Could not send request, please try again.', 'تعذر إرسال الطلب، يرجى المحاولة مرة أخرى.') })
                        } finally {
                          setApiRequestLoading(false)
                        }
                      }}
                      className="px-6 py-2.5 rounded-xl bg-accent-gold text-background font-semibold text-sm hover:opacity-90 transition-opacity disabled:opacity-50 inline-flex items-center justify-center gap-2 shrink-0"
                    >
                      <Send size={15} /> {apiRequestLoading ? t('Gönderiliyor...', 'Sending...', 'جارٍ الإرسال...') : t('API Talebinde Bulun', 'Request API Access', 'طلب الوصول إلى API')}
                    </button>
                  </div>
                  {apiRequestMsg && (
                    <div className={`text-xs px-4 py-2.5 rounded-xl border ${apiRequestMsg.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-rose-500/10 border-rose-500/30 text-rose-400'}`}>
                      {apiRequestMsg.text}
                    </div>
                  )}
                </div>

                {/* Bayi Sipariş Hareketlerim */}
                <div className="bg-background border border-foreground/10 rounded-3xl p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Package size={18} className="text-accent-gold" />
                      <h3 className="text-lg font-medium text-foreground">{t("Bayi Sipariş Hareketlerim", "My Dealer Order History", "سجل طلبات الوكيل")}</h3>
                    </div>
                    <div className="text-xs text-foreground/60">
                      {t("Toplam", "Total", "الإجمالي")}: <strong className="text-foreground">{orders.length}</strong> {t("sipariş", "orders", "طلبات")} ·{' '}
                      <strong className="text-accent-gold">
                        {orders.filter((o: any) => o.status !== 'cancelled').reduce((s: number, o: any) => s + Number(o.totalAmount || 0), 0).toLocaleString('tr-TR')} TL
                      </strong>
                    </div>
                  </div>

                  {orders.length === 0 ? (
                    <div className="text-center py-8 text-foreground/40 text-sm font-light bg-foreground/5 rounded-2xl">
                      {t("Henüz bayi siparişiniz bulunmuyor.", "You have no dealer orders yet.", "لا توجد طلبات وكيل بعد.")}
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="border-b border-foreground/10 text-left text-[11px] text-foreground/50 uppercase">
                            <th className="py-2 pr-3">{t("Sipariş No", "Order No", "رقم الطلب")}</th>
                            <th className="py-2 px-3">{t("Tarih", "Date", "التاريخ")}</th>
                            <th className="py-2 px-3">{t("Ürün / Adet", "Items / Qty", "المنتجات")}</th>
                            <th className="py-2 px-3 text-right">{t("Tutar", "Amount", "المبلغ")}</th>
                            <th className="py-2 pl-3 text-right">{t("Durum", "Status", "الحالة")}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {orders.map((o: any) => {
                            const itemsArr = Array.isArray(o.items) ? o.items : []
                            const qty = itemsArr.reduce((s: number, it: any) => s + (Number(it?.quantity) || 1), 0)
                            const stText =
                              o.status === 'delivered' ? t('Teslim Edildi', 'Delivered', 'تم التسليم')
                              : o.status === 'shipped' ? t('Kargoda', 'Shipped', 'تم الشحن')
                              : o.status === 'paid' ? t('Hazırlanıyor', 'Preparing', 'قيد التجهيز')
                              : o.status === 'cancelled' ? t('İptal', 'Cancelled', 'ملغى')
                              : t('Beklemede', 'Pending', 'قيد الانتظار')
                            return (
                              <tr key={o.id} className="border-b border-foreground/5 last:border-0">
                                <td className="py-2.5 pr-3 font-mono font-medium text-foreground">{o.orderNumber}</td>
                                <td className="py-2.5 px-3 text-foreground/60">
                                  {new Date(o.createdAt).toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                                </td>
                                <td className="py-2.5 px-3 text-foreground/70">{qty} {t("adet", "pcs", "قطعة")}</td>
                                <td className="py-2.5 px-3 text-right font-medium text-foreground">
                                  {Number(o.totalAmount || 0).toLocaleString('tr-TR')} TL
                                  <span className="block text-[10px] text-foreground/40">
                                    {Number(o.shippingFee || 0) === 0 ? t('Ücretsiz Kargo', 'Free Shipping', 'شحن مجاني') : `${o.shippingFee} TL`}
                                  </span>
                                </td>
                                <td className="py-2.5 pl-3 text-right">
                                  <span className="px-2 py-0.5 rounded-full text-[10px] bg-foreground/5 text-foreground/80 border border-foreground/10">
                                    {stText}
                                  </span>
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ==================== BULTEN, KAMPANYA & REKLAM ARACLARI ==================== */}
            {activeTab === 'bayi-medya' && (isDealer || displayUser?.is_dealer) && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div>
                  <h2 className="text-2xl font-light mb-2 text-foreground">{t("Bültenler, Kampanyalar & Reklam Araçları", "Bulletins, Campaigns & Ad Tools", "النشرات والعروض وأدوات الإعلان")}</h2>
                  <p className="text-foreground/60 text-sm font-light">
                    {t("Merkez tarafından yayınlanan güncel kampanya duyuruları, ürün tanıtımları ve indirilebilir reklam materyalleri.", "Official announcements, product intros, and downloadable ad creatives from HQ.", "إعلانات الحملات الرسمية والمواد الإعلانية القابلة للتنزيل.")}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {[
                    { k: 'all' as const, l: t('Tümü', 'All', 'الكل') },
                    { k: 'bulletin' as const, l: t('Bültenler', 'Bulletins', 'النشرات') },
                    { k: 'campaign' as const, l: t('Kampanyalar', 'Campaigns', 'العروض') },
                    { k: 'ad_tool' as const, l: t('Reklam Araçları', 'Ad Tools', 'أدوات الإعلان') },
                  ].map(tab => (
                    <button
                      key={tab.k}
                      onClick={() => setMediaFilter(tab.k)}
                      className={`px-4 py-2 rounded-xl text-xs font-medium border transition-colors ${mediaFilter === tab.k ? 'bg-accent-gold text-background border-accent-gold' : 'bg-foreground/5 text-foreground/70 border-foreground/10 hover:text-foreground'}`}
                    >
                      {tab.l}
                    </button>
                  ))}
                </div>

                {(() => {
                  const list = (dealerTerms?.mediaItems || []).filter(m => mediaFilter === 'all' || m.category === mediaFilter)
                  if (list.length === 0) {
                    return (
                      <div className="text-center py-12 text-foreground/40 text-sm font-light bg-foreground/5 rounded-3xl border border-foreground/10">
                        {t("Bu kategoride henüz yayınlanmış içerik bulunmuyor.", "No materials published in this category yet.", "لا توجد مواد منشورة في هذه الفئة بعد.")}
                      </div>
                    )
                  }
                  return (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {list.map(item => {
                        const catLabel = item.category === 'bulletin'
                          ? t('Bülten', 'Bulletin', 'نشرة')
                          : item.category === 'campaign'
                            ? t('Kampanya', 'Campaign', 'عرض')
                            : t('Reklam Aracı', 'Ad Tool', 'أداة إعلان')
                        return (
                          <div key={item.id} className="bg-background border border-foreground/10 rounded-3xl p-6 flex flex-col justify-between gap-4 hover:border-accent-gold/40 transition-colors">
                            <div className="space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-accent-gold/15 text-accent-gold border border-accent-gold/30">
                                  {catLabel}
                                </span>
                                {item.fileType && (
                                  <span className="text-[11px] text-foreground/50">{item.fileType}</span>
                                )}
                              </div>
                              <h3 className="text-lg font-medium text-foreground">{item.title}</h3>
                              {item.description && (
                                <p className="text-xs text-foreground/70 leading-relaxed">{item.description}</p>
                              )}
                            </div>
                            <div className="flex items-center justify-between pt-3 border-t border-foreground/10">
                              <span className="text-[11px] text-foreground/40">
                                {new Date(item.createdAt).toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                              </span>
                              <a
                                href={item.fileUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                download
                                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-accent-gold text-background text-xs font-semibold hover:opacity-90 transition-opacity"
                              >
                                <Download size={14} /> {t("İndir / Aç", "Download / Open", "تنزيل / فتح")}
                              </a>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )
                })()}
              </div>
            )}

            {/* ==================== BAYI TEMINAT & IADE YONETIMI ==================== */}
            {activeTab === 'bayi-teminat' && (isDealer || displayUser?.is_dealer) && (() => {
              const allEntries = [...localDeposits, ...(dealerTerms?.depositEntries || [])]
              const summary = summarizeDealerDeposits(allEntries)
              return (
                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                  <div>
                    <h2 className="text-2xl font-light mb-2 text-foreground">{t("Teminat & İade Yönetimi", "Dealer Deposits & Refund Requests", "إدارة الضمانات والمرتجعات")}</h2>
                    <p className="text-foreground/60 text-sm font-light">
                      {t("Ön ödemeleriniz, aktif teminat bakiyeniz ve fazla çekilen kredi kartı iade talepleriniz burada takip edilir.", "Track your advance payments, active deposits, and card overcharge refund requests here.", "تابع مدفوعاتك المسبقة ورصيد الضمان وطلبات استرداد البطاقات هنا.")}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-background border border-emerald-500/30 rounded-3xl p-6">
                      <div className="text-xs font-bold uppercase tracking-widest text-emerald-400 mb-2">{t("Aktif Teminat / Ön Ödeme", "Active Deposit", "الضمان النشط")}</div>
                      <div className="text-3xl font-light text-foreground">{summary.activeDeposit.toLocaleString('tr-TR')} TL</div>
                    </div>
                    <div className="bg-background border border-amber-500/30 rounded-3xl p-6">
                      <div className="text-xs font-bold uppercase tracking-widest text-amber-400 mb-2">{t("İade Bekleyen Tutar", "Pending Refunds", "مبالغ قيد الاسترداد")}</div>
                      <div className="text-3xl font-light text-foreground">{summary.pendingRefund.toLocaleString('tr-TR')} TL</div>
                    </div>
                    <div className="bg-background border border-foreground/10 rounded-3xl p-6">
                      <div className="text-xs font-bold uppercase tracking-widest text-foreground/60 mb-2">{t("Tamamlanan İadeler", "Completed Refunds", "المبالغ المستردة")}</div>
                      <div className="text-3xl font-light text-foreground">{summary.totalRefunded.toLocaleString('tr-TR')} TL</div>
                    </div>
                  </div>

                  <div className="bg-background border border-accent-gold/30 rounded-3xl p-6 space-y-4">
                    <div>
                      <h3 className="text-lg font-medium text-foreground">{t("Fazla Kart Çekimi / İade Talebi Bildir", "Report Overcharge / Refund Request", "الإبلاغ عن خصم زائد / طلب استرداد")}</h3>
                      <p className="text-xs text-foreground/60 mt-1">
                        {t("Fazla çekildiğini düşündüğünüz kredi kartı tutarını sipariş numarası veya açıklamayla iletebilirsiniz.", "Submit any overcharged card amount with your order number or note.", "أرسل أي مبلغ مخصوم بالزيادة مع رقم الطلب أو ملاحظة.")}
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <input
                        type="number"
                        step="any"
                        min={0}
                        value={refundAmount}
                        onChange={e => setRefundAmount(e.target.value)}
                        placeholder={t("Tutar (TL)", "Amount (TL)", "المبلغ (ليرة)")}
                        className="bg-foreground/5 border border-foreground/10 rounded-xl px-4 py-2.5 text-sm text-foreground focus:outline-none focus:border-accent-gold"
                      />
                      <input
                        type="text"
                        value={refundNote}
                        onChange={e => setRefundNote(e.target.value)}
                        placeholder={t("Sipariş no veya açıklama...", "Order no or description...", "رقم الطلب أو الوصف...")}
                        className="sm:col-span-2 bg-foreground/5 border border-foreground/10 rounded-xl px-4 py-2.5 text-sm text-foreground focus:outline-none focus:border-accent-gold"
                      />
                      <button
                        type="button"
                        disabled={refundLoading}
                        onClick={async () => {
                          setRefundMsg(null)
                          const amt = parseFloat(refundAmount)
                          if (!amt || amt <= 0) {
                            setRefundMsg({ type: 'error', text: t('Geçerli bir tutar giriniz.', 'Enter a valid amount.', 'أدخل مبلغًا صالحًا.') })
                            return
                          }
                          setRefundLoading(true)
                          try {
                            const token = localStorage.getItem('pn_session')
                            const res = await fetch('/api/dealer/deposit-request', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                              body: JSON.stringify({ amountTL: amt, description: refundNote }),
                            })
                            const data = await res.json()
                            if (!res.ok) throw new Error(data.error)
                            if (data.entry) setLocalDeposits(prev => [data.entry, ...prev])
                            setRefundAmount('')
                            setRefundNote('')
                            setRefundMsg({ type: 'success', text: t('İade talebiniz kaydedildi ve muhasebe/bayi ekibine iletildi.', 'Refund request submitted.', 'تم إرسال طلب الاسترداد.') })
                          } catch {
                            setRefundMsg({ type: 'error', text: t('Talep gönderilemedi, lütfen tekrar deneyin.', 'Could not submit request.', 'تعذر إرسال الطلب.') })
                          } finally {
                            setRefundLoading(false)
                          }
                        }}
                        className="px-5 py-2.5 rounded-xl bg-accent-gold text-background text-xs font-semibold hover:opacity-90 disabled:opacity-50"
                      >
                        {refundLoading ? t('Gönderiliyor...', 'Sending...', 'جارٍ الإرسال...') : t('İade Talebi Gönder', 'Submit Request', 'إرسال الطلب')}
                      </button>
                    </div>
                    {refundMsg && (
                      <div className={`text-xs px-4 py-2.5 rounded-xl border ${refundMsg.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-rose-500/10 border-rose-500/30 text-rose-400'}`}>
                        {refundMsg.text}
                      </div>
                    )}
                  </div>

                  <div className="bg-background border border-foreground/10 rounded-3xl p-6 space-y-3">
                    <h3 className="text-lg font-medium text-foreground">{t("Teminat & İade Hareketleri", "Deposit & Refund Ledger", "سجل الضمانات والمرتجعات")}</h3>
                    {allEntries.length === 0 ? (
                      <div className="text-center py-8 text-foreground/40 text-sm font-light bg-foreground/5 rounded-2xl">
                        {t("Henüz teminat veya iade hareketiniz bulunmuyor.", "No deposit or refund entries yet.", "لا توجد حركات ضمان أو استرداد بعد.")}
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="border-b border-foreground/10 text-left text-[11px] text-foreground/50 uppercase">
                              <th className="py-2 pr-3">{t("Tarih", "Date", "التاريخ")}</th>
                              <th className="py-2 px-3">{t("İşlem Türü", "Type", "النوع")}</th>
                              <th className="py-2 px-3">{t("Açıklama", "Note", "ملاحظة")}</th>
                              <th className="py-2 px-3 text-right">{t("Tutar", "Amount", "المبلغ")}</th>
                              <th className="py-2 pl-3 text-right">{t("Durum", "Status", "الحالة")}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {allEntries.map((dep: any) => {
                              const typeLabel =
                                dep.type === 'deposit_in' ? t('Ön Ödeme / Teminat', 'Advance / Deposit', 'دفعة مقدمة')
                                : dep.type === 'overcharge_refund' ? t('Fazla Kart Çekimi İadesi', 'Card Overcharge Refund', 'استرداد خصم زائد')
                                : t('Cari Mahsup', 'Settlement', 'تسوية')
                              const stLabel =
                                dep.status === 'active' ? t('Aktif / Cari', 'Active', 'نشط')
                                : dep.status === 'pending_refund' ? t('İade Bekliyor', 'Pending Refund', 'قيد الاسترداد')
                                : dep.status === 'refunded' ? t('İade Edildi', 'Refunded', 'تم الاسترداد')
                                : t('Mahsup Edildi', 'Settled', 'تمت التسوية')
                              return (
                                <tr key={dep.id} className="border-b border-foreground/5 last:border-0">
                                  <td className="py-2.5 pr-3 text-foreground/60">
                                    {new Date(dep.createdAt).toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                                  </td>
                                  <td className="py-2.5 px-3 font-medium text-foreground">{typeLabel}</td>
                                  <td className="py-2.5 px-3 text-foreground/70">{dep.description || '-'}</td>
                                  <td className="py-2.5 px-3 text-right font-semibold text-foreground">
                                    {dep.type === 'deposit_deduct' ? '-' : '+'}{Number(dep.amountTL || 0).toLocaleString('tr-TR')} TL
                                  </td>
                                  <td className="py-2.5 pl-3 text-right">
                                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-foreground/5 text-foreground/80 border border-foreground/10">
                                      {stLabel}
                                    </span>
                                  </td>
                                </tr>
                              )
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )
            })()}

            {/* ==================== URUN LISTELERI (SOZLESME KAPILI) ==================== */}
            {activeTab === 'urun-listeleri' && (isDealer || displayUser?.is_dealer) && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div>
                  <h2 className="text-2xl font-light mb-2 text-foreground">{t("Ürün Listeleri & Koku Profili Rehberi", "Product Lists & Scent Profile Guide", "قوائم المنتجات ودليل الروائح")}</h2>
                  <p className="text-foreground/60 text-sm font-light">
                    {t("Bayilere özel ürün kodları, benzer koku profilleri ve size özel fiyat listesi.", "Dealer-only product codes, scent profiles, and your special price list.", "رموز المنتجات الخاصة بالوكلاء وقائمة الأسعار الخاصة بك.")}
                  </p>
                </div>

                {!productListAccepted ? (
                  <div className="bg-background border border-accent-gold/40 rounded-3xl p-6 md:p-8 space-y-5 shadow-sm">
                    <div className="flex items-center gap-3 text-accent-gold">
                      <ShieldCheck size={22} />
                      <h3 className="text-lg font-medium text-foreground">
                        {t("Bilgilendirme, Marka Hakları ve Gizlilik Sözleşmesi", "Information, Trademark & Confidentiality Agreement", "اتفاقية المعلومات وحقوق العلامات التجارية والسرية")}
                      </h3>
                    </div>

                    <div className="bg-foreground/[0.03] border border-foreground/10 rounded-2xl p-5 space-y-3 text-xs md:text-sm text-foreground/80 leading-relaxed max-h-[340px] overflow-y-auto">
                      <p>
                        <strong>1. Ticari Bağımsızlık ve Bağlayıcılık Yokluğu:</strong> Bu listede yer alan orijinal marka, ürün ve model adlarının <strong>Pien Parfüm Kozmetik Ltd. Şti.</strong> ile herhangi bir ticari ortaklığı, distribütörlüğü, lisans ilişkisi veya hukuki bağlayıcılığı bulunmamaktadır.
                      </p>
                      <p>
                        <strong>2. Marka Hakları ve Bilgilendirme Amacı:</strong> Listede yer alan tüm marka, model ve parfüm adları ilgili tescilli marka sahiplerine aittir. Bu bilgiler, ürünlerimizin koku karakterini tarif etmek amacıyla yalnızca <strong>bilgilendirme amaçlı benzer koku profili</strong> olarak listelenmiştir; ürünlerimizin orijinal marka ürünü olduğu anlamına gelmez.
                      </p>
                      <p>
                        <strong>3. Gizlilik ve Paylaşım Yasağı:</strong> Bu listede sunulan bilgiler <strong>kamuya açık bilgiler ve paylaşılan bilgiler değildir</strong>; yalnızca yetkili bayilerimizin iç bilgilendirmesi ve doğru ürün yönlendirmesi yapabilmesi için erişime açılmıştır.
                      </p>
                      <p>
                        <strong>4. Son Kullanıcıya Gösterim Yasağı:</strong> Listede yer alan orijinal marka ve model isimleri hiçbir koşulda <strong>son kullanıcıya gösterilemez</strong>; mağaza vitrinlerinde, web sitelerinde, pazaryeri ilanlarında, sosyal medya paylaşımlarında, etiketlerde, faturalarda veya reklam materyallerinde kullanılamaz. Aykırı kullanımdan doğabilecek her türlü hukuki sorumluluk paylaşımı yapan bayiye aittir.
                      </p>
                      <p>
                        <strong>5. Güncelleme Hakkı:</strong> Pien Parfüm Kozmetik Ltd. Şti., ürün listelerini, stok durumlarını ve bayi fiyatlarını önceden bildirmeksizin güncelleme veya erişimi kısıtlama hakkını saklı tutar.
                      </p>
                    </div>

                    <label className="flex items-start gap-3 cursor-pointer select-none p-3 rounded-xl border border-foreground/10 hover:border-accent-gold/40 transition-colors">
                      <input
                        type="checkbox"
                        checked={productListAgreed}
                        onChange={e => setProductListAgreed(e.target.checked)}
                        className="mt-0.5 w-4 h-4 accent-amber-600 cursor-pointer shrink-0"
                      />
                      <span className="text-xs md:text-sm text-foreground/90 font-medium">
                        {t(
                          "Yukarıdaki Bilgilendirme, Marka Hakları ve Gizlilik Sözleşmesi'ni okudum, anladım ve kabul ediyorum.",
                          "I have read, understood, and agree to the Information, Trademark & Confidentiality Agreement above.",
                          "لقد قرأت وفهمت وأوافق على اتفاقية المعلومات والسرية المذكورة أعلاه."
                        )}
                      </span>
                    </label>

                    <button
                      type="button"
                      disabled={!productListAgreed || productListLoading}
                      onClick={async () => {
                        if (!productListAgreed) return
                        setProductListLoading(true)
                        try {
                          const token = localStorage.getItem('pn_session')
                          const res = await fetch('/api/dealer/product-list', {
                            headers: { Authorization: `Bearer ${token}` },
                          })
                          const data = await res.json()
                          if (!res.ok) throw new Error(data?.error)
                          setDealerProductList(Array.isArray(data.products) ? data.products : [])
                          setProductListAccepted(true)
                        } catch {
                          alert(t('Ürün listesi yüklenemedi, lütfen tekrar deneyin.', 'Could not load product list.', 'تعذر تحميل قائمة المنتجات.'))
                        } finally {
                          setProductListLoading(false)
                        }
                      }}
                      className="px-6 py-3 rounded-full bg-accent-gold text-background text-xs font-semibold uppercase tracking-wider hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {productListLoading
                        ? t('Liste Hazırlanıyor...', 'Loading List...', 'جارٍ التحميل...')
                        : t('Onayla ve Ürün Listesini Görüntüle', 'Confirm & View Product List', 'تأكيد وعرض قائمة المنتجات')}
                    </button>
                  </div>
                ) : (
                  <div className="bg-background border border-foreground/10 rounded-3xl p-6 space-y-5">
                    {(() => {
                      const moods = Array.from(new Set(dealerProductList.map((p: any) => p.moodTag).filter(Boolean))).sort()
                      const occasions = Array.from(new Set(dealerProductList.map((p: any) => p.occasionTag).filter(Boolean))).sort()
                      const families = Array.from(new Set(dealerProductList.flatMap((p: any) => p.families || []).filter(Boolean))).sort()
                      const genders = Array.from(new Set(dealerProductList.map((p: any) => p.gender).filter((g: string) => g && g !== '-'))).sort()

                      const q = productListSearch.trim().toLowerCase()
                      const filtered = dealerProductList.filter((p: any) => {
                        if (productListSeries === 'pn' && !/^[MW][ 0-9]/i.test(p.sku)) return false
                        if (productListSeries === 'pien' && (!/^Pien /i.test(p.sku) || /^Pien (Intense|LUX)/i.test(p.sku))) return false
                        if (productListSeries === 'intense' && !/^Pien Intense/i.test(p.sku)) return false
                        if (productListSeries === 'creative' && !/^CS-/i.test(p.sku)) return false
                        if (productListSeries === 'luxury' && !/^Pien LUX/i.test(p.sku)) return false
                        if (productListGender !== 'all' && p.gender !== productListGender) return false
                        if (productListMood !== 'all' && p.moodTag !== productListMood) return false
                        if (productListOccasion !== 'all' && p.occasionTag !== productListOccasion) return false
                        if (productListFamily !== 'all' && !(p.families || []).includes(productListFamily)) return false
                        if (!q) return true
                        return (
                          p.sku.toLowerCase().includes(q) ||
                          (p.originalName || '').toLowerCase().includes(q) ||
                          (p.seoName || '').toLowerCase().includes(q) ||
                          (p.topNotes || '').toLowerCase().includes(q) ||
                          (p.heartNotes || '').toLowerCase().includes(q) ||
                          (p.baseNotes || '').toLowerCase().includes(q) ||
                          (p.moodTag || '').toLowerCase().includes(q) ||
                          (p.occasionTag || '').toLowerCase().includes(q) ||
                          (p.families || []).some((f: string) => f.toLowerCase().includes(q))
                        )
                      })

                      return (
                        <>
                          {/* Koku Arama Motoru & Filtreler */}
                          <div className="space-y-3">
                            <div className="relative">
                              <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-accent-gold" />
                              <input
                                type="text"
                                value={productListSearch}
                                onChange={e => setProductListSearch(e.target.value)}
                                placeholder={t(
                                  "Marka, model, SKU, nota (ör. bergamot, oud, vanilya), duygu veya mekan ara...",
                                  "Search brand, model, SKU, notes, mood or occasion...",
                                  "ابحث بالعلامة التجارية أو الموديل أو النوتة..."
                                )}
                                className="w-full bg-foreground/5 border border-foreground/15 rounded-2xl pl-11 pr-4 py-3 text-sm text-foreground focus:outline-none focus:border-accent-gold"
                              />
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                              <select
                                value={productListSeries}
                                onChange={e => setProductListSeries(e.target.value as any)}
                                className="bg-foreground/5 border border-foreground/10 rounded-xl px-3 py-2 text-xs font-medium text-foreground"
                              >
                                <option value="all">{t("Tüm Seriler", "All Series", "جميع الفئات")}</option>
                                <option value="pn">PN Serisi</option>
                                <option value="pien">Pien Serisi</option>
                                <option value="intense">Pien Intense</option>
                                <option value="creative">Creative (CS-*)</option>
                                <option value="luxury">Luxury (Pien LUX)</option>
                              </select>

                              <select
                                value={productListGender}
                                onChange={e => setProductListGender(e.target.value)}
                                className="bg-foreground/5 border border-foreground/10 rounded-xl px-3 py-2 text-xs font-medium text-foreground"
                              >
                                <option value="all">{t("Cinsiyet: Tümü", "Gender: All", "الجنس: الكل")}</option>
                                {genders.map(g => <option key={g} value={g}>{g}</option>)}
                              </select>

                              <select
                                value={productListFamily}
                                onChange={e => setProductListFamily(e.target.value)}
                                className="bg-foreground/5 border border-foreground/10 rounded-xl px-3 py-2 text-xs font-medium text-foreground"
                              >
                                <option value="all">{t("Koku Ailesi: Tümü", "Family: All", "العائلة: الكل")}</option>
                                {families.map(f => <option key={f} value={f}>{f}</option>)}
                              </select>

                              <select
                                value={productListOccasion}
                                onChange={e => setProductListOccasion(e.target.value)}
                                className="bg-foreground/5 border border-foreground/10 rounded-xl px-3 py-2 text-xs font-medium text-foreground"
                              >
                                <option value="all">{t("Kullanım Mekanı: Tümü", "Occasion: All", "المناسبة: الكل")}</option>
                                {occasions.map(o => <option key={o} value={o}>{o}</option>)}
                              </select>

                              <select
                                value={productListMood}
                                onChange={e => setProductListMood(e.target.value)}
                                className="bg-foreground/5 border border-foreground/10 rounded-xl px-3 py-2 text-xs font-medium text-foreground"
                              >
                                <option value="all">{t("Duygu: Tümü", "Mood: All", "المزاج: الكل")}</option>
                                {moods.map(m => <option key={m} value={m}>{m}</option>)}
                              </select>
                            </div>

                            <div className="flex items-center justify-between text-xs text-foreground/50">
                              <span>
                                <strong className="text-foreground">{filtered.length}</strong> {t("ürün eşleşti", "products matched", "منتج مطابق")}
                              </span>
                              {(productListSearch || productListSeries !== 'all' || productListGender !== 'all' || productListMood !== 'all' || productListOccasion !== 'all' || productListFamily !== 'all') && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setProductListSearch('')
                                    setProductListSeries('all')
                                    setProductListGender('all')
                                    setProductListMood('all')
                                    setProductListOccasion('all')
                                    setProductListFamily('all')
                                  }}
                                  className="text-accent-gold hover:underline font-medium"
                                >
                                  {t("Filtreleri Temizle", "Clear Filters", "مسح الفلاتر")}
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Eşleşen Ürünler Listesi */}
                          {bulkRows.some(r => !!r.sku) && (
                            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-2xl bg-accent-gold/10 border border-accent-gold/30 text-xs">
                              <span className="text-foreground/80">
                                {t("Toplu Sipariş Listesinde", "In Bulk Order List", "في قائمة الطلب بالجملة")}{' '}
                                <strong className="text-accent-gold">{bulkRows.filter(r => !!r.sku).length}</strong>{' '}
                                {t("farklı ürün seçili.", "products selected.", "منتجات محددة.")}
                              </span>
                              <button
                                type="button"
                                onClick={() => setActiveTab('toplu-siparis')}
                                className="px-3.5 py-1.5 rounded-xl bg-accent-gold text-background font-semibold hover:opacity-90 inline-flex items-center gap-1.5"
                              >
                                <ShoppingCart size={13} /> {t("Toplu Sipariş Listesine Git", "Go to Bulk Order", "الذهاب إلى الطلب بالجملة")}
                              </button>
                            </div>
                          )}

                          <div className="space-y-3 max-h-[620px] overflow-y-auto pr-1">
                            {filtered.map((p: any) => {
                              const rowQty = listQtyMap[p.sku] ?? 1
                              const justAdded = addedToListSku === p.sku
                              return (
                                <div
                                  key={p.sku}
                                  className="rounded-2xl border border-foreground/10 bg-foreground/[0.015] hover:border-accent-gold/40 transition-all p-4"
                                >
                                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                                    <Link
                                      href={`/urun/${encodeURIComponent(p.sku)}`}
                                      className="space-y-1.5 min-w-0 flex-1 group block"
                                    >
                                      <div className="flex flex-wrap items-center gap-2">
                                        <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-lg bg-foreground text-background">
                                          {p.sku}
                                        </span>
                                        <span className="text-sm font-medium text-foreground group-hover:text-accent-gold transition-colors">
                                          {p.originalName}
                                        </span>
                                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-foreground/5 text-foreground/70 border border-foreground/10">
                                          {p.gender}
                                        </span>
                                      </div>

                                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                                        {(p.families || []).map((f: string) => (
                                          <span key={f} className="px-2 py-0.5 rounded-full bg-accent-gold/10 text-accent-gold border border-accent-gold/25 font-medium">
                                            {f}
                                          </span>
                                        ))}
                                        {p.occasionTag && (
                                          <span className="px-2 py-0.5 rounded-full bg-foreground/5 text-foreground/75">
                                            {t("Mekan", "Occasion", "المكان")}: {p.occasionTag}
                                          </span>
                                        )}
                                        {p.moodTag && (
                                          <span className="px-2 py-0.5 rounded-full bg-foreground/5 text-foreground/75">
                                            {t("Duygu", "Mood", "الشعور")}: {p.moodTag}
                                          </span>
                                        )}
                                        {p.seasonTag && (
                                          <span className="px-2 py-0.5 rounded-full bg-foreground/5 text-foreground/60">
                                            {p.seasonTag}{p.timeOfDayTag ? ` · ${p.timeOfDayTag}` : ''}
                                          </span>
                                        )}
                                      </div>

                                      {(p.topNotes || p.heartNotes || p.baseNotes) && (
                                        <div className="text-[11px] text-foreground/60 line-clamp-1">
                                          {p.topNotes ? `Üst: ${p.topNotes}` : ''}
                                          {p.heartNotes ? ` · Kalp: ${p.heartNotes}` : ''}
                                          {p.baseNotes ? ` · Dip: ${p.baseNotes}` : ''}
                                        </div>
                                      )}
                                    </Link>

                                    <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-foreground/10">
                                      <div className="text-left lg:text-right mr-1">
                                        {p.retailPrice > 0 && (
                                          <div className="text-[11px] text-foreground/45 line-through">
                                            {p.retailPrice.toLocaleString('tr-TR')} TL
                                          </div>
                                        )}
                                        <div className="text-base font-bold text-accent-gold">
                                          {p.dealerPrice > 0 ? `${p.dealerPrice.toLocaleString('tr-TR')} TL` : '-'}
                                        </div>
                                      </div>

                                      <input
                                        type="number"
                                        min={1}
                                        value={rowQty}
                                        onChange={e => {
                                          const v = Math.max(1, parseInt(e.target.value, 10) || 1)
                                          setListQtyMap(prev => ({ ...prev, [p.sku]: v }))
                                        }}
                                        aria-label={t("Adet", "Qty", "الكمية")}
                                        className="w-16 bg-background border border-foreground/15 rounded-xl px-2 py-2 text-xs font-semibold text-center text-foreground"
                                      />

                                      <button
                                        type="button"
                                        onClick={() => addProductToBulkList(p.sku, rowQty)}
                                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
                                          justAdded
                                            ? 'bg-emerald-600 text-white'
                                            : 'bg-accent-gold text-background hover:opacity-90'
                                        }`}
                                      >
                                        {justAdded ? (
                                          <><Check size={13} /> {t("Eklendi", "Added", "تمت الإضافة")}</>
                                        ) : (
                                          <><Plus size={13} /> {t("Sipariş Listesine Ekle", "Add to Order List", "أضف لقائمة الطلب")}</>
                                        )}
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              )
                            })}

                            {filtered.length === 0 && (
                              <div className="py-10 text-center text-foreground/40 text-sm">
                                {t("Aramanızla eşleşen ürün bulunamadı.", "No matching products found.", "لم يتم العثور على منتجات مطابقة.")}
                              </div>
                            )}
                          </div>
                        </>
                      )
                    })()}
                  </div>
                )}
              </div>
            )}

            {/* ==================== TOPLU SIPARIS ==================== */}
            {activeTab === 'toplu-siparis' && (isDealer || displayUser?.is_dealer) && (() => {
              const compareSku = (a: any, b: any) =>
                String(a?.sku || '').replace(/\s+/g, '').localeCompare(String(b?.sku || '').replace(/\s+/g, ''), 'tr', { numeric: true, sensitivity: 'base' })

              const filterByCol = (col: 'pn' | 'pien' | 'intense' | 'creative' | 'luxury') =>
                dealerProductList.filter((p: any) => {
                  if (col === 'pn') return /^[MW][ 0-9]/i.test(p.sku)
                  if (col === 'pien') return /^Pien /i.test(p.sku) && !/^Pien (Intense|LUX)/i.test(p.sku)
                  if (col === 'intense') return /^Pien Intense/i.test(p.sku)
                  if (col === 'creative') return /^CS-/i.test(p.sku)
                  if (col === 'luxury') return /^Pien LUX/i.test(p.sku)
                  return true
                }).sort(compareSku)

              const addRowBelow = (inheritCol?: 'pn' | 'pien' | 'intense' | 'creative' | 'luxury') => {
                const lastCol = inheritCol || bulkRows[bulkRows.length - 1]?.collection || 'pn'
                setBulkRows(prev => [...prev, { id: 'br_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6), collection: lastCol, sku: '', qty: 1 }])
              }

              const bySku = new Map(dealerProductList.map((p: any) => [p.sku.toLowerCase(), p]))
              const resolvedRows = bulkRows.map(r => {
                const prod = r.sku.trim() ? bySku.get(r.sku.trim().toLowerCase()) : null
                const unitPrice = prod ? Number(prod.dealerPrice || prod.retailPrice || 0) : 0
                const qty = Math.max(1, Math.floor(Number(r.qty) || 1))
                return { ...r, prod, unitPrice, qty, lineTotal: unitPrice * qty }
              })
              const validRows = resolvedRows.filter(r => !!r.prod && r.unitPrice > 0)
              const totalQty = validRows.reduce((s, r) => s + r.qty, 0)
              const grandTotal = validRows.reduce((s, r) => s + r.lineTotal, 0)
              const minQty = dealerTerms?.freeShippingMinQty ?? 10
              const minAmt = dealerTerms?.freeShippingMinAmount ?? 4000
              const freeShip = totalQty >= minQty || grandTotal >= minAmt

              const sheetFilterByCol = (col: 'pn_men' | 'pn_women' | 'pien' | 'intense' | 'creative' | 'luxury') =>
                dealerProductList.filter((p: any) => {
                  if (col === 'pn_men') return /^M[ 0-9]/i.test(p.sku)
                  if (col === 'pn_women') return /^W[ 0-9]/i.test(p.sku)
                  if (col === 'pien') return /^Pien /i.test(p.sku) && !/^Pien (Intense|LUX)/i.test(p.sku)
                  if (col === 'intense') return /^Pien Intense/i.test(p.sku)
                  if (col === 'creative') return /^CS-/i.test(p.sku)
                  if (col === 'luxury') return /^Pien LUX/i.test(p.sku)
                  return true
                }).sort(compareSku)

              const sheetColMeta: { key: 'pn_men' | 'pn_women' | 'pien' | 'intense' | 'creative' | 'luxury'; label: string }[] = [
                { key: 'pn_men', label: 'PN Bay (Erkek)' },
                { key: 'pn_women', label: 'PN Bayan / Unisex' },
                { key: 'pien', label: 'Pien' },
                { key: 'intense', label: 'Pien Intense' },
                { key: 'creative', label: 'Creative' },
                { key: 'luxury', label: 'Luxury' },
              ]

              const activeSheetListAll = sheetFilterByCol(sheetCollection)
              const qSheet = sheetSearch.trim().toLowerCase()
              const activeSheetList = qSheet
                ? activeSheetListAll.filter((p: any) =>
                    p.sku.toLowerCase().includes(qSheet) ||
                    (p.originalName || '').toLowerCase().includes(qSheet) ||
                    (p.seoName || '').toLowerCase().includes(qSheet)
                  )
                : activeSheetListAll

              const halfIdx = Math.ceil(activeSheetList.length / 2)
              const leftSheet = activeSheetList.slice(0, halfIdx)
              const rightSheet = activeSheetList.slice(halfIdx)

              const sheetSelectedItems = dealerProductList
                .filter((p: any) => (sheetQtys[p.sku] || 0) > 0)
                .map((p: any) => {
                  const qty = Math.floor(Number(sheetQtys[p.sku]) || 0)
                  const unitPrice = Number(p.dealerPrice || p.retailPrice || 0)
                  return { prod: p, qty, unitPrice, lineTotal: unitPrice * qty }
                })
                .filter((x: any) => x.qty > 0 && x.unitPrice > 0)

              const sheetTotalQty = sheetSelectedItems.reduce((s: number, x: any) => s + x.qty, 0)
              const sheetGrandTotal = sheetSelectedItems.reduce((s: number, x: any) => s + x.lineTotal, 0)
              const sheetFreeShip = sheetTotalQty >= minQty || sheetGrandTotal >= minAmt

              return (
                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-2xl font-light mb-2 text-foreground">{t("Toplu Sipariş Girişi", "Quick Bulk Order", "إدخال الطلب بالجملة")}</h2>
                      <p className="text-foreground/60 text-sm font-light">
                        {t("Koleksiyon listesi üzerinden doğrudan adet yazarak veya satır bazlı hızlı giriş ile toplu sipariş oluşturun.", "Create bulk orders directly on the collection order sheet or via quick row entry.", "أنشئ طلبات الجملة مباشرة عبر قائمة المجموعة أو بالإدخال السريع.")}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="inline-flex rounded-full bg-foreground/5 border border-foreground/10 p-1">
                        <button
                          type="button"
                          onClick={() => setBulkViewMode('sheet')}
                          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${bulkViewMode === 'sheet' ? 'bg-accent-gold text-background' : 'text-foreground/65 hover:text-foreground'}`}
                        >
                          {t("Liste ile Sipariş Ver", "Order Sheet", "قائمة الطلب")}
                        </button>
                        <button
                          type="button"
                          onClick={() => setBulkViewMode('rows')}
                          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${bulkViewMode === 'rows' ? 'bg-accent-gold text-background' : 'text-foreground/65 hover:text-foreground'}`}
                        >
                          {t("Hızlı Satır Girişi", "Row Entry", "إدخال سطري")}
                        </button>
                      </div>
                      <span className="px-3.5 py-1.5 rounded-full bg-foreground/5 border border-foreground/10 text-xs font-medium text-foreground/70">
                        {new Date().toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                      </span>
                    </div>
                  </div>

                  {bulkViewMode === 'sheet' ? (
                    <div className="bg-background border border-foreground/10 rounded-3xl p-5 md:p-6 space-y-4">
                      {/* Koleksiyon Sekmeleri */}
                      <div className="flex flex-wrap items-center gap-2">
                        {sheetColMeta.map(cm => {
                          const colItems = sheetFilterByCol(cm.key)
                          const colQty = colItems.reduce((s: number, p: any) => s + (sheetQtys[p.sku] || 0), 0)
                          const isAct = sheetCollection === cm.key
                          return (
                            <button
                              key={cm.key}
                              type="button"
                              onClick={() => setSheetCollection(cm.key)}
                              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all inline-flex items-center gap-1.5 ${
                                isAct
                                  ? 'bg-accent-gold text-background border-accent-gold shadow-sm'
                                  : 'bg-foreground/[0.03] text-foreground/75 border-foreground/10 hover:border-accent-gold/40'
                              }`}
                            >
                              <span>{cm.label}</span>
                              <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${isAct ? 'bg-background/20 text-background' : 'bg-foreground/10 text-foreground/60'}`}>
                                {colItems.length}
                              </span>
                              {colQty > 0 && (
                                <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${isAct ? 'bg-background text-accent-gold' : 'bg-emerald-500/20 text-emerald-500'}`}>
                                  {colQty} ad.
                                </span>
                              )}
                            </button>
                          )
                        })}
                      </div>

                      {/* Arama & Bilgi Satırı */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="relative flex-1 max-w-sm">
                          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-foreground/40" />
                          <input
                            type="text"
                            value={sheetSearch}
                            onChange={e => setSheetSearch(e.target.value)}
                            placeholder={t("Kod, model veya koku ara...", "Search code, model or scent...", "ابحث بالكود أو الاسم...")}
                            className="w-full bg-foreground/5 border border-foreground/15 rounded-xl pl-9 pr-3 py-2 text-xs text-foreground focus:outline-none focus:border-accent-gold"
                          />
                        </div>
                        <div className="flex items-center gap-3 text-[11px] text-foreground/55">
                          <span>{t("Bayiye özel sipariş föyüdür; referans isimler son kullanıcıya gösterilmez.", "Dealer-only order sheet; reference names are not for end-consumer display.", "قائمة طلب خاصة بالوكلاء فقط.")}</span>
                          {sheetTotalQty > 0 && (
                            <button
                              type="button"
                              onClick={() => setSheetQtys({})}
                              className="px-2.5 py-1 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10 font-medium shrink-0"
                            >
                              {t("Adetleri Sıfırla", "Clear All", "مسح الكميات")}
                            </button>
                          )}
                        </div>
                      </div>

                      {/* 2 Sütunlu Excel Tarzı Föy Tablosu */}
                      {activeSheetList.length === 0 ? (
                        <div className="py-10 text-center text-sm text-foreground/45 border border-dashed border-foreground/15 rounded-2xl">
                          {dealerProductList.length === 0
                            ? t("Ürün listesi yükleniyor...", "Loading product list...", "جاري تحميل القائمة...")
                            : t("Bu koleksiyonda aramanızla eşleşen ürün bulunamadı.", "No matching products in this collection.", "لا توجد منتجات مطابقة.")}
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 items-start">
                          {[leftSheet, rightSheet].map((halfList, colIdx) => (
                            halfList.length > 0 && (
                              <div key={colIdx} className="overflow-x-auto rounded-2xl border border-foreground/15">
                                <table className="w-full text-left border-collapse text-xs">
                                  <thead>
                                    <tr className="bg-accent-gold/15 border-b border-foreground/15 text-[10px] uppercase tracking-wider text-foreground/80 font-bold">
                                      <th className="py-2.5 px-2.5 whitespace-nowrap">KOD</th>
                                      <th className="py-2.5 px-2.5">MODEL / KOKU</th>
                                      <th className="py-2.5 px-2.5 text-right whitespace-nowrap">FİYAT</th>
                                      <th className="py-2.5 px-2.5 text-center whitespace-nowrap w-24">ADET</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-foreground/10">
                                    {halfList.map((p: any) => {
                                      const qtyVal = sheetQtys[p.sku] || 0
                                      const unitP = Number(p.dealerPrice || p.retailPrice || 0)
                                      return (
                                        <tr
                                          key={p.sku}
                                          className={`transition-colors ${qtyVal > 0 ? 'bg-accent-gold/10' : 'hover:bg-foreground/[0.03]'}`}
                                        >
                                          <td className="py-1.5 px-2.5 font-mono font-semibold text-foreground whitespace-nowrap">
                                            {p.sku}
                                          </td>
                                          <td className="py-1.5 px-2.5 text-foreground/80 max-w-[200px] truncate" title={p.originalName || p.seoName}>
                                            {p.originalName || p.seoName}
                                          </td>
                                          <td className="py-1.5 px-2.5 text-right text-foreground/75 whitespace-nowrap font-medium">
                                            {unitP.toLocaleString('tr-TR')} TL
                                          </td>
                                          <td className="py-1 px-2 text-center">
                                            <input
                                              type="number"
                                              min={0}
                                              value={qtyVal > 0 ? qtyVal : ''}
                                              placeholder="0"
                                              onChange={e => {
                                                const v = Math.max(0, Math.floor(Number(e.target.value) || 0))
                                                setSheetQtys(prev => {
                                                  const next = { ...prev }
                                                  if (v <= 0) delete next[p.sku]
                                                  else next[p.sku] = v
                                                  return next
                                                })
                                              }}
                                              className={`w-20 text-center rounded-lg px-2 py-1 text-xs font-semibold border focus:outline-none focus:border-accent-gold ${
                                                qtyVal > 0
                                                  ? 'bg-background border-accent-gold text-accent-gold'
                                                  : 'bg-foreground/5 border-foreground/15 text-foreground'
                                              }`}
                                            />
                                          </td>
                                        </tr>
                                      )
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            )
                          ))}
                        </div>
                      )}

                      {/* Liste Alt Özet & Aksiyon Çubuğu */}
                      <div className="border-t border-foreground/10 pt-5 mt-2 flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="space-y-1">
                          <div className="text-xs text-foreground/60">
                            {t("Seçili Çeşit", "Selected SKUs", "الأصناف المحددة")}: <strong className="text-foreground">{sheetSelectedItems.length}</strong>
                            <span className="mx-2 text-foreground/30">·</span>
                            {t("Toplam Ürün", "Total Items", "إجمالي القطع")}: <strong className="text-foreground">{sheetTotalQty} {t("adet", "pcs", "قطعة")}</strong>
                            <span className="mx-2 text-foreground/30">·</span>
                            {sheetFreeShip ? (
                              <span className="text-emerald-500 font-semibold">{t("Ücretsiz Kargo Kazandınız", "Free Shipping Unlocked", "شحن مجاني")}</span>
                            ) : (
                              <span className="text-foreground/60">
                                {t(`Ücretsiz kargo için ${minQty}+ adet veya ${minAmt.toLocaleString('tr-TR')} TL+`, `Free shipping at ${minQty}+ pcs or ${minAmt.toLocaleString('tr-TR')} TL+`, `شحن مجاني عند ${minQty}+ قطعة`)}
                              </span>
                            )}
                          </div>
                          <div className="text-2xl font-light text-foreground">
                            {t("Toplam Tutar", "Total Amount", "المبلغ الإجمالي")}:{' '}
                            <strong className="text-accent-gold font-semibold">{sheetGrandTotal.toLocaleString('tr-TR')} TL</strong>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                          <input
                            type="text"
                            value={bulkListName}
                            onChange={e => setBulkListName(e.target.value)}
                            placeholder={t("Liste adı (opsiyonel)...", "List name (optional)...", "اسم القائمة (اختياري)...")}
                            className="bg-foreground/5 border border-foreground/15 rounded-full px-4 py-3 text-xs text-foreground focus:outline-none focus:border-accent-gold"
                          />
                          <button
                            type="button"
                            disabled={sheetSelectedItems.length === 0 || savingBulkList}
                            onClick={async () => {
                              setBulkSaveMsg(null)
                              setSavingBulkList(true)
                              try {
                                const now = new Date()
                                const defaultTitle = `Föy Sipariş Listem (${now.toLocaleDateString('tr-TR')})`
                                const newEntry = {
                                  id: 'sbl_' + Date.now(),
                                  name: bulkListName.trim() || defaultTitle,
                                  savedAt: now.toISOString(),
                                  rows: sheetSelectedItems.map((x: any) => ({
                                    collection: detectCollectionForSku(x.prod.sku),
                                    sku: x.prod.sku,
                                    qty: x.qty,
                                  })),
                                  totalQty: sheetTotalQty,
                                  totalAmount: sheetGrandTotal,
                                }
                                const nextLists = [newEntry, ...savedBulkLists]
                                const token = localStorage.getItem('pn_session')
                                const res = await fetch('/api/dealer/saved-lists', {
                                  method: 'PUT',
                                  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                                  body: JSON.stringify({ lists: nextLists }),
                                })
                                if (!res.ok) throw new Error()
                                setSavedBulkLists(nextLists)
                                setBulkListName('')
                                setBulkSaveMsg(t('Liste kaydedildi.', 'List saved.', 'تم حفظ القائمة.'))
                              } catch {
                                setBulkSaveMsg(t('Liste kaydedilemedi.', 'Could not save list.', 'تعذر حفظ القائمة.'))
                              } finally {
                                setSavingBulkList(false)
                              }
                            }}
                            className="px-5 py-3.5 rounded-full border border-accent-gold/50 text-accent-gold text-xs font-semibold uppercase tracking-wider hover:bg-accent-gold/10 transition-colors disabled:opacity-40"
                          >
                            {savingBulkList ? '...' : t("Listeyi Kaydet", "Save List", "حفظ القائمة")}
                          </button>
                          <button
                            type="button"
                            disabled={sheetSelectedItems.length === 0}
                            onClick={() => {
                              for (const x of sheetSelectedItems) {
                                addToCart({
                                  sku: x.prod.sku,
                                  name: x.prod.seoName || x.prod.sku,
                                  price: x.prod.retailPrice || x.unitPrice,
                                  quantity: x.qty,
                                })
                              }
                              window.location.href = '/sepet'
                            }}
                            className="px-7 py-3.5 rounded-full bg-accent-gold text-background text-xs font-semibold uppercase tracking-wider hover:opacity-90 transition-opacity disabled:opacity-40 inline-flex items-center justify-center gap-2"
                          >
                            <ShoppingCart size={16} /> {t("Sepete Ekle & Ödemeye Geç", "Add All to Cart & Checkout", "أضف للسلة وتابع الدفع")}
                          </button>
                        </div>
                      </div>

                      {bulkSaveMsg && (
                        <div className="text-xs text-emerald-500 font-medium">{bulkSaveMsg}</div>
                      )}
                    </div>
                  ) : (
                    <div className="bg-background border border-foreground/10 rounded-3xl p-6 space-y-4">
                    <div className="hidden md:grid grid-cols-12 gap-3 text-[11px] font-bold uppercase tracking-wider text-foreground/50 px-2">
                      <div className="col-span-3">{t("Koleksiyon", "Collection", "المجموعة")}</div>
                      <div className="col-span-4">{t("Kod (SKU)", "Product Code (SKU)", "الرمز")}</div>
                      <div className="col-span-2">{t("Adet", "Qty", "الكمية")}</div>
                      <div className="col-span-2 text-right">{t("Tutar", "Subtotal", "المجموع")}</div>
                      <div className="col-span-1"></div>
                    </div>

                    <div className="space-y-2.5">
                      {resolvedRows.map((row) => {
                        const colProducts = filterByCol(row.collection)
                        return (
                          <div key={row.id} className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center bg-foreground/[0.02] border border-foreground/10 rounded-2xl p-3">
                            <div className="md:col-span-3">
                              <select
                                value={row.collection}
                                onChange={e => {
                                  const nextCol = e.target.value as any
                                  setBulkRows(prev => prev.map(x => x.id === row.id ? { ...x, collection: nextCol, sku: '' } : x))
                                }}
                                className="w-full bg-background border border-foreground/15 rounded-xl px-3 py-2 text-xs font-medium text-foreground"
                              >
                                <option value="pn">PN Serisi</option>
                                <option value="pien">Pien Serisi</option>
                                <option value="intense">Pien Intense</option>
                                <option value="creative">Creative (CS-*)</option>
                                <option value="luxury">Luxury (Pien LUX)</option>
                              </select>
                            </div>

                            <div className="md:col-span-4">
                              <select
                                value={row.sku}
                                onChange={e => setBulkRows(prev => prev.map(x => x.id === row.id ? { ...x, sku: e.target.value } : x))}
                                className="w-full bg-background border border-foreground/15 rounded-xl px-3 py-2 text-xs font-mono font-medium text-foreground"
                              >
                                <option value="">{productListLoading ? t('Yükleniyor...', 'Loading...', 'جارٍ التحميل...') : t('Ürün kodu seçin...', 'Select SKU...', 'اختر الرمز...')}</option>
                                {colProducts.map((p: any) => (
                                  <option key={p.sku} value={p.sku}>
                                    {p.sku} — {p.dealerPrice > 0 ? `${p.dealerPrice.toLocaleString('tr-TR')} TL` : ''}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div className="md:col-span-2">
                              <input
                                type="number"
                                min={1}
                                value={row.qty}
                                onChange={e => setBulkRows(prev => prev.map(x => x.id === row.id ? { ...x, qty: Math.max(1, parseInt(e.target.value, 10) || 1) } : x))}
                                onKeyDown={e => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault()
                                    addRowBelow(row.collection)
                                  }
                                }}
                                className="w-full bg-background border border-foreground/15 rounded-xl px-3 py-2 text-xs font-semibold text-foreground text-center"
                              />
                            </div>

                            <div className="md:col-span-2 text-right">
                              <div className="text-sm font-semibold text-accent-gold">
                                {row.lineTotal > 0 ? `${row.lineTotal.toLocaleString('tr-TR')} TL` : '-'}
                              </div>
                              {row.unitPrice > 0 && (
                                <div className="text-[10px] text-foreground/45">
                                  {row.unitPrice.toLocaleString('tr-TR')} TL / ad
                                </div>
                              )}
                            </div>

                            <div className="md:col-span-1 flex justify-end">
                              <button
                                type="button"
                                disabled={bulkRows.length === 1 && !row.sku}
                                onClick={() => {
                                  if (bulkRows.length === 1) {
                                    setBulkRows([{ ...row, sku: '', qty: 1 }])
                                  } else {
                                    setBulkRows(prev => prev.filter(x => x.id !== row.id))
                                  }
                                }}
                                className="p-2 rounded-lg text-foreground/40 hover:text-rose-500 disabled:opacity-20"
                                title={t("Satırı Sil / Temizle", "Remove / Clear Row", "حذف / مسح السطر")}
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </div>
                        )
                      })}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => addRowBelow()}
                        className="px-4 py-2 rounded-xl border border-accent-gold/40 bg-accent-gold/10 text-accent-gold text-xs font-semibold hover:bg-accent-gold/20 inline-flex items-center gap-1.5"
                      >
                        <Plus size={14} /> {t("Alt Satıra Geç (+ Satır Ekle)", "Add Row Below", "إضافة سطر")}
                      </button>

                      <span className="text-xs text-foreground/50">
                        {t("İpucu: Adet kutusunda Enter'a basarak aynı koleksiyonla yeni satır açabilirsiniz.", "Tip: Press Enter in Qty to add a row with the same collection.", "نصيحة: اضغط Enter لإضافة سطر جديد بنفس المجموعة.")}
                      </span>
                    </div>

                    <div className="border-t border-foreground/10 pt-5 mt-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="text-xs text-foreground/60">
                          {t("Toplam Ürün", "Total Items", "إجمالي القطع")}: <strong className="text-foreground">{totalQty} {t("adet", "pcs", "قطعة")}</strong>
                          <span className="mx-2 text-foreground/30">·</span>
                          {freeShip ? (
                            <span className="text-emerald-500 font-semibold">{t("Ücretsiz Kargo Kazandınız", "Free Shipping Unlocked", "شحن مجاني")}</span>
                          ) : (
                            <span className="text-foreground/60">
                              {t(`Ücretsiz kargo için ${minQty}+ adet veya ${minAmt.toLocaleString('tr-TR')} TL+`, `Free shipping at ${minQty}+ pcs or ${minAmt.toLocaleString('tr-TR')} TL+`, `شحن مجاني عند ${minQty}+ قطعة`)}
                            </span>
                          )}
                        </div>
                        <div className="text-2xl font-light text-foreground">
                          {t("Toplam Tutar", "Total Amount", "المبلغ الإجمالي")}:{' '}
                          <strong className="text-accent-gold font-semibold">{grandTotal.toLocaleString('tr-TR')} TL</strong>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <input
                          type="text"
                          value={bulkListName}
                          onChange={e => setBulkListName(e.target.value)}
                          placeholder={t("Liste adı (opsiyonel)...", "List name (optional)...", "اسم القائمة (اختياري)...")}
                          className="bg-foreground/5 border border-foreground/15 rounded-full px-4 py-3 text-xs text-foreground focus:outline-none focus:border-accent-gold"
                        />
                        <button
                          type="button"
                          disabled={validRows.length === 0 || savingBulkList}
                          onClick={async () => {
                            setBulkSaveMsg(null)
                            setSavingBulkList(true)
                            try {
                              const now = new Date()
                              const defaultTitle = `Sipariş Listem (${now.toLocaleDateString('tr-TR')})`
                              const newEntry = {
                                id: 'sbl_' + Date.now(),
                                name: bulkListName.trim() || defaultTitle,
                                savedAt: now.toISOString(),
                                rows: validRows.map(r => ({ collection: r.collection, sku: r.sku, qty: r.qty })),
                                totalQty,
                                totalAmount: grandTotal,
                              }
                              const nextLists = [newEntry, ...savedBulkLists]
                              const token = localStorage.getItem('pn_session')
                              const res = await fetch('/api/dealer/saved-lists', {
                                method: 'PUT',
                                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                                body: JSON.stringify({ lists: nextLists }),
                              })
                              if (!res.ok) throw new Error()
                              setSavedBulkLists(nextLists)
                              setBulkListName('')
                              setBulkSaveMsg(t('Liste kaydedildi.', 'List saved.', 'تم حفظ القائمة.'))
                            } catch {
                              setBulkSaveMsg(t('Liste kaydedilemedi.', 'Could not save list.', 'تعذر حفظ القائمة.'))
                            } finally {
                              setSavingBulkList(false)
                            }
                          }}
                          className="px-5 py-3.5 rounded-full border border-accent-gold/50 text-accent-gold text-xs font-semibold uppercase tracking-wider hover:bg-accent-gold/10 transition-colors disabled:opacity-40"
                        >
                          {savingBulkList ? '...' : t("Listeyi Kaydet", "Save List", "حفظ القائمة")}
                        </button>
                        <button
                          type="button"
                          disabled={validRows.length === 0}
                          onClick={() => {
                            for (const r of validRows) {
                              addToCart({
                                sku: r.prod.sku,
                                name: r.prod.seoName || r.prod.sku,
                                price: r.prod.retailPrice || r.unitPrice,
                                quantity: r.qty,
                              })
                            }
                            window.location.href = '/sepet'
                          }}
                          className="px-7 py-3.5 rounded-full bg-accent-gold text-background text-xs font-semibold uppercase tracking-wider hover:opacity-90 transition-opacity disabled:opacity-40 inline-flex items-center justify-center gap-2"
                        >
                          <ShoppingCart size={16} /> {t("Sepete Ekle & Ödemeye Geç", "Add All to Cart & Checkout", "أضف للسلة وتابع الدفع")}
                        </button>
                      </div>
                    </div>

                    {bulkSaveMsg && (
                      <div className="text-xs text-emerald-500 font-medium">{bulkSaveMsg}</div>
                    )}
                  </div>
                  )}

                  {/* Kayıtlı Sipariş Listelerim */}
                  {savedBulkLists.length > 0 && (
                    <div className="bg-background border border-foreground/10 rounded-3xl p-6 space-y-3">
                      <h3 className="text-base font-medium text-foreground">{t("Kayıtlı Sipariş Listelerim", "My Saved Order Lists", "قوائم الطلب المحفوظة")} ({savedBulkLists.length})</h3>
                      <div className="space-y-2.5">
                        {savedBulkLists.map(sl => (
                          <div key={sl.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl border border-foreground/10 bg-foreground/[0.02]">
                            <div className="space-y-1">
                              <div className="font-medium text-sm text-foreground">{sl.name}</div>
                              <div className="text-[11px] text-foreground/55 flex flex-wrap items-center gap-2">
                                <span>
                                  {new Date(sl.savedAt).toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' })}{' '}
                                  {new Date(sl.savedAt).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                                </span>
                                <span>·</span>
                                <span>{sl.rows.length} {t("kalem", "items", "أصناف")} ({sl.totalQty} {t("adet", "pcs", "قطعة")})</span>
                                <span>·</span>
                                <strong className="text-accent-gold">{Number(sl.totalAmount || 0).toLocaleString('tr-TR')} TL</strong>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setBulkRows(
                                    sl.rows.map((r: any, idx: number) => ({
                                      id: 'br_load_' + Date.now() + '_' + idx,
                                      collection: r.collection || 'pn',
                                      sku: r.sku || '',
                                      qty: Number(r.qty) || 1,
                                    }))
                                  )
                                  const nextMap: Record<string, number> = {}
                                  for (const r of sl.rows) {
                                    if (r.sku) nextMap[r.sku] = (nextMap[r.sku] || 0) + (Number(r.qty) || 1)
                                  }
                                  setSheetQtys(nextMap)
                                }}
                                className="px-3.5 py-1.5 rounded-xl bg-accent-gold/15 border border-accent-gold/30 text-accent-gold text-xs font-semibold hover:bg-accent-gold/25"
                              >
                                {t("Listeyi Yükle", "Load List", "تحميل القائمة")}
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  const nextLists = savedBulkLists.filter(x => x.id !== sl.id)
                                  setSavedBulkLists(nextLists)
                                  const token = localStorage.getItem('pn_session')
                                  await fetch('/api/dealer/saved-lists', {
                                    method: 'PUT',
                                    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                                    body: JSON.stringify({ lists: nextLists }),
                                  }).catch(() => {})
                                }}
                                className="p-1.5 rounded-lg text-foreground/40 hover:text-rose-500"
                                title={t("Sil", "Delete", "حذف")}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )
            })()}

            {/* ==================== AYARLAR & GUVENLIK ==================== */}
            {activeTab === 'ayarlar' && (
              <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-xl">
                <div>
                  <h2 className="text-2xl font-light mb-2 text-foreground">{t("Ayarlar ve Güvenlik", "Settings & Security", "الإعدادات والأمان")}</h2>
                  <p className="text-foreground/60 text-sm font-light">{t("İletişim ve teslimat bilgilerinizi buradan yönetebilirsiniz.", "You can manage your contact and delivery details here.", "يمكنك إدارة بيانات الاتصال والتسليم هنا.")}</p>
                </div>

                <div className="bg-background border border-foreground/10 rounded-3xl p-8">
                  <h3 className="text-lg font-medium mb-6 text-foreground">{t("İletişim ve Teslimat Bilgileri", "Contact & Delivery Details", "بيانات الاتصال والتسليم")}</h3>
                  
                  {addressMsg && (
                    <div className={`mb-6 p-4 rounded-xl flex items-center gap-3 text-sm border ${addressMsg.type === 'success' ? 'bg-green-500/10 text-green-700 border-green-500/20' : 'bg-red-500/10 text-red-700 border-red-500/20'}`}>
                      <AlertCircle size={18} /> <span>{addressMsg.text}</span>
                    </div>
                  )}

                  <form onSubmit={handleAddressUpdate} className="space-y-5">
                    <div>
                      <label className="block text-sm font-medium mb-2 text-foreground/80">{t("Telefon Numarası", "Phone Number", "رقم الهاتف")}</label>
                      <input 
                        type="tel"
                        required
                        value={addressData.phone}
                        onChange={e => setAddressData({...addressData, phone: e.target.value})}
                        className="w-full bg-foreground/5 border border-transparent focus:border-accent-gold focus:bg-background rounded-xl px-4 py-3 text-foreground transition-colors outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2 text-foreground/80">{t("Açık Adres (Siparişler için)", "Full Address (for orders)", "العنوان الكامل (للطلبات)")}</label>
                      <textarea 
                        required
                        rows={3}
                        value={addressData.address}
                        onChange={e => setAddressData({...addressData, address: e.target.value})}
                        className="w-full bg-foreground/5 border border-transparent focus:border-accent-gold focus:bg-background rounded-xl px-4 py-3 text-foreground transition-colors outline-none resize-none"
                        placeholder={t("Mahalle, Sokak, No, Daire, İlçe/İl", "Street, Number, Apartment, District/City, Country", "الشارع، الرقم، الشقة، الحي/المدينة، الدولة")}
                      />
                    </div>
                    <div className="pt-2">
                      <button disabled={addressLoading} type="submit" className="w-full bg-foreground text-background py-3 rounded-xl font-medium hover:bg-accent-gold transition-colors disabled:opacity-50">
                        {addressLoading ? t("Güncelleniyor...", "Updating...", "جارٍ التحديث...") : t("Bilgilerimi Kaydet", "Save My Details", "احفظ بياناتي")}
                      </button>
                    </div>
                  </form>
                </div>

                <div className="bg-background border border-foreground/10 rounded-3xl p-8">
                  <h3 className="text-lg font-medium mb-6 text-foreground">{t("Şifre Değiştirme", "Change Password", "تغيير كلمة المرور")}</h3>
                  
                  {pwdMsg && (
                    <div className={`mb-6 p-4 rounded-xl flex items-center gap-3 text-sm border ${pwdMsg.type === 'success' ? 'bg-green-500/10 text-green-700 border-green-500/20' : 'bg-red-500/10 text-red-700 border-red-500/20'}`}>
                      <AlertCircle size={18} /> <span>{pwdMsg.text}</span>
                    </div>
                  )}

                  <form onSubmit={handlePasswordChange} className="space-y-5">
                    <div>
                      <label className="block text-sm font-medium mb-2 text-foreground/80">{t("Mevcut Şifre", "Current Password", "كلمة المرور الحالية")}</label>
                      <input 
                        type={showPwd ? 'text' : 'password'}
                        required
                        value={passwordData.current}
                        onChange={e => setPasswordData({...passwordData, current: e.target.value})}
                        className="w-full bg-foreground/5 border border-transparent focus:border-accent-gold focus:bg-background rounded-xl px-4 py-3 text-foreground transition-colors outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div>
                        <label className="block text-sm font-medium mb-2 text-foreground/80">{t("Yeni Şifre", "New Password", "كلمة المرور الجديدة")}</label>
                        <input 
                          type={showPwd ? 'text' : 'password'}
                          required
                          value={passwordData.new}
                          onChange={e => setPasswordData({...passwordData, new: e.target.value})}
                          className="w-full bg-foreground/5 border border-transparent focus:border-accent-gold focus:bg-background rounded-xl px-4 py-3 text-foreground transition-colors outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-2 text-foreground/80">{t("Yeni Şifre (Tekrar)", "New Password (Repeat)", "كلمة المرور الجديدة (تكرار)")}</label>
                        <input 
                          type={showPwd ? 'text' : 'password'}
                          required
                          value={passwordData.confirm}
                          onChange={e => setPasswordData({...passwordData, confirm: e.target.value})}
                          className="w-full bg-foreground/5 border border-transparent focus:border-accent-gold focus:bg-background rounded-xl px-4 py-3 text-foreground transition-colors outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between mt-6">
                      <button 
                        type="button"
                        onClick={() => setShowPwd(!showPwd)}
                        className="text-sm text-foreground/60 hover:text-foreground flex items-center gap-2 transition-colors"
                      >
                        {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                        {t("Şifreyi Göster", "Show Password", "إظهار كلمة المرور")}
                      </button>

                      <button 
                        type="submit"
                        disabled={pwdLoading}
                        className="bg-foreground text-background px-8 py-3 rounded-xl text-sm font-medium hover:bg-accent-gold transition-colors disabled:opacity-50"
                      >
                        {pwdLoading ? t("Kaydediliyor...", "Saving...", "جارٍ الحفظ...") : t("Şifreyi Güncelle", "Update Password", "تحديث كلمة المرور")}
                      </button>
                    </div>
                  </form>
                </div>
              
                <div className="mt-8 pt-8 border-t border-foreground/10 flex justify-between items-center">
                  <div>
                    <h3 className="text-lg font-medium text-red-600">Oturumu Kapat</h3>
                    <p className="text-sm text-foreground/60 mt-1">{t("Geçerli cihazdan güvenle çıkış yapın.", "Sign out securely from this device.", "سجّل الخروج بأمان من هذا الجهاز.")}</p>
                  </div>
                  <button 
                    onClick={handleLogout}
                    className="bg-red-500/10 text-red-600 px-6 py-3 rounded-xl font-medium hover:bg-red-500 hover:text-white transition-colors"
                  >
                    {t("Çıkış Yap", "Sign Out", "تسجيل الخروج")}
                  </button>
                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  )
}
