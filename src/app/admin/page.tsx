'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { productLabel } from '@/lib/collections'
import ProductExcelPanel from './ProductExcelPanel'
import { 
  Settings, Save, AlertCircle, RefreshCw, Box, Users, TrendingUp, 
  Sparkles, Server, PackagePlus, UploadCloud, Percent, Truck, 
  CheckCircle, Clock, XCircle, ExternalLink, MessageCircle, Eye, 
  EyeOff, Search, Filter, MapPin, User, Phone, Mail, Calendar, ChevronRight, 
  X, Package, Check, Copy, ArrowRight, ShoppingCart, Award, Gift, 
  CreditCard, Tag, Edit3, ShieldCheck, Key, Lock, History, Info, 
  CheckSquare, Square, Bell, Send, MessageSquare, Calculator, Star, Trash2, Menu, Landmark, ShoppingBag,
  Printer, FileText, Download
} from 'lucide-react'
import * as XLSX from 'xlsx'
import DealerPricesTab from './DealerPricesTab'
import BankAccountsTab from './BankAccountsTab'
import ParasutPanel, { ParasutInvoiceControl, ParasutPdfButton, parasutBadge } from './ParasutPanel'
import TrendyolOrdersTab, { printTrendyolLabel, toMarketplaceLabelOrder, type TOrder } from './TrendyolOrdersTab'
import type { LabelOrder } from '@/lib/trendyolLabel'
import ApiKeyPanel from './ApiKeyPanel'
import BrandAdvisorTab from './BrandAdvisorTab'
import CostCalculatorTab from './CostCalculatorTab'
import AdminUsersTab from './AdminUsersTab'
import ProfitSimulatorTab from './ProfitSimulatorTab'
import { AdminConfirmHost, adminConfirm } from './ConfirmDialog'
import CouponsTab from './CouponsTab'
import IntegrationsTab from './IntegrationsTab'
import ApiStoresTab from './ApiStoresTab'
import NotificationsTab from './NotificationsTab'
import CustomersTab from './CustomersTab'
import OrdersTab from './OrdersTab'
import ProductsTab from './ProductsTab'
import ReviewsTab from './ReviewsTab'
import TrendyolOrderModal from './TrendyolOrderModal'
import OrderDetailModal from './OrderDetailModal'
import CustomerDetailModal from './CustomerDetailModal'
import ProductModal from './ProductModal'
import { HepsijetModal, ShippingModal } from './ShippingModals'
import { PasswordModal, CouponModal, VersionModal, LabelPickerModal } from './AdminUtilityModals'

type ScenarioRule = { id: string; rule_key: string; rule_value: number; description: string; is_active: boolean }
type AiConfig = { id: string; system_prompt: string; active_campaign: string | null; can_give_discount: boolean; discount_limit: number }
type Order = { 
  id: string
  orderNumber: string
  totalAmount: number
  discountApplied?: number
  status: string
  items?: any
  customerName?: string | null
  customerEmail?: string | null
  customerPhone?: string | null
  customerAddress?: string | null
  cargoCompany?: string | null
  trackingCode?: string | null
  paymentNote?: string | null
  paymentMethod?: string | null
  customerNote?: string | null
  parasutInvoiceId?: string | null
  parasutStatus?: string | null
  parasutError?: string | null
  parasutInvoiceNo?: string | null
  parasutIssuedAt?: string | null
  combinedWithOrderId?: string | null
  shippingCostDiscount?: number
  ai_assisted?: boolean
  createdAt: string
  customer?: { id?: string; name?: string | null; email?: string; phone?: string | null } | null
  coupon?: { code?: string; value?: number; discount_type?: string } | null
}
type Customer = { 
  id: string
  name: string | null
  email: string
  phone?: string | null
  address?: string | null
  birth_year?: number | null
  birth_date?: string | null
  profession?: string | null
  budget_segment?: string | null
  dominant_mood?: string | null
  whatsapp_opt_in?: boolean
  email_opt_in?: boolean
  sms_opt_in?: boolean
  referral_code?: string | null
  referredByCode?: string | null
  partner_type: string
  is_dealer?: boolean
  dealer_tier?: string | null
  wallet_balance: number
  earned_samples: number
  lastLogin?: string | null
  cart?: any
  createdAt: string
  updatedAt?: string
  orders?: any[]
  coupons?: any[]
}
type ReportData = { totalRevenue: number; totalOrders: number; totalCustomers: number; aiAssistedPercentage: number }
type MarketplaceStore = { id: string; name: string; platform: string; sellerId: string; isActive: boolean; createdAt: string }
type MarketplaceOrder = { id: string; trendyolOrderId: string; status: string; totalPrice: number; store: { name: string; platform: string }; createdAt: string }

const CARGO_COMPANIES = [
  'Yurtiçi Kargo',
  'Aras Kargo',
  'MNG Kargo',
  'Sürat Kargo',
  'PTT Kargo',
  'HepsiJet',
  'Trendyol Express',
  'Kolay Gelsin',
  'Özel Kurye / Diğer'
]

// Sistem Versiyon ve Değişiklik Günlüğü (Changelog)
const SYSTEM_VERSION = 'v2.9.0'
const SYSTEM_BUILD_DATE = '2026.08.20'
const CHANGELOG = [
  {
    version: 'v2.9.0',
    code: 'EXPANSION-20260820-A',
    date: '20.08.2026',
    type: 'Yeni Özellik & Büyüme (Major)',
    badgeColor: 'bg-amber-50 text-amber-700 border-amber-200',
    title: "5'li Discovery Set (Keşif Kutusu) & Fotoğraflı UGC Yorum Motoru",
    changes: [
      "5'li Discovery Set (Keşif Kutusu) Stüdyosu: Müşterinin 338 parfüm arasından 5 adet 10ml seçip avantajlı tek paket olarak alabileceği interaktif kutu seçici (/mix/discovery-set) yayına alındı.",
      "Hızlı Hazır Paketler: En Çok Satan 5 İmza, Karizmatik & Ofis, Gece Cazibesi ve Çiçeksi Zarafet paketleri tek tıkla sepete eklenebilir.",
      "%100 Cashback Garantisi: Keşif kutusu alan müşteriye tam boy parfümde geçerli kutu bedeli kadar VIP hediye çeki tanımlanır.",
      "UGC & Fotoğraflı Müşteri Yorumları: Ürün detay sayfalarında 1-5 yıldız puanlama, doğrulanmış alıcı yorumları ve deneyim paylaşım modülü.",
      "Admin Yorum Moderasyon Merkezi: Admin panelinde gelen yorumları tek tıkla onaylama, yayından kaldırma ve silme ekranı eklendi."
    ]
  },
  {
    version: 'v2.8.0',
    code: 'CRITICAL-AUDIT-20260820-A',
    date: '20.08.2026',
    type: 'Güvenlik & Bütünlük (Major)',
    badgeColor: 'bg-rose-50 text-rose-700 border-rose-200',
    title: 'Kritik Güvenlik, Idempotency, Stok & Performans Paketi',
    changes: [
      'PayTR Callback Idempotency: Mükerrer webhook bildirimlerinde çift SMS ve çift komisyon tetiklenmesi engellendi.',
      'Atomik Stok Düşümü: Ödeme onaylandığında DB transaction içinde yarış durumu (race condition) korumalı stok eksiltme eklendi.',
      'OrderItem Modeli & Senkronizasyon: Sipariş kalemleri ilişkisel modele bağlanarak iade ve stok takibi güçlendirildi.',
      'Admin Brute-Force Koruması: IP bazlı 5 hatalı deneme sonrası 15 dakikalık akıllı kilit mekanizması getirildi.',
      'Cart-Sync Debounce: Sepet senkronizasyonuna 1.5 sn gecikme eklenerek Neon DB compute kota tüketimi %80 düşürüldü.',
      'Aura AI İstismar & Maliyet Koruması: /api/chat endpointine rate limit, sunucu taraflı kupon tavanı ve 24 saatlik süre sınırı eklendi.',
      'Dinamik Komisyon: %15 affiliate komisyonu ScenarioRule (AFFILIATE_COMMISSION_RATE) üzerinden dinamik hale getirildi.',
      'İade/İptal Komisyon Geri Alımı: İptal veya iadelerde elçiye ödenen komisyonun cüzdandan güvenle düşülmesi sağlandı.'
    ]
  },
  {
    version: 'v2.7.0',
    code: 'MAJOR-20260820-E',
    date: '20.08.2026',
    type: 'Büyük Değişim (Major)',
    badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    title: 'Admin Tekil Ürün & Stok/Görsel Yönetim Paneli',
    changes: [
      'Admin panelinde tek tek yeni parfüm ekleme (SKU, isim, koku piramidi, kalıcılık/yayılım puanları, mood/tarz etiketleri, fiyat, stok ve görsel).',
      'Mevcut parfümleri tek tıkla düzenleme, aktif/pasif satış durumu değiştirme ve güvenli silme özelliği.',
      'Canlı ürün arama, cinsiyet ve yayın durumuna göre filtreleme kataloğu.',
      'Toplu Fiyat Güncelleme motoru ve Excel Toplu Aktarım araçlarının alt sekmeler halinde birleştirilmesi.'
    ]
  },
  {
    version: 'v2.6.0',
    code: 'MAJOR-20260820-D',
    date: '20.08.2026',
    type: 'Büyük Değişim (Major)',
    badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    title: 'Otomatik Kargo & Sipariş WhatsApp/SMS Bildirim Motoru & Elçi Hakedişi',
    changes: [
      'Netgsm ve SMS/WhatsApp Gateway entegrasyonu ile otomatik bildirim motoru (notificationEngine) kuruldu.',
      'Sipariş oluşturulduğunda / PayTR ile ödendiğinde otomatik "Sipariş Alındı" SMS bildirimi.',
      'Sipariş kargoya verildiğinde kargo firması ve takip linki içeren otomatik "Kargoya Verildi" SMS bildirimi.',
      'Sipariş teslim edildiğinde "Teslim Edildi" VIP kupon bildirimi ve Elçiye anında komisyon bakiye aktarımı bildirimi.',
      'Admin panelinde canlı SMS/WhatsApp logları, iletim durumu ve tek tıkla test SMS gönderim merkezi eklendi.',
      'Müşteri profilinde Marka Elçisi & Kazanç Paneli ve cüzdan bakiyesini alışveriş kuponuna dönüştürme özelliği eklendi.'
    ]
  },
  {
    version: 'v2.5.0',
    code: 'MAJOR-20260820-A',
    date: '20.08.2026',
    type: 'Büyük Değişim (Major)',
    badgeColor: 'bg-rose-50 text-rose-700 border-rose-200',
    title: 'Admin Güvenlik & Versiyon Takip Sistemi',
    changes: [
      'Admin girişinde şifre gizle/göster (göz ikonu) ve "Beni Hatırla" kalıcı oturum özelliği eklendi.',
      'Admin kendi kullanıcı adı ve şifresini yönetebilme / değiştirebilme paneli (AdminUser DB modeli) eklendi.',
      'Sistem sürüm ve küçük/büyük değişim kodlarının takip edildiği interaktif Versiyon Günlüğü (Changelog) oluşturuldu.'
    ]
  },
  {
    version: 'v2.4.2',
    code: 'MINOR-20260820-B',
    date: '20.08.2026',
    type: 'Özellik (Minor)',
    badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    title: 'Müşteriler & Marka Elçileri Yönetimi',
    changes: [
      'Hesap adı soyadı, telefon, e-posta, sisteme son giriş tarihi takibi.',
      'Canlı sepet doluluk ve terk edilmiş sepet tespiti (ürünler, adetler, sepet tutarı).',
      'Müşteriye tek tıkla sepet hatırlatması veya destek içeren doğrudan WhatsApp mesajı açma butonu.',
      'Influencer marka elçisi komisyon cüzdanı ve B2B tester hak ediş kotası düzenleme paneli.'
    ]
  },
  {
    version: 'v2.4.0',
    code: 'MAJOR-20260820-C',
    date: '20.08.2026',
    type: 'Büyük Değişim (Major)',
    badgeColor: 'bg-purple-50 text-purple-700 border-purple-200',
    title: 'Sipariş Yönetimi & Lojistik Takip Modülü',
    changes: [
      'Tüm siparişlerin listelendiği, filtrelendiği ve arandığı yeni Sipariş Yönetimi sekmesi.',
      'Kargo firması seçimi ve Kargo Takip Kodu tanımlama penceresi.',
      'Sipariş durumu akışı: İşleme Al (Hazırlanıyor), Kargoya Verildi, Teslim Edildi, İptal.',
      'Müşteri profilinde kargo firması ve takip numarasının anlık gösterimi.'
    ]
  },
  {
    version: 'v2.3.5',
    code: 'PATCH-20260819-A',
    date: '19.08.2026',
    type: 'Geliştirme / Düzeltme (Patch)',
    badgeColor: 'bg-blue-50 text-blue-700 border-blue-200',
    title: 'Görsel Dağıtım & Sepet Kampanya Optimizasyonu',
    changes: [
      'kasaptanetyiyelim.com/pnio görsel kaynağı için SSL uyumlu HTTPS Proxy API rotası geliştirildi.',
      'Çok satanlar ve katalog ürünleri yeni yüksek kaliteli parfüm görselleriyle dinamik eşleştirildi.',
      'Sepet VIP hoşgeldin indirim sayacı 10 dakikaya (600s) ayarlandı.'
    ]
  },
  {
    version: 'v2.3.0',
    code: 'MAJOR-20260818-A',
    date: '18.08.2026',
    type: 'Büyük Değişim (Major)',
    badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    title: 'PayTR Canlı Sanal POS & Müşteri Adres Yönetimi',
    changes: [
      'PayTR HMAC-SHA256 token imzalama algoritması canlı API standartlarına göre optimize edildi.',
      'Müşteri profil sayfasında teslimat adresi güncelleme ve aktif sipariş adresi düzenleme özelliği eklendi.',
      'Dinamik Navbar kullanıcı oturum durumu entegre edildi.'
    ]
  },
  {
    version: 'v2.2.0',
    code: 'MINOR-20260817-A',
    date: '17.08.2026',
    type: 'Özellik (Minor)',
    badgeColor: 'bg-amber-50 text-amber-700 border-amber-200',
    title: 'Excel Toplu Ürün Aktarımı & Toplu Fiyatlandırma',
    changes: [
      'Chunking algoritması ile binlerce ürünün Excel dosyalarından sisteme tek tıkla aktarımı.',
      'Pazaryerleri ve ana site için tek tıkla % Zam / % İndirim toplu fiyat güncelleme motoru.'
    ]
  },
  {
    version: 'v2.1.0',
    code: 'MINOR-20260816-A',
    date: '16.08.2026',
    type: 'Özellik (Minor)',
    badgeColor: 'bg-cyan-50 text-cyan-700 border-cyan-200',
    title: 'Pazaryeri & Bayi API Entegrasyonları',
    changes: [
      'Trendyol ve Hepsiburada mağaza satıcı API anahtarları yönetimi.',
      'Pazaryeri sipariş senkronizasyonu ve kargo takip numarası eşleme.'
    ]
  },
  {
    version: 'v2.0.0',
    code: 'MAJOR-20260815-A',
    date: '15.08.2026',
    type: 'Büyük Değişim (Major)',
    badgeColor: 'bg-slate-50 text-slate-700 border-slate-200',
    title: 'PN Parfüm Core Platformu & Nöropazarlama Mimarisi',
    changes: [
      'Next.js 16 App Router & PostgreSQL Neon DB tam entegrasyonu.',
      'Yapay Zeka Koku Asistanı (Aura) & Koku Piramidi algoritması.',
      'Dinamik Senaryo Kuralları ve arkadaş kargo birleştirme mimarisi.'
    ]
  }
]

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<'scenarios' | 'ai' | 'orders' | 'customers' | 'dealer' | 'notifications' | 'reports' | 'api' | 'products' | 'growth-sim' | 'cost-calc' | 'coupons' | 'integrations' | 'reviews' | 'bank-accounts' | 'trendyol' | 'brand-advisor' | 'users'>('orders')
  const [loading, setLoading] = useState(false)
  const [savingId, setSavingId] = useState<string | null>(null)
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)

  // Auth states
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [username, setUsername] = useState('admin')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)
  const [loginError, setLoginError] = useState('')
  const [adminUser, setAdminUser] = useState<{ id?: string, username?: string, name?: string, allowedTabs?: string[] | null } | null>(null)
  const canSeeTab = useCallback((key: string) => {
    if (!adminUser?.allowedTabs) return true
    return adminUser.allowedTabs.includes(key)
  }, [adminUser])
  // Admin API'lerine giden her istekte Authorization header'ı olarak eklenen imzalı
  // oturum token'ı. "Beni Hatırla" işaretli değilse localStorage'a yazılmaz ama bu
  // state, sekme açık kaldığı sürece token'ı hafızada tutar (aksi halde her istek
  // korumasız API'lere düşerdi).
  const [adminToken, setAdminToken] = useState<string | null>(null)

  // Modals
  const [showPasswordModal, setShowPasswordModal] = useState(false)
  const [showVersionModal, setShowVersionModal] = useState(false)
  // Mobilde sabit 256px'lik sol menü ekranın çoğunu kaplayıp paneli kullanılamaz
  // hale getiriyordu — artık mobilde gizli, hamburger ile açılan bir çekmece;
  // md ve üzerinde eskisi gibi hep görünür.
  const [showMobileSidebar, setShowMobileSidebar] = useState(false)

  // Password Change Form States
  const [currentPassInput, setCurrentPassInput] = useState('')
  const [newUsernameInput, setNewUsernameInput] = useState('')
  const [newPassInput, setNewPassInput] = useState('')
  const [newPassConfirm, setNewPassConfirm] = useState('')
  const [showCurrentPass, setShowCurrentPass] = useState(false)
  const [showNewPass, setShowNewPass] = useState(false)

  // Data states
  const [rules, setRules] = useState<ScenarioRule[]>([])
  const [aiConfig, setAiConfig] = useState<AiConfig | null>(null)
  const [orders, setOrders] = useState<Order[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [notifications, setNotifications] = useState<any[]>([])
  const [reports, setReports] = useState<ReportData | null>(null)
  const [stores, setStores] = useState<MarketplaceStore[]>([])
  const [marketOrders, setMarketOrders] = useState<MarketplaceOrder[]>([])

  // Notification States
  const [customSmsPhone, setCustomSmsPhone] = useState('')
  const [customSmsMessage, setCustomSmsMessage] = useState('')
  const [customSmsSending, setCustomSmsSending] = useState(false)
  const [notifFilter, setNotifFilter] = useState('all')

  // Order Management States
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [trendyolAllOrders, setTrendyolAllOrders] = useState<TOrder[]>([])
  const [trendyolBusyId, setTrendyolBusyId] = useState<string | null>(null)
  const [syncingTrendyolOrders, setSyncingTrendyolOrders] = useState(false)
  const [selectedTrendyolOrder, setSelectedTrendyolOrder] = useState<TOrder | null>(null)
  const [showMarketplaceInOrders, setShowMarketplaceInOrders] = useState(true)
  const [marketplaceShippingFilter, setMarketplaceShippingFilter] = useState<'unshipped' | 'shipped' | 'all'>('unshipped')
  const [labelPickerTarget, setLabelPickerTarget] = useState<{ order: LabelOrder; title: string } | null>(null)

  const openWebLabelPicker = (o: Order) => {
    const itemsList = Array.isArray(o.items) ? o.items : []
    setLabelPickerTarget({
      title: o.orderNumber,
      order: {
        orderNumber: o.orderNumber,
        cargoProviderName: o.cargoCompany || 'Kargo',
        shipmentTrackingNo: o.trackingCode || null,
        customerName: o.customerName || o.customer?.name || 'Müşteri',
        customerPhone: o.customerPhone || o.customer?.phone || null,
        shipmentAddress: { fullAddress: o.customerAddress || '' },
        lines: itemsList.map((it: any) => ({
          productName: productLabel(it.sku),
          quantity: it.quantity || 1,
        })),
        platform: null,
        storeName: null,
      },
    })
  }
  const [orderSearch, setOrderSearch] = useState('')
  const [orderStatusFilter, setOrderStatusFilter] = useState('all')
  const [shippingModalOrder, setShippingModalOrder] = useState<Order | null>(null)
  // HepsiJET: gönderi penceresi (il/ilçe adresten önyüklenir, admin düzeltip onaylar)
  const [hepsijetOrder, setHepsijetOrder] = useState<Order | null>(null)
  const [hjCity, setHjCity] = useState('')
  const [hjDistrict, setHjDistrict] = useState('')
  const [hjBusy, setHjBusy] = useState(false)
  const [cargoCompanyInput, setCargoCompanyInput] = useState('Yurtiçi Kargo')
  const [trackingCodeInput, setTrackingCodeInput] = useState('')
  const [copiedAddr, setCopiedAddr] = useState(false)

  // Customer Management States
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
  const [customerSearch, setCustomerSearch] = useState('')
  const [customerFilter, setCustomerFilter] = useState('all')
  const [customerModalTab, setCustomerModalTab] = useState<'profile' | 'partner' | 'cart' | 'history'>('profile')
  const [editCustomerData, setEditCustomerData] = useState<{
    partner_type: string
    wallet_balance: number
    earned_samples: number
    phone: string
    name: string
    address: string
    profession: string
  }>({
    partner_type: 'retail',
    wallet_balance: 0,
    earned_samples: 0,
    phone: '',
    name: '',
    address: '',
    profession: ''
  })

  // New store form state
  const [newStore, setNewStore] = useState({ name: '', platform: 'trendyol', sellerId: '', apiKey: '', apiSecret: '' })

  // Coupon Management States
  const [coupons, setCoupons] = useState<any[]>([])
  const [showCouponModal, setShowCouponModal] = useState(false)
  const [newCoupon, setNewCoupon] = useState({ code: '', discount_type: 'percentage', value: 10, min_order_amount: '', usage_limit: '', expiresInDays: '' })

  // Integration Settings States (NETGSM SMS / SMTP e-posta)
  const [integrationSettings, setIntegrationSettings] = useState<any>(null)
  const [integrationForm, setIntegrationForm] = useState({
    netgsm_usercode: '', netgsm_password: '', netgsm_header: '',
    smtp_host: '', smtp_port: '', smtp_user: '', smtp_pass: '',
    admin_order_email: '', whatsapp_enabled: false
  })

  // Product Management States
  const [products, setProducts] = useState<any[]>([])
  const [productSearch, setProductSearch] = useState('')
  const [productGenderFilter, setProductGenderFilter] = useState('all')
  const [productStatusFilter, setProductStatusFilter] = useState('all')
  const [productSubTab, setProductSubTab] = useState<'catalog' | 'bulk_price' | 'excel' | 'showcase' | 'dealer'>('catalog')
  const [showcaseSearch, setShowcaseSearch] = useState('')
  const [showProductModal, setShowProductModal] = useState(false)
  const [productModalMode, setProductModalMode] = useState<'create' | 'edit'>('create')
  const [productForm, setProductForm] = useState({
    sku: '',
    original_name: '',
    gender: 'Unisex',
    fragrance_family: 'Odunsu',
    top_notes: 'Bergamot, Pembe Biber, Narenciye',
    heart_notes: 'Gül, Yasemin, Paçuli',
    base_notes: 'Sedir Ağacı, Amber, Misk',
    mood_tag: 'Karizmatik & Çekici',
    persona_tag: 'Modern Şehirli',
    season_tag: 'Dört Mevsim',
    occasion_tag: 'Özel Davet & Günlük',
    longevity_score: 9,
    sillage_score: 8,
    price: 850,
    stock: 50,
    base_cost: 250,
    publish_status: 'ACTIVE',
    image: '',
    barcode: ''
  })

  // Product Bulk update states
  const [importProgress, setImportProgress] = useState<{current: number, total: number} | null>(null)
  const [bulkPriceData, setBulkPriceData] = useState({ platform: 'all', type: 'zam', percentage: '', family: 'all' })

  // UGC & Reviews state
  const [reviews, setReviews] = useState<any[]>([])
  const [reviewFilter, setReviewFilter] = useState<'all' | 'pending' | 'approved'>('all')

  const showMsg = (type: 'success'|'error', text: string) => { setMessage({type, text}); setTimeout(() => setMessage(null), 4000) }

  // Check saved session on mount ("Beni Hatırla")
  useEffect(() => {
    const savedSession = localStorage.getItem('pn_admin_session')
    const savedUser = localStorage.getItem('pn_admin_user')
    if (savedSession && savedUser) {
      try {
        setAdminUser(JSON.parse(savedUser))
        setAdminToken(savedSession)
        setIsAuthenticated(true)
      } catch (e) {
        localStorage.removeItem('pn_admin_session')
      }
    }
  }, [])

  // Tüm /api/admin/* isteklerini bu fonksiyon üzerinden atıyoruz — Authorization
  // header'ını otomatik ekler. 401 dönerse (token geçersiz/süresi dolmuş), admin
  // oturumunu güvenli şekilde sonlandırıp giriş ekranına döner.
  const adminFetch = useCallback(async (url: string, options: RequestInit = {}) => {
    const res = await fetch(url, {
      ...options,
      headers: {
        ...(options.headers || {}),
        ...(adminToken ? { Authorization: `Bearer ${adminToken}` } : {})
      }
    })
    if (res.status === 401) {
      localStorage.removeItem('pn_admin_session')
      localStorage.removeItem('pn_admin_user')
      setAdminToken(null)
      setIsAuthenticated(false)
      setAdminUser(null)
    }
    return res
  }, [adminToken])

  const fetchData = async (endpoint: string, setter: any) => {
    setLoading(true)
    try {
      const res = await adminFetch(endpoint)
      if (res.ok) setter(await res.json())
    } catch (err) { console.error(err) }
    finally { setLoading(false) }
  }

  const fetchIntegrationSettings = async () => {
    setLoading(true)
    try {
      const res = await adminFetch('/api/admin/settings')
      if (res.ok) {
        const data = await res.json()
        setIntegrationSettings(data)
        // Şifre alanları API'den asla düz metin gelmez (hasNetgsmPassword/hasSmtpPass
        // olarak boolean gelir) — formda boş bırakılır, doldurulursa değiştirilir.
        setIntegrationForm({
          netgsm_usercode: data.netgsm_usercode || '',
          netgsm_password: '',
          netgsm_header: data.netgsm_header || '',
          smtp_host: data.smtp_host || '',
          smtp_port: data.smtp_port ? String(data.smtp_port) : '',
          smtp_user: data.smtp_user || '',
          smtp_pass: '',
          admin_order_email: data.admin_order_email || '',
          whatsapp_enabled: !!data.whatsapp_enabled
        })
      }
    } catch (err) { console.error(err) }
    finally { setLoading(false) }
  }

  const handleSaveIntegrationSettings = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingId('integrations')
    try {
      const res = await adminFetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(integrationForm)
      })
      const data = await res.json()
      if (res.ok && data.success) {
        showMsg('success', 'Entegrasyon ayarları kaydedildi.')
        fetchIntegrationSettings()
      } else {
        showMsg('error', data.error || 'Kaydedilemedi')
      }
    } catch {
      showMsg('error', 'Bağlantı hatası oluştu')
    } finally {
      setSavingId(null)
    }
  }

  // Paraşüt yetkilendirmesinden dönüş (/admin?parasut=connected|error): Entegrasyonlar sekmesini aç, sonucu bildir.
  useEffect(() => {
    const result = new URLSearchParams(window.location.search).get('parasut')
    if (!result) return
    setActiveTab('integrations')
    if (result === 'connected') showMsg('success', "Paraşüt'e bağlandı.")
    else showMsg('error', 'Paraşüt bağlantısı kurulamadı, tekrar deneyin.')
    window.history.replaceState(null, '', window.location.pathname)
  }, [])

  const fetchTrendyolAllOrders = useCallback(async () => {
    try {
      const res = await adminFetch('/api/admin/trendyol/orders?date=all')
      if (res.ok) {
        const json = await res.json()
        if (Array.isArray(json.orders)) setTrendyolAllOrders(json.orders)
      }
    } catch {
      // Sessiz: web siparişleri listelenmeye devam eder
    }
  }, [adminFetch])

  const handleSyncTrendyolFromOrders = async () => {
    setSyncingTrendyolOrders(true)
    try {
      const res = await adminFetch('/api/admin/trendyol/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ days: 7 }),
      })
      const json = await res.json()
      if (!res.ok) {
        showMsg('error', json.error || 'Trendyol eşitleme başarısız')
        return
      }
      const fail = (json.failures ?? []) as { store: string; message: string }[]
      if (fail.length) showMsg('error', `${fail[0].store}: ${fail[0].message}`)
      else showMsg('success', `Trendyol eşitlendi: ${json.fetched} paket (${json.created} yeni, ${json.updated} güncellendi)`)
      await fetchTrendyolAllOrders()
    } catch {
      showMsg('error', 'Bağlantı hatası oluştu')
    } finally {
      setSyncingTrendyolOrders(false)
    }
  }

  const handleTrendyolProcess = async (o: TOrder) => {
    setTrendyolBusyId(o.id)
    try {
      const res = await adminFetch(`/api/admin/trendyol/orders/${o.id}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'Picking' }),
      })
      const json = await res.json()
      if (!res.ok) { showMsg('error', json.error || 'İşleme alınamadı'); return }
      const nextStatus = json.order?.status || 'Picking'
      setTrendyolAllOrders(prev => prev.map(it => (it.id === o.id ? { ...it, status: nextStatus } : it)))
      setSelectedTrendyolOrder(prev => (prev && prev.id === o.id ? { ...prev, status: nextStatus } : prev))
      showMsg('success', `#${o.orderNumber || o.trendyolOrderId} işleme alındı (Onaylandı).`)
    } catch {
      showMsg('error', 'Bağlantı hatası oluştu')
    } finally {
      setTrendyolBusyId(null)
    }
  }

  const handleTrendyolInvoice = async (o: TOrder) => {
    setTrendyolBusyId(o.id)
    try {
      const res = await adminFetch(`/api/admin/trendyol/orders/${o.id}/invoice`, { method: 'POST' })
      const json = await res.json()
      if (json.order) {
        setTrendyolAllOrders(prev => prev.map(it => (it.id === o.id ? { ...it, ...json.order } : it)))
        setSelectedTrendyolOrder(prev => (prev && prev.id === o.id ? { ...prev, ...json.order } : prev))
      }
      if (res.ok && json.status === 'created') showMsg('success', "Paraşüt'te taslak fatura açıldı.")
      else showMsg('error', json.order?.parasutError || json.reason || json.error || 'Taslak fatura açılamadı')
    } catch {
      showMsg('error', 'Bağlantı hatası oluştu')
    } finally {
      setTrendyolBusyId(null)
    }
  }

  const handleTrendyolPdf = async (o: TOrder) => {
    setTrendyolBusyId(o.id)
    try {
      const res = await adminFetch(`/api/admin/trendyol/orders/${o.id}/invoice`)
      if (!res.ok) { showMsg('error', "Fatura PDF'i alınamadı"); return }
      const blobUrl = URL.createObjectURL(await res.blob())
      const a = document.createElement('a')
      a.href = blobUrl
      a.download = `fatura-trendyol-${o.orderNumber || o.id}.pdf`
      a.click()
      setTimeout(() => URL.revokeObjectURL(blobUrl), 10_000)
    } catch {
      showMsg('error', 'Bağlantı hatası oluştu')
    } finally {
      setTrendyolBusyId(null)
    }
  }

  const refreshMe = useCallback(async () => {
    if (!adminToken) return
    try {
      const res = await fetch('/api/admin/auth', { headers: { Authorization: `Bearer ${adminToken}` } })
      if (res.ok) {
        const j = await res.json()
        if (j.user) {
          setAdminUser(j.user)
          localStorage.setItem('pn_admin_user', JSON.stringify(j.user))
        }
      }
    } catch {
      // sessiz
    }
  }, [adminToken])

  useEffect(() => {
    if (isAuthenticated && adminToken) refreshMe()
  }, [isAuthenticated, adminToken, refreshMe])

  useEffect(() => {
    if (!isAuthenticated || !adminUser?.allowedTabs) return
    if (!adminUser.allowedTabs.includes(activeTab) && adminUser.allowedTabs.length > 0) {
      setActiveTab(adminUser.allowedTabs[0] as any)
    }
  }, [isAuthenticated, adminUser, activeTab])

  useEffect(() => {
    if (!isAuthenticated) return;
    if (activeTab === 'scenarios' || activeTab === 'growth-sim') fetchData('/api/admin/scenarios', setRules)
    else if (activeTab === 'ai') fetchData('/api/admin/ai', setAiConfig)
    else if (activeTab === 'orders') {
      fetchData('/api/admin/orders', setOrders)
      fetchTrendyolAllOrders()
    }
    else if (activeTab === 'customers') fetchData('/api/admin/customers', setCustomers)
    else if (activeTab === 'dealer') fetchData('/api/admin/products', setProducts)
    else if (activeTab === 'notifications') fetchData('/api/admin/notifications', setNotifications)
    else if (activeTab === 'products') fetchData('/api/admin/products', setProducts)
    else if (activeTab === 'reports') fetchData('/api/admin/reports', setReports)
    else if (activeTab === 'coupons') fetchData('/api/admin/coupons', setCoupons)
    else if (activeTab === 'integrations') fetchIntegrationSettings()
    else if (activeTab === 'api') {
      fetchData('/api/admin/marketplace/stores', setStores)
      fetchData('/api/admin/marketplace/orders', setMarketOrders)
    }
  }, [activeTab, isAuthenticated])

  const handleSendCustomSms = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!customSmsPhone || !customSmsMessage) return
    setCustomSmsSending(true)

    try {
      const res = await adminFetch('/api/admin/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: customSmsPhone,
          message: customSmsMessage,
          type: 'sms'
        })
      })

      const data = await res.json()
      if (res.ok && data.success) {
        showMsg('success', 'SMS bildirimi başarıyla sıraya alındı!')
        setCustomSmsPhone('')
        setCustomSmsMessage('')
        fetchData('/api/admin/notifications', setNotifications)
      } else {
        showMsg('error', data.error || 'Bildirim gönderilemedi')
      }
    } catch {
      showMsg('error', 'Bağlantı hatası oluştu')
    } finally {
      setCustomSmsSending(false)
    }
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoginError('')
    setLoading(true)

    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      })

      const data = await res.json()
      if (res.ok && data.success) {
        setIsAuthenticated(true)
        setAdminUser(data.user)
        // Token'ı her zaman hafızada tut (adminFetch bunu kullanıyor) — "Beni Hatırla"
        // yalnızca localStorage'a KALICI olarak yazılıp yazılmayacağını belirler,
        // mevcut sekimde oturumun çalışıp çalışmayacağını değil.
        setAdminToken(data.token)
        setNewUsernameInput(data.user.username || 'admin')

        // Handle "Beni Hatırla"
        if (rememberMe) {
          localStorage.setItem('pn_admin_session', data.token)
          localStorage.setItem('pn_admin_user', JSON.stringify(data.user))
        } else {
          localStorage.removeItem('pn_admin_session')
          localStorage.removeItem('pn_admin_user')
        }
      } else {
        setLoginError(data.error || 'Kullanıcı adı veya şifre hatalı.')
      }
    } catch (err) {
      setLoginError('Bağlantı hatası oluştu.')
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('pn_admin_session')
    localStorage.removeItem('pn_admin_user')
    setIsAuthenticated(false)
    setPassword('')
    setAdminUser(null)
    setAdminToken(null)
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (newPassInput && newPassInput !== newPassConfirm) {
      showMsg('error', 'Yeni şifre ve şifre tekrarı uyuşmuyor.')
      return
    }

    setSavingId('change_pass')
    try {
      const res = await adminFetch('/api/admin/auth', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword: currentPassInput,
          newUsername: newUsernameInput,
          newPassword: newPassInput
        })
      })

      const data = await res.json()
      if (res.ok && data.success) {
        showMsg('success', 'Yönetici giriş bilgileri başarıyla güncellendi.')
        setAdminUser(data.user)
        if (rememberMe) {
          localStorage.setItem('pn_admin_user', JSON.stringify(data.user))
        }
        setShowPasswordModal(false)
        setCurrentPassInput('')
        setNewPassInput('')
        setNewPassConfirm('')
      } else {
        showMsg('error', data.error || 'Şifre güncellenemedi.')
      }
    } catch {
      showMsg('error', 'Sunucu hatası oluştu.')
    } finally {
      setSavingId(null)
    }
  }

  const handleUpdateRule = async (rule_key: string, newValue: number) => {
    setSavingId(rule_key)
    try {
      const res = await adminFetch('/api/admin/scenarios', {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rule_key, rule_value: newValue })
      })
      if (res.ok) showMsg('success', 'Kural güncellendi.')
      else throw new Error('Hata')
    } catch { showMsg('error', 'Hata oluştu.') }
    finally { setSavingId(null) }
  }

  const handleUpdateAiConfig = async () => {
    if (!aiConfig) return
    setSavingId('ai_config')
    try {
      const res = await adminFetch('/api/admin/ai', {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(aiConfig)
      })
      if (res.ok) showMsg('success', 'AI ayarları kaydedildi.')
      else throw new Error('Hata')
    } catch { showMsg('error', 'Hata oluştu.') }
    finally { setSavingId(null) }
  }

  const handleToggleReviewApproval = async (reviewId: string, currentStatus: boolean) => {
    try {
      const res = await adminFetch('/api/admin/reviews', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reviewId, isApproved: !currentStatus })
      })
      if (res.ok) {
        showMsg('success', !currentStatus ? 'Yorum onaylandı ve yayına alındı.' : 'Yorum yayından kaldırıldı.')
        setReviews(prev => prev.map(r => r.id === reviewId ? { ...r, isApproved: !currentStatus } : r))
      } else {
        showMsg('error', 'İşlem başarısız')
      }
    } catch { showMsg('error', 'Hata oluştu') }
  }

  const handleDeleteReview = async (reviewId: string) => {
    if (!(await adminConfirm('Bu yorumu kalıcı olarak silmek istediğinize emin misiniz?', { title: 'Yorumu Sil', confirmLabel: 'Evet, Sil' }))) return
    try {
      const res = await adminFetch(`/api/admin/reviews?id=${reviewId}`, { method: 'DELETE' })
      if (res.ok) {
        showMsg('success', 'Yorum silindi.')
        setReviews(prev => prev.filter(r => r.id !== reviewId))
      } else {
        showMsg('error', 'Silinemedi')
      }
    } catch { showMsg('error', 'Hata oluştu') }
  }

  const applyOrderCargo = (orderId: string, cargoCompany: string | null, trackingCode: string | null) => {
    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, cargoCompany, trackingCode } : o))
    setSelectedOrder(prev => prev && prev.id === orderId ? { ...prev, cargoCompany, trackingCode } : prev)
  }

  const openHepsijet = async (order: Order) => {
    setHepsijetOrder(order)
    setHjCity('')
    setHjDistrict('')
    try {
      const res = await adminFetch(`/api/admin/orders/hepsijet?id=${encodeURIComponent(order.id)}`)
      const data = await res.json()
      if (res.ok) { setHjCity(data.city || ''); setHjDistrict(data.district || '') }
    } catch { /* tahmin alınamazsa admin elle girer */ }
  }

  const sendToHepsijet = async () => {
    if (!hepsijetOrder) return
    setHjBusy(true)
    try {
      const res = await adminFetch('/api/admin/orders/hepsijet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: hepsijetOrder.id, city: hjCity, district: hjDistrict })
      })
      const data = await res.json()
      if (res.ok) {
        applyOrderCargo(hepsijetOrder.id, 'HepsiJET', data.trackingCode)
        showMsg('success', `HepsiJET gönderisi açıldı${data.test ? ' (TEST ortamı)' : ''}. Takip no: ${data.trackingCode}`)
        setHepsijetOrder(null)
      } else {
        showMsg('error', data.error || 'HepsiJET hatası')
      }
    } catch { showMsg('error', 'Sunucu hatası') } finally { setHjBusy(false) }
  }

  const openHepsijetLabel = async (order: Order) => {
    try {
      const res = await adminFetch(`/api/admin/orders/hepsijet/label?id=${encodeURIComponent(order.id)}`)
      if (!res.ok) { showMsg('error', await res.text()); return }
      const url = URL.createObjectURL(await res.blob())
      window.open(url, '_blank')
    } catch { showMsg('error', 'Etiket alınamadı') }
  }

  const cancelHepsijet = async (order: Order) => {
    if (!(await adminConfirm(`#${order.orderNumber} siparişinin HepsiJET gönderisi iptal edilsin mi?`, { title: 'Kargo Gönderisini İptal Et', confirmLabel: 'Evet, İptal Et' }))) return
    try {
      const res = await adminFetch('/api/admin/orders/hepsijet/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: order.id })
      })
      const data = await res.json()
      if (res.ok) { applyOrderCargo(order.id, null, null); showMsg('success', 'HepsiJET gönderisi iptal edildi.') }
      else showMsg('error', data.error || 'İptal edilemedi')
    } catch { showMsg('error', 'Sunucu hatası') }
  }

  const checkHepsijetStatus = async (order: Order) => {
    try {
      const res = await adminFetch('/api/admin/orders/hepsijet/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: order.id })
      })
      const data = await res.json()
      if (res.ok) showMsg('success', `HepsiJET: ${data.label}${data.lastTransaction ? ` (${data.lastTransaction})` : ''}`)
      else showMsg('error', data.error || 'Durum alınamadı')
    } catch { showMsg('error', 'Sunucu hatası') }
  }

  const handleUpdateOrderStatus = async (orderId: string, status: string, cargoCompany?: string, trackingCode?: string) => {
    setSavingId(`order_${orderId}`)
    try {
      const res = await adminFetch('/api/admin/orders', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId,
          status,
          cargoCompany: cargoCompany !== undefined ? cargoCompany : undefined,
          trackingCode: trackingCode !== undefined ? trackingCode : undefined
        })
      })
      const data = await res.json()
      if (res.ok) {
        showMsg('success', 'Sipariş durumu güncellendi.')
        setOrders(prev => prev.map(o => o.id === orderId ? {
          ...o,
          status,
          cargoCompany: cargoCompany !== undefined ? cargoCompany : o.cargoCompany,
          trackingCode: trackingCode !== undefined ? trackingCode : o.trackingCode
        } : o))
        
        if (selectedOrder && selectedOrder.id === orderId) {
          setSelectedOrder(prev => prev ? {
            ...prev,
            status,
            cargoCompany: cargoCompany !== undefined ? cargoCompany : prev.cargoCompany,
            trackingCode: trackingCode !== undefined ? trackingCode : prev.trackingCode
          } : null)
        }
        setShippingModalOrder(null)
      } else {
        showMsg('error', data.error || 'Güncelleme hatası')
      }
    } catch {
      showMsg('error', 'Sunucu hatası')
    } finally {
      setSavingId(null)
    }
  }

  const handleUpdateCustomer = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedCustomer) return
    setSavingId('save_customer')

    try {
      const res = await adminFetch('/api/admin/customers', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerId: selectedCustomer.id,
          ...editCustomerData
        })
      })
      const data = await res.json()
      if (res.ok) {
        showMsg('success', 'Müşteri bilgileri güncellendi.')
        setCustomers(prev => prev.map(c => c.id === selectedCustomer.id ? { ...c, ...data.customer } : c))
        setSelectedCustomer(prev => prev ? { ...prev, ...data.customer } : null)
      } else {
        showMsg('error', data.error || 'Güncelleme başarısız')
      }
    } catch {
      showMsg('error', 'Sunucu hatası')
    } finally {
      setSavingId(null)
    }
  }

  const handleOpenCustomerDetail = (c: Customer) => {
    setSelectedCustomer(c)
    setEditCustomerData({
      partner_type: c.partner_type || 'retail',
      wallet_balance: c.wallet_balance || 0,
      earned_samples: c.earned_samples || 0,
      phone: c.phone || '',
      name: c.name || '',
      address: c.address || '',
      profession: c.profession || ''
    })
    setCustomerModalTab('profile')
  }

  const handleAddStore = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingId('add_store')
    try {
      const res = await adminFetch('/api/admin/marketplace/stores', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(newStore)
      })
      if (res.ok) {
        showMsg('success', 'Bayi başarıyla eklendi.')
        setNewStore({ name: '', platform: 'trendyol', sellerId: '', apiKey: '', apiSecret: '' })
        fetchData('/api/admin/marketplace/stores', setStores)
      } else throw new Error('Hata')
    } catch { showMsg('error', 'Bayi eklenirken hata oluştu.') }
    finally { setSavingId(null) }
  }

  // --- Excel Import (Chunking) Logic ---
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setSavingId('excel_import')
    
    try {
      const data = await file.arrayBuffer()
      const workbook = XLSX.read(data, { type: 'buffer' })
      const firstSheetName = workbook.SheetNames[0]
      const worksheet = workbook.Sheets[firstSheetName]
      const jsonData = XLSX.utils.sheet_to_json(worksheet)

      if (!jsonData || jsonData.length === 0) {
        showMsg('error', 'Excel dosyası boş veya hatalı formatta.')
        setSavingId(null)
        return
      }

      const chunkSize = 50
      const chunks = []
      for (let i = 0; i < jsonData.length; i += chunkSize) {
        chunks.push(jsonData.slice(i, i + chunkSize))
      }

      setImportProgress({ current: 0, total: jsonData.length })

      let totalProcessed = 0
      for (let i = 0; i < chunks.length; i++) {
        const res = await adminFetch('/api/admin/products/import', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ products: chunks[i] })
        })

        if (!res.ok) {
          throw new Error(`Chunk ${i + 1} aktarılamadı`)
        }

        totalProcessed += chunks[i].length
        setImportProgress({ current: totalProcessed, total: jsonData.length })
      }

      showMsg('success', `Toplam ${totalProcessed} ürün başarıyla yüklendi/güncellendi!`)
      setImportProgress(null)
    } catch (err: any) {
      console.error(err)
      showMsg('error', err.message || 'Excel aktarımı sırasında hata oluştu.')
    } finally {
      setSavingId(null)
      e.target.value = ''
    }
  }

  const handleBulkPriceUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!bulkPriceData.percentage || isNaN(Number(bulkPriceData.percentage))) {
      showMsg('error', 'Geçerli bir yüzde girin.')
      return
    }

    setSavingId('bulk_price')
    try {
      const res = await adminFetch('/api/admin/products/bulk-price', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bulkPriceData)
      })

      const data = await res.json()
      if (res.ok) {
        showMsg('success', data.message || 'Fiyatlar başarıyla güncellendi.')
        setBulkPriceData({ platform: 'all', type: 'zam', percentage: '', family: 'all' })
      } else {
        throw new Error(data.error || 'İşlem başarısız')
      }
    } catch (err: any) {
      showMsg('error', err.message || 'Fiyat güncelleme hatası.')
    } finally {
      setSavingId(null)
    }
  }

  const handleToggleDealer = async (c: Customer) => {
    const next = !c.is_dealer
    if (!(await adminConfirm(next
      ? `${c.name || c.email} hesabına Dijital Bayilik (%40 iskonto) statüsü verilsin mi?`
      : `${c.name || c.email} hesabının bayi statüsü kaldırılsın mı?`, { title: next ? 'Bayilik Statüsü Ver' : 'Bayilik Statüsünü Kaldır', tone: next ? 'default' : 'danger', confirmLabel: next ? 'Evet, Ver' : 'Evet, Kaldır' }))) return
    setSavingId(`dealer_${c.id}`)
    try {
      const nextTier = next ? (c.dealer_tier || 'tier3_sales_point') : c.dealer_tier
      const res = await adminFetch('/api/admin/customers', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customerId: c.id, is_dealer: next, ...(next ? { dealer_tier: nextTier } : {}) })
      })
      if (!res.ok) throw new Error()
      setCustomers(prev => prev.map(x => x.id === c.id ? { ...x, is_dealer: next, dealer_tier: nextTier } : x))
      showMsg('success', next ? 'Bayi statüsü verildi (Dijital Bayilik).' : 'Bayi statüsü kaldırıldı.')
    } catch {
      showMsg('error', 'Bayi statüsü güncellenemedi.')
    } finally {
      setSavingId(null)
    }
  }

  const handleChangeDealerTier = async (c: Customer, tier: string) => {
    setSavingId(`dealer_${c.id}`)
    try {
      const res = await adminFetch('/api/admin/customers', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customerId: c.id, is_dealer: true, dealer_tier: tier })
      })
      if (!res.ok) throw new Error()
      setCustomers(prev => prev.map(x => x.id === c.id ? { ...x, is_dealer: true, dealer_tier: tier } : x))
      showMsg('success', 'Bayi sınıfı güncellendi.')
    } catch {
      showMsg('error', 'Bayi sınıfı güncellenemedi.')
    } finally {
      setSavingId(null)
    }
  }

  // --- Single Product Management Functions ---
  const handleOpenCreateProduct = () => {
    setProductModalMode('create')
    setProductForm({
      sku: '',
      original_name: '',
      gender: 'Unisex',
      fragrance_family: 'Odunsu',
      top_notes: 'Bergamot, Pembe Biber, Narenciye',
      heart_notes: 'Gül, Yasemin, Paçuli',
      base_notes: 'Sedir Ağacı, Amber, Misk',
      mood_tag: 'Karizmatik & Çekici',
      persona_tag: 'Modern Şehirli',
      season_tag: 'Dört Mevsim',
      occasion_tag: 'Özel Davet & Günlük',
      longevity_score: 9,
      sillage_score: 8,
      price: 850,
      stock: 50,
      base_cost: 250,
      publish_status: 'ACTIVE',
      image: '',
      barcode: ''
    })
    setShowProductModal(true)
  }

  const handleOpenEditProduct = (prod: any) => {
    setProductModalMode('edit')
    const listing = prod.marketplaceListings?.find((l: any) => l.platform === 'trendyol') || prod.marketplaceListings?.[0]
    setProductForm({
      sku: prod.sku,
      original_name: prod.original_name,
      gender: prod.gender || 'Unisex',
      fragrance_family: Array.isArray(prod.fragrance_family) ? prod.fragrance_family[0] || 'Odunsu' : prod.fragrance_family || 'Odunsu',
      top_notes: prod.top_notes || '',
      heart_notes: prod.heart_notes || '',
      base_notes: prod.base_notes || '',
      mood_tag: prod.mood_tag || 'Karizmatik & Çekici',
      persona_tag: prod.persona_tag || 'Modern Şehirli',
      season_tag: prod.season_tag || 'Dört Mevsim',
      occasion_tag: prod.occasion_tag || 'Özel Davet & Günlük',
      longevity_score: prod.longevity_score || 9,
      sillage_score: prod.sillage_score || 8,
      price: listing?.price || 850,
      stock: listing?.stock !== undefined ? listing.stock : 50,
      base_cost: prod.base_cost || 250,
      publish_status: prod.publish_status || 'ACTIVE',
      image: listing?.images?.[0] || '',
      barcode: prod.barcode || ''
    })
    setShowProductModal(true)
  }

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingId('save_product')

    try {
      const method = productModalMode === 'create' ? 'POST' : 'PUT'
      const res = await adminFetch('/api/admin/products', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...productForm,
          fragrance_family: [productForm.fragrance_family]
        })
      })

      const data = await res.json()
      if (res.ok && data.success) {
        showMsg('success', data.message || 'Ürün başarıyla kaydedildi.')
        setShowProductModal(false)
        fetchData('/api/admin/products', setProducts)
      } else {
        showMsg('error', data.error || 'İşlem başarısız')
      }
    } catch {
      showMsg('error', 'Ürün kaydedilirken bağlantı hatası oluştu.')
    } finally {
      setSavingId(null)
    }
  }

  const handleDeleteOrder = async (o: Order) => {
    const paid = o.status === 'paid' || o.status === 'shipped' || o.status === 'delivered'
    const warn = paid ? ' DİKKAT: Bu sipariş ödenmiş/işlem görmüş, silinirse muhasebe kaydı kalmaz.' : ''
    if (!(await adminConfirm(`${o.orderNumber} numaralı (${o.totalAmount} TL) siparişi KALICI olarak silmek istediğinize emin misiniz? Geri alınamaz.${warn}`, { title: 'Siparişi Kalıcı Sil', confirmLabel: 'Evet, Sil' }))) return
    setSavingId(`del_order_${o.id}`)
    try {
      const res = await adminFetch(`/api/admin/orders?id=${encodeURIComponent(o.id)}`, { method: 'DELETE' })
      const data = await res.json()
      if (res.ok && data.success) {
        showMsg('success', data.message || 'Sipariş silindi.')
        setOrders(prev => prev.filter(x => x.id !== o.id))
      } else {
        showMsg('error', data.error || 'Sipariş silinemedi')
      }
    } catch {
      showMsg('error', 'Silme işlemi sırasında hata oluştu.')
    } finally {
      setSavingId(null)
    }
  }

  const handleDeleteProduct = async (sku: string) => {
    if (!(await adminConfirm(`PN ${sku} ürününü silmek istediğinize emin misiniz?`, { title: 'Ürünü Sil', confirmLabel: 'Evet, Sil' }))) return
    setSavingId(`del_${sku}`)

    try {
      const res = await adminFetch(`/api/admin/products?sku=${sku}`, { method: 'DELETE' })
      const data = await res.json()
      if (res.ok && data.success) {
        showMsg('success', data.message || 'Ürün silindi.')
        fetchData('/api/admin/products', setProducts)
      } else {
        showMsg('error', data.error || 'Ürün silinemedi')
      }
    } catch {
      showMsg('error', 'Silme işlemi sırasında hata oluştu.')
    } finally {
      setSavingId(null)
    }
  }

  const handleToggleProductStatus = async (prod: any) => {
    const newStatus = prod.publish_status === 'ACTIVE' ? 'PASSIVE' : 'ACTIVE'
    try {
      const res = await adminFetch('/api/admin/products', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sku: prod.sku, publish_status: newStatus })
      })
      if (res.ok) {
        showMsg('success', `PN ${prod.sku} durumu ${newStatus === 'ACTIVE' ? 'Aktif' : 'Pasif'} yapıldı.`)
        fetchData('/api/admin/products', setProducts)
      }
    } catch {
      showMsg('error', 'Durum güncellenemedi')
    }
  }

  // "Çok Satanlar" / "İndirimde" vitrinleri — her biri en fazla 10 ürünle sınırlı
  // (sunucu tarafında da doğrulanıyor, bkz. api/admin/products PUT).
  const handleToggleShowcase = async (prod: any, field: 'is_featured' | 'is_on_sale') => {
    try {
      const res = await adminFetch('/api/admin/products', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sku: prod.sku, [field]: !prod[field] })
      })
      const data = await res.json()
      if (res.ok) {
        setProducts(prev => prev.map(p => p.sku === prod.sku ? { ...p, [field]: !prod[field] } : p))
      } else {
        showMsg('error', data.error || 'Güncellenemedi')
      }
    } catch {
      showMsg('error', 'Bağlantı hatası oluştu')
    }
  }

  // --- Coupon Management ---
  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newCoupon.code.trim()) {
      showMsg('error', 'Kupon kodu gereklidir')
      return
    }
    setSavingId('create_coupon')
    try {
      const res = await adminFetch('/api/admin/coupons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: newCoupon.code,
          discount_type: newCoupon.discount_type,
          value: newCoupon.value,
          min_order_amount: newCoupon.min_order_amount ? Number(newCoupon.min_order_amount) : null,
          usage_limit: newCoupon.usage_limit || null,
          expiresInDays: newCoupon.expiresInDays || null
        })
      })
      const data = await res.json()
      if (res.ok && data.success) {
        showMsg('success', `${data.coupon.code} kuponu oluşturuldu.`)
        setShowCouponModal(false)
        setNewCoupon({ code: '', discount_type: 'percentage', value: 10, min_order_amount: '', usage_limit: '', expiresInDays: '' })
        fetchData('/api/admin/coupons', setCoupons)
      } else {
        showMsg('error', data.error || 'Kupon oluşturulamadı')
      }
    } catch {
      showMsg('error', 'Bağlantı hatası oluştu')
    } finally {
      setSavingId(null)
    }
  }

  const handleToggleCoupon = async (coupon: any) => {
    try {
      const res = await adminFetch('/api/admin/coupons', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: coupon.id, is_active: !coupon.is_active })
      })
      if (res.ok) {
        showMsg('success', `${coupon.code} ${!coupon.is_active ? 'aktif' : 'pasif'} yapıldı.`)
        setCoupons(prev => prev.map(c => c.id === coupon.id ? { ...c, is_active: !coupon.is_active } : c))
      }
    } catch {
      showMsg('error', 'Kupon güncellenemedi')
    }
  }

  const handleDeleteCoupon = async (coupon: any) => {
    if (!(await adminConfirm(`"${coupon.code}" kuponunu kalıcı olarak silmek istediğinize emin misiniz?`, { title: 'Kuponu Sil', confirmLabel: 'Evet, Sil' }))) return
    try {
      const res = await adminFetch(`/api/admin/coupons?id=${coupon.id}`, { method: 'DELETE' })
      const data = await res.json()
      if (res.ok) {
        showMsg('success', 'Kupon silindi.')
        setCoupons(prev => prev.filter(c => c.id !== coupon.id))
      } else {
        showMsg('error', data.error || 'Kupon silinemedi')
      }
    } catch {
      showMsg('error', 'Bağlantı hatası oluştu')
    }
  }

  // Filtered Products Calculation
  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      if (productGenderFilter !== 'all' && p.gender?.toLowerCase() !== productGenderFilter.toLowerCase()) {
        return false
      }
      if (productStatusFilter !== 'all' && p.publish_status !== productStatusFilter) {
        return false
      }
      if (productSearch.trim()) {
        const q = productSearch.toLowerCase()
        const matchSku = p.sku?.toLowerCase().includes(q)
        const matchName = p.original_name?.toLowerCase().includes(q)
        const matchMood = p.mood_tag?.toLowerCase().includes(q)
        const matchFamily = Array.isArray(p.fragrance_family) && p.fragrance_family.some((f: string) => f.toLowerCase().includes(q))
        if (!matchSku && !matchName && !matchMood && !matchFamily) {
          return false
        }
      }
      return true
    })
  }, [products, productGenderFilter, productStatusFilter, productSearch])

  const mapTrendyolStatus = (s: string): string => {
    if (s === 'Shipped') return 'shipped'
    if (s === 'Delivered') return 'delivered'
    if (s === 'Cancelled' || s === 'UnSupplied' || s === 'Returned') return 'cancelled'
    return 'paid' // Created, Picking, Invoiced
  }

  type UnifiedOrder =
    | { channel: 'web'; sortDate: number; statusKey: string; web: Order }
    | { channel: 'trendyol'; sortDate: number; statusKey: string; tr: TOrder }

  const visibleMarketplaceOrders = useMemo(() => {
    if (!showMarketplaceInOrders) return []
    return trendyolAllOrders
  }, [trendyolAllOrders, showMarketplaceInOrders])

  const unifiedOrders = useMemo<UnifiedOrder[]>(() => {
    const webList: UnifiedOrder[] = orders.map(o => ({
      channel: 'web',
      sortDate: new Date(o.createdAt).getTime(),
      statusKey: o.status,
      web: o,
    }))
    const trList: UnifiedOrder[] = visibleMarketplaceOrders.map(t => ({
      channel: 'trendyol',
      sortDate: t.orderDate ? new Date(t.orderDate).getTime() : 0,
      statusKey: mapTrendyolStatus(t.status),
      tr: t,
    }))
    return [...webList, ...trList]
      .filter(u => {
        const isShipped = u.statusKey === 'shipped' || u.statusKey === 'delivered'
        const isCancelled = u.statusKey === 'cancelled'
        if (marketplaceShippingFilter === 'unshipped') return !isShipped && !isCancelled
        if (marketplaceShippingFilter === 'shipped') return isShipped
        return true
      })
      .sort((a, b) => b.sortDate - a.sortDate)
  }, [orders, visibleMarketplaceOrders, marketplaceShippingFilter])

  // Filtered Orders Calculation (Web + Trendyol birleşik)
  const filteredOrders = useMemo(() => {
    return unifiedOrders.filter(u => {
      if (orderStatusFilter === 'trendyol') {
        if (u.channel !== 'trendyol') return false
      } else if (orderStatusFilter !== 'all' && u.statusKey !== orderStatusFilter) {
        return false
      }
      if (orderSearch.trim()) {
        const q = orderSearch.toLowerCase()
        if (u.channel === 'web') {
          const o = u.web
          const matchOrderNo = o.orderNumber?.toLowerCase().includes(q)
          const matchName = (o.customerName || o.customer?.name || '').toLowerCase().includes(q)
          const matchPhone = (o.customerPhone || o.customer?.phone || '').toLowerCase().includes(q)
          const matchEmail = (o.customerEmail || o.customer?.email || '').toLowerCase().includes(q)
          const matchTracking = (o.trackingCode || '').toLowerCase().includes(q)
          if (!matchOrderNo && !matchName && !matchPhone && !matchEmail && !matchTracking) return false
        } else {
          const t = u.tr
          const matchOrderNo = (t.orderNumber || t.trendyolOrderId || '').toLowerCase().includes(q)
          const matchName = (t.customerName || '').toLowerCase().includes(q)
          const matchPhone = (t.customerPhone || '').toLowerCase().includes(q)
          const matchCity = (t.customerCity || '').toLowerCase().includes(q)
          const matchTracking = (t.shipmentTrackingNo || '').toLowerCase().includes(q)
          if (!matchOrderNo && !matchName && !matchPhone && !matchCity && !matchTracking) return false
        }
      }
      return true
    })
  }, [unifiedOrders, orderStatusFilter, orderSearch])

  // Order Counts by Status
  const orderCounts = useMemo(() => {
    return {
      all: unifiedOrders.length,
      trendyol: visibleMarketplaceOrders.length,
      pending: unifiedOrders.filter(u => u.statusKey === 'pending').length,
      awaiting_transfer: unifiedOrders.filter(u => u.statusKey === 'awaiting_transfer').length,
      paid: unifiedOrders.filter(u => u.statusKey === 'paid').length,
      shipped: unifiedOrders.filter(u => u.statusKey === 'shipped').length,
      delivered: unifiedOrders.filter(u => u.statusKey === 'delivered').length,
      cancelled: unifiedOrders.filter(u => u.statusKey === 'cancelled').length,
    }
  }, [unifiedOrders, visibleMarketplaceOrders])

  // Filtered Customers Calculation
  const filteredCustomers = useMemo(() => {
    return customers.filter(c => {
      if (customerFilter === 'influencer' && c.partner_type !== 'influencer') return false
      if (customerFilter === 'b2b_sampler' && c.partner_type !== 'b2b_sampler') return false
      if (customerFilter === 'retail' && c.partner_type !== 'retail') return false
      if (customerFilter === 'dealer' && !c.is_dealer) return false
      if (customerFilter === 'cart_full') {
        const cartItems = Array.isArray(c.cart) ? c.cart : []
        if (cartItems.length === 0) return false
      }
      if (customerFilter === 'recent_login') {
        if (!c.lastLogin) return false
        const diffHours = (Date.now() - new Date(c.lastLogin).getTime()) / (1000 * 60 * 60)
        if (diffHours > 24) return false
      }

      if (customerSearch.trim()) {
        const q = customerSearch.toLowerCase()
        const matchName = (c.name || '').toLowerCase().includes(q)
        const matchEmail = (c.email || '').toLowerCase().includes(q)
        const matchPhone = (c.phone || '').toLowerCase().includes(q)
        const matchRef = (c.referral_code || '').toLowerCase().includes(q)
        const matchProf = (c.profession || '').toLowerCase().includes(q)
        if (!matchName && !matchEmail && !matchPhone && !matchRef && !matchProf) {
          return false
        }
      }
      return true
    })
  }, [customers, customerFilter, customerSearch])

  const customerCounts = useMemo(() => {
    return {
      all: customers.length,
      influencer: customers.filter(c => c.partner_type === 'influencer').length,
      b2b_sampler: customers.filter(c => c.partner_type === 'b2b_sampler').length,
      retail: customers.filter(c => c.partner_type === 'retail').length,
      dealer: customers.filter(c => c.is_dealer).length,
      cart_full: customers.filter(c => Array.isArray(c.cart) && c.cart.length > 0).length,
    }
  }, [customers])

  // Ödeme durumu açıklaması: PayTR hata mesajı varsa o; ödeme 30 dk'dan uzun süredir
  // bekliyorsa PayTR'dan hiç yanıt gelmemiş demektir (müşteri ödeme ekranını yarıda bırakmış olabilir).
  const getPaymentInfo = (o: Order): { text: string; tone: 'error' | 'warn' } | null => {
    if (o.status === 'awaiting_transfer' && !o.paymentNote) return { text: 'Havale/EFT bekleniyor — ödeme hesaba ulaşınca "Ödeme Alındı" yapın', tone: 'warn' }
    if (o.paymentNote) return { text: o.paymentNote, tone: o.status === 'awaiting_transfer' ? 'warn' : 'error' }
    if (o.status === 'failed') return { text: 'Ödeme başarısız (neden kaydedilmemiş)', tone: 'error' }
    if (o.status === 'pending' && Date.now() - new Date(o.createdAt).getTime() > 30 * 60 * 1000) {
      return { text: 'PayTR yanıtı 30 dakikadan uzun süredir gelmedi — ödeme tamamlanmamış', tone: 'warn' }
    }
    return null
  }

  const getStatusBadge = (status: string) => {
    switch(status) {
      case 'pending':
        return <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-1 rounded-full text-xs font-semibold"><Clock size={12} /> Ödeme Bekliyor</span>
      case 'awaiting_transfer':
        return <span className="inline-flex items-center gap-1 bg-orange-50 text-orange-700 border border-orange-200 px-2.5 py-1 rounded-full text-xs font-semibold"><Landmark size={12} /> Havale Bekliyor</span>
      case 'paid':
        return <span className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-1 rounded-full text-xs font-semibold"><Settings size={12} /> Hazırlanıyor / İşlemde</span>
      case 'shipped':
        return <span className="inline-flex items-center gap-1 bg-purple-50 text-purple-700 border border-purple-200 px-2.5 py-1 rounded-full text-xs font-semibold"><Truck size={12} /> Kargoya Verildi</span>
      case 'delivered':
        return <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-full text-xs font-semibold"><CheckCircle size={12} /> Teslim Edildi</span>
      case 'cancelled':
        return <span className="inline-flex items-center gap-1 bg-rose-50 text-rose-700 border border-rose-200 px-2.5 py-1 rounded-full text-xs font-semibold"><XCircle size={12} /> İptal Edildi</span>
      case 'failed':
        return <span className="inline-flex items-center gap-1 bg-red-50 text-red-700 border border-red-200 px-2.5 py-1 rounded-full text-xs font-semibold"><XCircle size={12} /> Ödeme Başarısız</span>
      default:
        return <span className="bg-gray-100 text-gray-700 px-2.5 py-1 rounded-full text-xs font-semibold">{status}</span>
    }
  }

  // PayTR ödeme durumu rozeti (muhasebe için). PayTR'da aranacak numara = sipariş numarası (merchant_oid).
  const PAYTR_URL = 'https://www.paytr.com/magaza/kullanici-girisi'
  const getPaytrBadge = (o: Order) => {
    if (o.paymentMethod && o.paymentMethod !== 'card') return null
    let label: string, cls: string
    if (['paid', 'shipped', 'delivered'].includes(o.status)) { label = 'PayTR: Ödendi'; cls = 'bg-emerald-50 text-emerald-700 border-emerald-200' }
    else if (o.status === 'failed') { label = 'PayTR: Başarısız'; cls = 'bg-red-50 text-red-700 border-red-200' }
    else if (o.status === 'pending') { label = 'PayTR: Bekliyor'; cls = 'bg-amber-50 text-amber-700 border-amber-200' }
    else return null
    return <span className={`inline-flex items-center border px-2 py-0.5 rounded-full text-[10px] font-semibold ${cls}`}>{label}</span>
  }

  const getPartnerBadge = (partner_type: string) => {
    switch(partner_type) {
      case 'influencer':
        return <span className="inline-flex items-center gap-1 bg-gradient-to-r from-amber-500 to-amber-600 text-white px-2.5 py-0.5 rounded-full text-[11px] font-bold shadow-sm"><Award size={12} /> Influencer Elçi</span>
      case 'b2b_sampler':
        return <span className="inline-flex items-center gap-1 bg-purple-100 text-purple-800 border border-purple-200 px-2.5 py-0.5 rounded-full text-[11px] font-semibold"><Gift size={12} /> B2B Sampler</span>
      default:
        return <span className="bg-gray-100 text-gray-600 px-2.5 py-0.5 rounded-full text-[11px] font-medium">Bireysel Müşteri</span>
    }
  }

  // ===================== GIRIS EKRANI =====================
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 flex items-center justify-center p-6">
        <div className="bg-white rounded-3xl border border-gray-100 shadow-2xl max-w-md w-full p-8 md:p-10 relative overflow-hidden">
          {/* Top Version Indicator */}
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-indigo-600 flex items-center justify-center text-white font-bold text-sm shadow-md">PN</div>
              <span className="font-bold text-gray-900 text-base">PN Parfüm</span>
            </div>
            <button 
              onClick={() => setShowVersionModal(true)} 
              className="inline-flex items-center gap-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-mono font-semibold px-2.5 py-1 rounded-full transition-colors"
            >
              <Info size={12} /> {SYSTEM_VERSION}
            </button>
          </div>

          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold text-gray-900">Yönetici Paneli</h1>
            <p className="text-xs text-gray-500 mt-1">Lütfen devam etmek için oturum açın</p>
          </div>

          {loginError && (
            <div className="mb-6 p-4 rounded-xl bg-red-50 text-red-700 border border-red-200 text-xs flex items-center gap-2">
              <AlertCircle size={16} /> {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1 uppercase tracking-wider">Kullanıcı Adı</label>
              <input 
                type="text" 
                value={username} 
                onChange={e => setUsername(e.target.value)} 
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" 
                placeholder="admin" 
                required 
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1 uppercase tracking-wider">Şifre</label>
              <div className="relative">
                <input 
                  type={showPassword ? 'text' : 'password'} 
                  value={password} 
                  onChange={e => setPassword(e.target.value)} 
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-4 pr-11 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" 
                  placeholder="••••••••" 
                  required 
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1"
                  title={showPassword ? 'Şifreyi Gizle' : 'Şifreyi Göster'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Beni Hatırla */}
            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input 
                  type="checkbox"
                  checked={rememberMe}
                  onChange={e => setRememberMe(e.target.checked)}
                  className="w-4 h-4 text-indigo-600 rounded border-gray-300 focus:ring-indigo-500 cursor-pointer"
                />
                <span className="text-xs text-gray-600 font-medium">Beni Hatırla</span>
              </label>

              <button 
                type="button" 
                onClick={() => setShowVersionModal(true)} 
                className="text-[11px] text-gray-400 hover:text-indigo-600 transition-colors"
              >
                Sürüm Detayları
              </button>
            </div>

            <button 
              type="submit" 
              disabled={loading}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-3 rounded-xl transition-colors mt-2 shadow-lg shadow-indigo-600/20 disabled:opacity-50 flex items-center justify-center gap-2 text-sm"
            >
              {loading ? <RefreshCw className="animate-spin" size={16} /> : null}
              {loading ? 'Giriş Yapılıyor...' : 'Giriş Yap'}
            </button>
          </form>
        </div>

        {/* Versiyon Modalı (Login ekranı için) */}
        {showVersionModal && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-hidden shadow-2xl flex flex-col">
              <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                <div className="flex items-center gap-3">
                  <History className="text-indigo-600" size={22} />
                  <div>
                    <h3 className="font-bold text-gray-900">PN Parfüm Sürüm & Değişiklik Günlüğü</h3>
                    <p className="text-xs text-gray-500">Güncel Sürüm: {SYSTEM_VERSION} (Build {SYSTEM_BUILD_DATE})</p>
                  </div>
                </div>
                <button onClick={() => setShowVersionModal(false)} className="p-2 text-gray-400 hover:text-gray-700 rounded-full">
                  <X size={20} />
                </button>
              </div>

              <div className="p-6 overflow-y-auto space-y-6 flex-1">
                {CHANGELOG.map((rel, idx) => (
                  <div key={idx} className="bg-gray-50/80 rounded-2xl p-5 border border-gray-100 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-gray-900 text-base">{rel.version}</span>
                        <span className="font-mono text-[11px] bg-gray-200 text-gray-700 px-2 py-0.5 rounded font-semibold">{rel.code}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${rel.badgeColor}`}>{rel.type}</span>
                        <span className="text-xs text-gray-400 font-mono">{rel.date}</span>
                      </div>
                    </div>

                    <h4 className="text-sm font-semibold text-gray-800">{rel.title}</h4>

                    <ul className="space-y-1.5 text-xs text-gray-600 list-disc list-inside">
                      {rel.changes.map((c, cIdx) => (
                        <li key={cIdx}>{c}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    )
  }

  // ===================== ANA ADMIN ARAYUZU =====================
  return (
    <div className="min-h-screen bg-gray-50/50 flex">
      {/* Mobilde menü acikken arka planı karartan, tiklaninca kapatan katman */}
      {showMobileSidebar && (
        <div
          className="fixed inset-0 bg-black/40 z-30 md:hidden"
          onClick={() => setShowMobileSidebar(false)}
        />
      )}

      {/* Sol Sidebar — mobilde varsayılan gizli (çekmece), md ve üzerinde her zaman görünür */}
      <div
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-gray-200 p-6 flex flex-col justify-between overflow-y-auto transform transition-transform duration-200 ease-in-out ${showMobileSidebar ? 'translate-x-0' : '-translate-x-full'} md:static md:translate-x-0 md:z-auto`}
      >
        <div>
          <div className="flex items-center justify-between mb-8 px-2">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold tracking-wider text-sm shadow">PN</div>
              <div>
                <span className="font-bold text-gray-900 text-sm block">PN Panel</span>
                <span className="text-[10px] text-gray-400 font-mono">{SYSTEM_VERSION}</span>
              </div>
            </div>

            <button
              onClick={() => setShowVersionModal(true)}
              className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
              title="Sürüm Geçmişi (Changelog)"
            >
              <History size={16} />
            </button>
          </div>

          {/* onClick burada: icindeki herhangi bir sekme butonuna
              tiklaninca (event bubbling ile) mobil cekmece otomatik kapanir. */}
          <nav className="space-y-4" onClick={() => setShowMobileSidebar(false)}>
            {(canSeeTab('orders') || canSeeTab('trendyol') || canSeeTab('reports')) && (
              <div className="space-y-1">
                <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-gray-400">Sipariş &amp; Satış</div>
                {canSeeTab('orders') && (
                  <button
                    onClick={() => setActiveTab('orders')}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl font-medium text-sm transition-colors ${activeTab === 'orders' ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}
                  >
                    <div className="flex items-center gap-3">
                      <Package size={17} /> Sipariş Yönetimi
                    </div>
                    {orderCounts.paid > 0 && (
                      <span className="bg-blue-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">{orderCounts.paid}</span>
                    )}
                  </button>
                )}
                {canSeeTab('trendyol') && (
                  <button
                    onClick={() => setActiveTab('trendyol')}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl font-medium text-sm transition-colors ${activeTab === 'trendyol' ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}
                  >
                    <div className="flex items-center gap-3">
                      <ShoppingBag size={17} /> Pazaryeri
                    </div>
                    {orderCounts.trendyol > 0 && (
                      <span className="bg-orange-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">{orderCounts.trendyol}</span>
                    )}
                  </button>
                )}
                {canSeeTab('reports') && (
                  <button
                    onClick={() => setActiveTab('reports')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl font-medium text-sm transition-colors ${activeTab === 'reports' ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}
                  >
                    <TrendingUp size={17} /> Raporlar
                  </button>
                )}
              </div>
            )}

            {(canSeeTab('customers') || canSeeTab('dealer') || canSeeTab('notifications') || canSeeTab('reviews')) && (
              <div className="space-y-1">
                <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-gray-400">Müşteri &amp; B2B</div>
                {canSeeTab('customers') && (
                  <button
                    onClick={() => setActiveTab('customers')}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl font-medium text-sm transition-colors ${activeTab === 'customers' ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}
                  >
                    <div className="flex items-center gap-3">
                      <Users size={17} /> Müşteriler &amp; Elçiler
                    </div>
                    {customerCounts.influencer > 0 && (
                      <span className="bg-amber-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">{customerCounts.influencer} Elçi</span>
                    )}
                  </button>
                )}
                {canSeeTab('dealer') && (
                  <button
                    onClick={() => setActiveTab('dealer')}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl font-medium text-sm transition-all ${activeTab === 'dealer' ? 'bg-indigo-600 text-white shadow-sm' : 'text-gray-700 hover:bg-indigo-50/70 hover:text-indigo-700'}`}
                  >
                    <div className="flex items-center gap-3">
                      <Tag size={17} /> Bayi Yönetimi
                    </div>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${activeTab === 'dealer' ? 'bg-white/20 text-white' : 'bg-indigo-100 text-indigo-700'}`}>B2B</span>
                  </button>
                )}
                {canSeeTab('notifications') && (
                  <button
                    onClick={() => setActiveTab('notifications')}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl font-medium text-sm transition-colors ${activeTab === 'notifications' ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}
                  >
                    <div className="flex items-center gap-3">
                      <Bell size={17} /> Bildirim &amp; SMS
                    </div>
                    <span className="bg-emerald-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">Otomatik</span>
                  </button>
                )}
                {canSeeTab('reviews') && (
                  <button
                    onClick={() => { setActiveTab('reviews'); fetchData('/api/admin/reviews', setReviews) }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl font-medium text-sm transition-colors ${activeTab === 'reviews' ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}
                  >
                    <div className="flex items-center gap-3">
                      <MessageSquare size={17} /> Yorumlar &amp; UGC
                    </div>
                    {reviews.filter(r => !r.isApproved).length > 0 && (
                      <span className="bg-rose-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                        {reviews.filter(r => !r.isApproved).length} Yeni
                      </span>
                    )}
                  </button>
                )}
              </div>
            )}

            {(canSeeTab('cost-calc') || canSeeTab('growth-sim') || canSeeTab('scenarios') || canSeeTab('coupons') || canSeeTab('bank-accounts')) && (
              <div className="space-y-1">
                <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-gray-400">Finans &amp; Maliyet</div>
                {canSeeTab('cost-calc') && (
                  <button
                    onClick={() => setActiveTab('cost-calc')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl font-medium text-sm transition-colors ${activeTab === 'cost-calc' ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}
                  >
                    <Percent size={17} /> Maliyet &amp; Fason
                  </button>
                )}
                {canSeeTab('growth-sim') && (
                  <button
                    onClick={() => setActiveTab('growth-sim')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl font-medium text-sm transition-colors ${activeTab === 'growth-sim' ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}
                  >
                    <Calculator size={17} /> Kârlılık Simülatörü
                  </button>
                )}
                {canSeeTab('scenarios') && (
                  <button
                    onClick={() => setActiveTab('scenarios')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl font-medium text-sm transition-colors ${activeTab === 'scenarios' ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}
                  >
                    <Settings size={17} /> Senaryo Kuralları
                  </button>
                )}
                {canSeeTab('coupons') && (
                  <button
                    onClick={() => setActiveTab('coupons')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl font-medium text-sm transition-colors ${activeTab === 'coupons' ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}
                  >
                    <Tag size={17} /> Kuponlar
                  </button>
                )}
                {canSeeTab('bank-accounts') && (
                  <button
                    onClick={() => setActiveTab('bank-accounts')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl font-medium text-sm transition-colors ${activeTab === 'bank-accounts' ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}
                  >
                    <Landmark size={17} /> Banka Hesapları
                  </button>
                )}
              </div>
            )}

            {(canSeeTab('products') || canSeeTab('ai') || canSeeTab('brand-advisor')) && (
              <div className="space-y-1">
                <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-gray-400">Katalog &amp; Yapay Zeka</div>
                {canSeeTab('products') && (
                  <button
                    onClick={() => setActiveTab('products')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl font-medium text-sm transition-colors ${activeTab === 'products' ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}
                  >
                    <UploadCloud size={17} /> Toplu Fiyat &amp; Ürün
                  </button>
                )}
                {canSeeTab('ai') && (
                  <button
                    onClick={() => setActiveTab('ai')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl font-medium text-sm transition-colors ${activeTab === 'ai' ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}
                  >
                    <Sparkles size={17} /> Yapay Zeka (AI)
                  </button>
                )}
                {canSeeTab('brand-advisor') && (
                  <button
                    onClick={() => setActiveTab('brand-advisor')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl font-medium text-sm transition-colors ${activeTab === 'brand-advisor' ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}
                  >
                    <ShieldCheck size={17} /> Marka Danışmanı
                  </button>
                )}
              </div>
            )}

            {(canSeeTab('integrations') || canSeeTab('api') || canSeeTab('users')) && (
              <div className="space-y-1">
                <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-gray-400">Sistem &amp; Bağlantılar</div>
                {canSeeTab('integrations') && (
                  <button
                    onClick={() => setActiveTab('integrations')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl font-medium text-sm transition-colors ${activeTab === 'integrations' ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}
                  >
                    <Server size={17} /> Entegrasyonlar
                  </button>
                )}
                {canSeeTab('api') && (
                  <button
                    onClick={() => setActiveTab('api')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl font-medium text-sm transition-colors ${activeTab === 'api' ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}
                  >
                    <Server size={17} /> Pazaryeri &amp; Bayi API
                  </button>
                )}
                {canSeeTab('users') && (
                  <button
                    onClick={() => setActiveTab('users')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl font-medium text-sm transition-colors ${activeTab === 'users' ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}
                  >
                    <Lock size={17} /> Kullanıcılar &amp; Yetkiler
                  </button>
                )}
              </div>
            )}
          </nav>
        </div>

        <div className="pt-4 border-t border-gray-100 space-y-2">
          {/* Admin Güvenlik & Şifre Yönetimi Butonu */}
          <button 
            onClick={() => setShowPasswordModal(true)}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-gray-700 bg-gray-50 hover:bg-gray-100 rounded-xl transition-colors font-medium border border-gray-200"
          >
            <Key size={14} className="text-indigo-600" /> Şifre & Güvenlik
          </button>

          <div className="flex items-center justify-between text-xs text-gray-400 px-1 pt-1">
            <button onClick={() => setShowVersionModal(true)} className="hover:text-indigo-600 font-mono transition-colors">
              {SYSTEM_VERSION}
            </button>
            <button onClick={handleLogout} className="hover:text-red-600 font-medium transition-colors">
              Çıkış Yap
            </button>
          </div>
        </div>
      </div>

      {/* Sağ Ana İçerik — md ve üzerinde sidebar "static" (flex akışında kendi 256px'ini alır),
          bu yüzden ayrıca sol boşluk (ml-64) verilmez; mobilde sidebar çekmece, içerik tam genişlik */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-gray-200 px-4 md:px-8 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 md:gap-4 min-w-0">
            {/* Hamburger — sadece mobilde görünür, sidebar çekmecesini açar */}
            <button
              onClick={() => setShowMobileSidebar(true)}
              className="md:hidden p-2 -ml-2 text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors flex-shrink-0"
              title="Menü"
            >
              <Menu size={20} />
            </button>
            <h1 className="font-semibold text-gray-900 text-sm md:text-lg truncate">
              {activeTab === 'orders' && 'Sipariş Yönetimi & Lojistik'}
              {activeTab === 'customers' && 'Müşteriler, Elçiler & Cüzdan Yönetimi'}
              {activeTab === 'dealer' && 'Bayi Yönetimi (Sınıflar, Kargo, Kampanyalar & Maliyet)'}
              {activeTab === 'notifications' && 'Bildirim & SMS Merkezi'}
              {activeTab === 'scenarios' && 'Senaryo Kuralları'}
              {activeTab === 'growth-sim' && 'Kârlılık Simülatörü'}
              {activeTab === 'cost-calc' && 'Maliyet Hesaplama'}
              {activeTab === 'coupons' && 'Kupon Yönetimi'}
              {activeTab === 'integrations' && 'SMS & E-posta Entegrasyonları'}
              {activeTab === 'bank-accounts' && 'Banka Hesapları (Havale / EFT)'}
              {activeTab === 'trendyol' && 'Pazaryeri Siparişleri'}
              {activeTab === 'products' && 'Toplu Fiyat & Excel Ürün Yönetimi'}
              {activeTab === 'reviews' && 'Müşteri Yorumları & UGC Değerlendirmeleri'}
              {activeTab === 'ai' && 'Nöropazarlama & Yapay Zeka'}
              {activeTab === 'reports' && 'Performans Raporları'}
              {activeTab === 'api' && 'Pazaryeri & Bayi Entegrasyonları'}
              {activeTab === 'brand-advisor' && 'Marka Danışmanı (Bilimsel & Mevzuat)'}
              {activeTab === 'users' && 'Kullanıcılar & Yetkilendirme'}
            </h1>

            {/* Versiyon Rozeti */}
            <button 
              onClick={() => setShowVersionModal(true)} 
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-xs font-mono font-medium transition-colors"
              title="Değişiklik Günlüğü (Changelog)"
            >
              <Info size={12} /> {SYSTEM_VERSION}
            </button>
          </div>
          
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setShowPasswordModal(true)}
              className="p-2 text-gray-500 hover:text-indigo-600 bg-gray-50 hover:bg-indigo-50 rounded-lg transition-colors border border-gray-200 flex items-center gap-1.5 text-xs font-medium"
              title="Şifre Değiştir"
            >
              <Key size={14} /> <span className="hidden sm:inline">Şifre Değiştir</span>
            </button>

            <button 
              onClick={() => {
                if (activeTab === 'orders') {
                  fetchData('/api/admin/orders', setOrders)
                  fetchTrendyolAllOrders()
                }
                else if (activeTab === 'customers') fetchData('/api/admin/customers', setCustomers)
    else if (activeTab === 'dealer') fetchData('/api/admin/products', setProducts)
                else if (activeTab === 'scenarios' || activeTab === 'growth-sim') fetchData('/api/admin/scenarios', setRules)
                else if (activeTab === 'reports') fetchData('/api/admin/reports', setReports)
                else if (activeTab === 'reviews') fetchData('/api/admin/reviews', setReviews)
                else if (activeTab === 'coupons') fetchData('/api/admin/coupons', setCoupons)
                else if (activeTab === 'integrations') fetchIntegrationSettings()
              }}
              disabled={loading} 
              className="p-2 text-gray-500 hover:text-gray-700 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors border border-gray-200"
              title="Yenile"
            >
              <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>
        </header>

        <main className="p-4 md:p-8 flex-1 overflow-y-auto min-w-0">
          {message && (
            <div className={`mb-6 p-4 rounded-xl text-sm flex items-center gap-3 border ${message.type === 'success' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-rose-50 text-rose-800 border-rose-200'}`}>
              <AlertCircle size={18} /> {message.text}
            </div>
          )}

          {loading && !rules.length && !orders.length && !customers.length ? (
            <div className="h-64 flex items-center justify-center text-gray-400">
              <RefreshCw className="animate-spin mr-2" size={20} /> Yükleniyor...
            </div>
          ) : (
            <>
              {/* ===================== SIPARIS YONETIMI ===================== */}
              {activeTab === 'orders' && (
                <OrdersTab
                  orderSearch={orderSearch}
                  setOrderSearch={setOrderSearch}
                  showMarketplaceInOrders={showMarketplaceInOrders}
                  setShowMarketplaceInOrders={setShowMarketplaceInOrders}
                  marketplaceShippingFilter={marketplaceShippingFilter}
                  setMarketplaceShippingFilter={setMarketplaceShippingFilter}
                  syncingTrendyolOrders={syncingTrendyolOrders}
                  onSyncTrendyolFromOrders={handleSyncTrendyolFromOrders}
                  paytrUrl={PAYTR_URL}
                  filteredOrders={filteredOrders}
                  orderCounts={orderCounts}
                  orderStatusFilter={orderStatusFilter}
                  setOrderStatusFilter={setOrderStatusFilter}
                  trendyolBusyId={trendyolBusyId}
                  savingId={savingId}
                  getStatusBadge={getStatusBadge}
                  getPaytrBadge={getPaytrBadge}
                  getPaymentInfo={getPaymentInfo}
                  onTrendyolProcess={handleTrendyolProcess}
                  onTrendyolPdf={handleTrendyolPdf}
                  onTrendyolInvoice={handleTrendyolInvoice}
                  onSetLabelPickerTarget={setLabelPickerTarget}
                  onSelectTrendyolOrder={setSelectedTrendyolOrder}
                  onUpdateOrderStatus={handleUpdateOrderStatus}
                  onOpenShippingModal={(o) => {
                    setShippingModalOrder(o)
                    setCargoCompanyInput(o.cargoCompany || 'Yurtiçi Kargo')
                    setTrackingCodeInput(o.trackingCode || '')
                  }}
                  onSelectOrder={setSelectedOrder}
                  onOpenWebLabelPicker={openWebLabelPicker}
                  onOpenHepsijetLabel={openHepsijetLabel}
                  onDeleteOrder={handleDeleteOrder}
                  adminFetch={adminFetch}
                  showMsg={showMsg}
                />
              )}

              {/* ===================== MUSTERILER & ELCILER ===================== */}
              {activeTab === 'customers' && (
                <CustomersTab
                  customers={customers}
                  filteredCustomers={filteredCustomers}
                  customerCounts={customerCounts}
                  customerSearch={customerSearch}
                  setCustomerSearch={setCustomerSearch}
                  customerFilter={customerFilter}
                  setCustomerFilter={setCustomerFilter}
                  savingId={savingId}
                  getPartnerBadge={getPartnerBadge}
                  onToggleDealer={handleToggleDealer}
                  onChangeDealerTier={handleChangeDealerTier}
                  onOpenCustomerDetail={handleOpenCustomerDetail}
                />
              )}

              {/* ===================== BAYI YONETIMI ===================== */}
              {activeTab === 'dealer' && (
                <DealerPricesTab
                  products={products}
                  adminFetch={adminFetch}
                  showMsg={showMsg}
                  onDealerPriceSaved={(sku, dealerPrice) =>
                    setProducts((prev: any[]) => prev.map((p: any) => p.sku === sku ? { ...p, dealer_price: dealerPrice } : p))
                  }
                />
              )}

              {/* ===================== BILDIRIM & SMS YONETIMI ===================== */}
              {activeTab === 'notifications' && (
                <NotificationsTab
                  notifications={notifications}
                  notifFilter={notifFilter}
                  setNotifFilter={setNotifFilter}
                  customSmsPhone={customSmsPhone}
                  setCustomSmsPhone={setCustomSmsPhone}
                  customSmsMessage={customSmsMessage}
                  setCustomSmsMessage={setCustomSmsMessage}
                  customSmsSending={customSmsSending}
                  onSendCustomSms={handleSendCustomSms}
                />
              )}

              {/* ===================== SENARYO KURALLARI ===================== */}
              {activeTab === 'scenarios' && (
                <div className="space-y-4">
                  <div className="bg-blue-50 border border-blue-100 text-blue-800 rounded-xl p-4 text-sm">
                    <h3 className="font-semibold mb-1">Senaryo Kuralları Hakkında</h3>
                    <p>Bu bölümden sistem genelinde kullanılan dinamik kuralları (kargo alt limiti, kampanya tutarları vb.) yönetebilirsiniz. Değişiklikler anında tüm sisteme yansıyacaktır.</p>
                  </div>
                  <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead><tr className="bg-gray-50 border-b text-gray-500 text-sm"><th className="px-6 py-4 font-medium">Anahtar</th><th className="px-6 py-4 font-medium">Açıklama</th><th className="px-6 py-4 font-medium">Değer</th><th className="px-6 py-4">İşlem</th></tr></thead>
                      <tbody className="divide-y divide-gray-100">
                        {rules.map(rule => (
                          <tr key={rule.id}>
                            <td className="px-6 py-5"><span className="bg-gray-100 px-3 py-1 rounded-md text-sm font-mono border">{rule.rule_key}</span></td>
                            <td className="px-6 py-5 text-sm text-gray-600">{rule.description || 'Açıklama bulunmuyor'}</td>
                            <td className="px-6 py-5"><input type="number" value={rule.rule_value} onChange={(e) => setRules(rules.map(r => r.id === rule.id ? { ...r, rule_value: parseFloat(e.target.value) || 0 } : r))} className="border rounded-lg px-4 py-2 focus:ring-2 focus:ring-indigo-500" /></td>
                            <td className="px-6 py-5"><button onClick={() => handleUpdateRule(rule.rule_key, rule.rule_value)} className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm">Kaydet</button></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    </div>
                  </div>
                </div>
              )}

              {/* ===================== KÂRLILIK SİMÜLATÖRÜ ===================== */}
              {activeTab === 'growth-sim' && (
                <ProfitSimulatorTab
                  adminFetch={adminFetch}
                  showMsg={showMsg}
                  rules={rules}
                  setRules={setRules}
                  onSaveRule={handleUpdateRule}
                />
              )}

              {/* ===================== KUPONLAR ===================== */}
              {activeTab === 'coupons' && (
                <CouponsTab
                  coupons={coupons}
                  onOpenCreate={() => setShowCouponModal(true)}
                  onToggleCoupon={handleToggleCoupon}
                  onDeleteCoupon={handleDeleteCoupon}
                />
              )}

              {/* ===================== BANKA HESAPLARI (HAVALE / EFT) ===================== */}
              {activeTab === 'trendyol' && <TrendyolOrdersTab adminFetch={adminFetch} showMsg={showMsg} />}

              {activeTab === 'bank-accounts' && (
                <div className="max-w-3xl">
                  <BankAccountsTab adminFetch={adminFetch} showMsg={showMsg} />
                </div>
              )}

              {/* ===================== ENTEGRASYONLAR (SMS / E-POSTA) ===================== */}
              {activeTab === 'integrations' && (
                <IntegrationsTab
                  integrationForm={integrationForm}
                  setIntegrationForm={setIntegrationForm}
                  integrationSettings={integrationSettings}
                  savingId={savingId}
                  onSubmit={handleSaveIntegrationSettings}
                  adminFetch={adminFetch}
                  showMsg={showMsg}
                />
              )}

              {/* ===================== YAPAY ZEKA ===================== */}
              {activeTab === 'ai' && aiConfig && (
                <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
                  <div className="space-y-6">
                    <div><label className="block text-sm font-semibold mb-2">Sistem Komutu</label><textarea rows={10} value={aiConfig.system_prompt} onChange={e => setAiConfig({...aiConfig, system_prompt: e.target.value})} className="w-full bg-gray-50 border rounded-lg p-4 font-mono text-sm" /></div>
                    <div><label className="block text-sm font-semibold mb-2">Aktif Kampanya</label><textarea rows={3} value={aiConfig.active_campaign || ''} onChange={e => setAiConfig({...aiConfig, active_campaign: e.target.value})} className="w-full border rounded-lg p-4 text-sm" /></div>
                    <button onClick={handleUpdateAiConfig} className="bg-indigo-600 text-white px-6 py-3 rounded-lg font-medium">Yapay Zeka Ayarlarını Kaydet</button>
                  </div>
                </div>
              )}

              {/* ===================== RAPORLAR ===================== */}
              {activeTab === 'reports' && reports && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-white p-8 rounded-2xl border border-gray-200 shadow-sm">
                    <h3 className="text-gray-500 font-medium mb-2">Toplam Ciro</h3>
                    <p className="text-4xl font-bold text-gray-900">{reports.totalRevenue.toLocaleString('tr-TR')} TL</p>
                  </div>
                  <div className="bg-white p-8 rounded-2xl border border-gray-200 shadow-sm">
                    <h3 className="text-gray-500 font-medium mb-2">Toplam Sipariş</h3>
                    <p className="text-4xl font-bold text-gray-900">{reports.totalOrders}</p>
                  </div>
                  <div className="bg-white p-8 rounded-2xl border border-gray-200 shadow-sm">
                    <h3 className="text-gray-500 font-medium mb-2">Toplam Müşteri</h3>
                    <p className="text-4xl font-bold text-gray-900">{reports.totalCustomers}</p>
                  </div>
                  <div className="bg-white p-8 rounded-2xl border border-gray-200 shadow-sm">
                    <h3 className="text-gray-500 font-medium mb-2">Yapay Zeka Satış Oranı</h3>
                    <p className="text-4xl font-bold text-indigo-600">%{reports.aiAssistedPercentage}</p>
                  </div>
                </div>
              )}

              {/* ===================== PAZARYERI & BAYI API ===================== */}
              {activeTab === 'api' && (
                <ApiStoresTab
                  stores={stores}
                  newStore={newStore}
                  setNewStore={setNewStore}
                  savingId={savingId}
                  onAddStore={handleAddStore}
                  adminFetch={adminFetch}
                  showMsg={showMsg}
                />
              )}

              {/* ===================== URUN & STOK YONETIMI ===================== */}
              {activeTab === 'products' && (
                <ProductsTab
                  productSubTab={productSubTab}
                  setProductSubTab={setProductSubTab}
                  products={products}
                  setProducts={setProducts}
                  filteredProducts={filteredProducts}
                  productSearch={productSearch}
                  setProductSearch={setProductSearch}
                  productGenderFilter={productGenderFilter}
                  setProductGenderFilter={setProductGenderFilter}
                  productStatusFilter={productStatusFilter}
                  setProductStatusFilter={setProductStatusFilter}
                  showcaseSearch={showcaseSearch}
                  setShowcaseSearch={setShowcaseSearch}
                  bulkPriceData={bulkPriceData}
                  setBulkPriceData={setBulkPriceData}
                  importProgress={importProgress}
                  savingId={savingId}
                  onOpenCreateProduct={handleOpenCreateProduct}
                  onOpenEditProduct={handleOpenEditProduct}
                  onToggleProductStatus={handleToggleProductStatus}
                  onDeleteProduct={handleDeleteProduct}
                  onToggleShowcase={handleToggleShowcase}
                  onBulkPriceUpdate={handleBulkPriceUpdate}
                  onFileUpload={handleFileUpload}
                  onRefreshProducts={() => fetchData('/api/admin/products', setProducts)}
                  adminFetch={adminFetch}
                  showMsg={showMsg}
                />
              )}

              {/* ===================== MALİYET HESAPLAMA ===================== */}
              {activeTab === 'cost-calc' && (
                <CostCalculatorTab adminFetch={adminFetch} showMsg={showMsg} />
              )}

              {/* ===================== KULLANICILAR & YETKİLENDİRME ===================== */}
              {activeTab === 'users' && (
                <AdminUsersTab
                  adminFetch={adminFetch}
                  showMsg={showMsg}
                  currentUserId={adminUser?.id}
                  onPermissionsChanged={refreshMe}
                />
              )}

              {/* ===================== MARKA DANIŞMANI (BİLİMSEL & MEVZUAT) ===================== */}
              {activeTab === 'brand-advisor' && (
                <BrandAdvisorTab adminFetch={adminFetch} showMsg={showMsg} products={products} />
              )}

              {/* ===================== YORUMLAR & UGC YÖNETİMİ ===================== */}
              {activeTab === 'reviews' && (
                <ReviewsTab
                  reviews={reviews}
                  reviewFilter={reviewFilter}
                  setReviewFilter={setReviewFilter}
                  loading={loading}
                  onRefresh={() => fetchData('/api/admin/reviews', setReviews)}
                  onToggleApproval={handleToggleReviewApproval}
                  onDelete={handleDeleteReview}
                />
              )}
            </>
          )}
        </main>
      </div>

      {showPasswordModal && (
        <PasswordModal
          currentPassInput={currentPassInput}
          setCurrentPassInput={setCurrentPassInput}
          showCurrentPass={showCurrentPass}
          setShowCurrentPass={setShowCurrentPass}
          newUsernameInput={newUsernameInput}
          setNewUsernameInput={setNewUsernameInput}
          newPassInput={newPassInput}
          setNewPassInput={setNewPassInput}
          showNewPass={showNewPass}
          setShowNewPass={setShowNewPass}
          newPassConfirm={newPassConfirm}
          setNewPassConfirm={setNewPassConfirm}
          savingId={savingId}
          onClose={() => setShowPasswordModal(false)}
          onSubmit={handleChangePassword}
        />
      )}

      {showCouponModal && (
        <CouponModal
          newCoupon={newCoupon}
          setNewCoupon={setNewCoupon}
          savingId={savingId}
          onClose={() => setShowCouponModal(false)}
          onSubmit={handleCreateCoupon}
        />
      )}

      {showVersionModal && (
        <VersionModal
          systemVersion={SYSTEM_VERSION}
          buildDate={SYSTEM_BUILD_DATE}
          changelog={CHANGELOG}
          onClose={() => setShowVersionModal(false)}
        />
      )}

      {labelPickerTarget && (
        <LabelPickerModal
          target={labelPickerTarget}
          onClose={() => setLabelPickerTarget(null)}
        />
      )}

      {selectedTrendyolOrder && (
        <TrendyolOrderModal
          order={selectedTrendyolOrder}
          trendyolBusyId={trendyolBusyId}
          onClose={() => setSelectedTrendyolOrder(null)}
          onPrintLabel={setLabelPickerTarget}
          onDownloadPdf={handleTrendyolPdf}
          onCreateInvoice={handleTrendyolInvoice}
        />
      )}

      {selectedOrder && (
        <OrderDetailModal
          order={selectedOrder}
          paytrUrl={PAYTR_URL}
          copiedAddr={copiedAddr}
          savingId={savingId}
          getStatusBadge={getStatusBadge}
          getPaytrBadge={getPaytrBadge}
          getPaymentInfo={getPaymentInfo}
          adminFetch={adminFetch}
          showMsg={showMsg}
          onClose={() => setSelectedOrder(null)}
          onCopyAddress={(addr) => {
            navigator.clipboard.writeText(addr)
            setCopiedAddr(true)
            setTimeout(() => setCopiedAddr(false), 2000)
          }}
          onParasutResult={(id, patch) => {
            setOrders(prev => prev.map(o => (o.id === id ? { ...o, ...patch } : o)))
            setSelectedOrder(prev => (prev && prev.id === id ? { ...prev, ...patch } : prev))
          }}
          onUpdateStatus={handleUpdateOrderStatus}
          onOpenShippingModal={(o) => {
            setShippingModalOrder(o)
            setCargoCompanyInput(o.cargoCompany || 'Yurtiçi Kargo')
            setTrackingCodeInput(o.trackingCode || '')
          }}
          onOpenHepsijet={openHepsijet}
          onOpenHepsijetLabel={openHepsijetLabel}
          onCheckHepsijetStatus={checkHepsijetStatus}
          onCancelHepsijet={cancelHepsijet}
        />
      )}

      {selectedCustomer && (
        <CustomerDetailModal
          customer={selectedCustomer}
          activeTab={customerModalTab}
          setActiveTab={setCustomerModalTab}
          editCustomerData={editCustomerData}
          setEditCustomerData={setEditCustomerData}
          copiedAddr={copiedAddr}
          savingId={savingId}
          getPartnerBadge={getPartnerBadge}
          getStatusBadge={getStatusBadge}
          onClose={() => setSelectedCustomer(null)}
          onCopyAddress={(addr) => {
            navigator.clipboard.writeText(addr)
            setCopiedAddr(true)
            setTimeout(() => setCopiedAddr(false), 2000)
          }}
          onUpdateCustomer={handleUpdateCustomer}
        />
      )}

      {hepsijetOrder && (
        <HepsijetModal
          order={hepsijetOrder}
          hjCity={hjCity}
          setHjCity={setHjCity}
          hjDistrict={hjDistrict}
          setHjDistrict={setHjDistrict}
          hjBusy={hjBusy}
          onClose={() => setHepsijetOrder(null)}
          onSend={sendToHepsijet}
        />
      )}

      {shippingModalOrder && (
        <ShippingModal
          order={shippingModalOrder}
          cargoCompanies={CARGO_COMPANIES}
          cargoCompanyInput={cargoCompanyInput}
          setCargoCompanyInput={setCargoCompanyInput}
          trackingCodeInput={trackingCodeInput}
          setTrackingCodeInput={setTrackingCodeInput}
          savingId={savingId}
          onClose={() => setShippingModalOrder(null)}
          onSubmit={(orderId, company, code) => handleUpdateOrderStatus(orderId, 'shipped', company, code)}
        />
      )}

      {showProductModal && (
        <ProductModal
          mode={productModalMode}
          productForm={productForm}
          setProductForm={setProductForm}
          savingId={savingId}
          onClose={() => setShowProductModal(false)}
          onSubmit={handleSaveProduct}
        />
      )}
      <AdminConfirmHost />
    </div>
  )
}
