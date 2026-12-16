'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Sparkles, ShoppingBag, Bot, ShoppingCart, Check, Wand2, ExternalLink } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useCart } from '@/contexts/CartContext'
import { useDealer } from '@/contexts/DealerContext'
import { BOTTLE_OPTIONS, DEFAULT_BOTTLE_CODE, toSecureImageUrl } from '@/lib/bottleOptions'
import { EXTRAIT_SURCHARGE } from '@/lib/pricingConstants'
import { useT, useMoney } from '@/lib/i18n'

interface ProductActionsProps {
  sku: string
  name: string
  price: number
  trendyolUrl?: string | null
  isOutOfStock: boolean
  gender?: string
  // Hazır, sabit hacimli koleksiyon (Intense/Luxury): özelleştirme paneli hiç gösterilmez.
  fixedVolume?: string
}

type Concentration = 'edp' | 'extrait'

const CUSTOMIZE_ENABLED = false

export default function ProductActions({ sku, name, price, trendyolUrl, isOutOfStock, fixedVolume }: ProductActionsProps) {
  const router = useRouter()
  const t = useT()
  const money = useMoney()
  const { addToCart, setIsCartOpen } = useCart()
  const { isDealer, dealerPrices } = useDealer()
  const dealerPrice = isDealer ? dealerPrices[sku] : undefined
  const [showIntent, setShowIntent] = useState(false)
  const [showCustomize, setShowCustomize] = useState(false)

  const [concentration, setConcentration] = useState<Concentration>('edp')
  const [bottleCode, setBottleCode] = useState(DEFAULT_BOTTLE_CODE)

  useEffect(() => {
    // 12 saniye sonra limbik sistemi uyaran hafif renk değişimi (Karar hızlandırıcı)
    const intentTimer = setTimeout(() => {
      setShowIntent(true)
    }, 12000)

    return () => {
      clearTimeout(intentTimer)
    }
  }, [])

  const handleAddToCart = () => {
    if (isOutOfStock) return
    addToCart({
      sku,
      name,
      price,
      quantity: 1
    })
  }

  const selectedBottle = BOTTLE_OPTIONS.find(b => b.code === bottleCode) || BOTTLE_OPTIONS[0]

  // Canlı fiyat hesabı: esans fiyatı + Extrait farkı + seçilen şişenin tam
  // fiyatı (kutu dahil — hangi şişe seçilirse seçilsin tam fiyatı eklenir,
  // kaynak: Excel "sise" sayfası).
  const computeCustomPrice = () => {
    const p = price + (concentration === 'extrait' ? EXTRAIT_SURCHARGE : 0)
    return p + selectedBottle.price
  }

  const customPrice = computeCustomPrice()
  const canMix = concentration === 'extrait'

  const handleAddCustomToCart = () => {
    if (isOutOfStock) return
    const configSku = `${sku}-${concentration.toUpperCase()}-${selectedBottle.code}`
    const configLabel = `${concentration === 'extrait' ? 'Extrait' : 'EDP'}, ${selectedBottle.label} ${selectedBottle.volumeMl}ml`

    addToCart({
      sku: configSku,
      name: `${name} (${configLabel})`,
      price: customPrice,
      quantity: 1,
      size: `${selectedBottle.volumeMl}ml`,
      imageUrl: toSecureImageUrl(selectedBottle.imageUrl)
    })

    setIsCartOpen(true)
  }

  const handleMix = () => {
    if (!canMix) return
    router.push(`/mix/engine?base=${encodeURIComponent(sku)}`)
  }

  return (
    <>
      {dealerPrice != null && (
        <div className="mb-4 flex flex-col gap-1.5 px-4 py-3 rounded-2xl border border-accent-gold/40 bg-accent-gold/10">
          <div className="flex items-center justify-between text-xs text-foreground/60">
            <span>{t('Ürün Fiyatı', 'Product Price', 'سعر المنتج', "Çmimi i produktit")}</span>
            <span className="line-through font-medium">{money(price)}</span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-bold uppercase tracking-widest text-accent-gold">{t('Size Özel Fiyat', 'Special Price for You', 'سعر خاص لك', "Çmim i veçantë për ju")}</span>
            <span className="text-2xl font-light text-foreground">{money(dealerPrice)}</span>
          </div>
        </div>
      )}
      <div className="flex flex-col sm:flex-row gap-4 relative mb-4">
        {!isOutOfStock ? (
          <button
            onClick={handleAddToCart}
            className={`flex-1 flex items-center justify-center gap-3 px-8 py-4 font-medium uppercase tracking-widest text-sm rounded-full transition-all duration-1000 ease-in-out ${
              showIntent
                ? 'bg-accent-gold text-background shadow-[0_0_15px_rgba(212,175,55,0.3)] scale-[1.02]'
                : 'bg-foreground text-background hover:bg-accent-gold/80'
            }`}
          >
            <ShoppingCart size={16} />
            {t('Sepete Ekle', 'Add to Cart', 'أضف إلى السلة', "Shto në shportë")}
          </button>
        ) : (
          <button disabled className="flex-1 flex items-center justify-center gap-3 px-8 py-4 bg-foreground/5 text-foreground/50 font-medium uppercase tracking-widest text-sm rounded-full cursor-not-allowed border border-foreground/10">
            {t('Tükendi', 'Out of Stock', 'نفد من المخزون', "E shitur")}
          </button>
        )}
      </div>

      {/* Trendyol'dan Satın Al — sadece bu ürün için Trendyol linki tanımlıysa (
          MarketplaceListing.platform === 'trendyol') görünür */}
      {trendyolUrl && (
        <a
          href={trendyolUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => {
            // Yeni sekmede açıldığı için bu sayfadan ayrılmıyoruz, tıklamayı
            // kaydetmek için engelleyici olmayan bir istek yeterli.
            fetch(`/api/products/${encodeURIComponent(sku)}/view`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ type: 'trendyol_click' }),
              keepalive: true,
            }).catch(() => {})
          }}
          className="flex items-center justify-center gap-2 px-6 py-3 mb-6 rounded-full border border-[#f27a1a] text-[#f27a1a] text-sm font-medium uppercase tracking-widest hover:bg-[#f27a1a] hover:text-white transition-colors"
        >
          <ExternalLink size={16} />
          {t("Trendyol'dan Satın Al", 'Buy on Trendyol (Turkey)', 'اشترِ من Trendyol (تركيا)', "Bli në Trendyol (Turqi)")}
        </a>
      )}

      {/* Benim İçin Özelleştir — şimdilik KAPALI (geri açmak için CUSTOMIZE_ENABLED'ı true yapın) */}
      {CUSTOMIZE_ENABLED && !fixedVolume && !isOutOfStock && (
        <div className="text-center sm:text-left mt-6">
          <div className="inline-block">
            <div 
              className="relative inline-flex p-[2px] rounded-full overflow-hidden mb-3 cursor-pointer group shadow-sm hover:shadow-md transition-shadow" 
              onClick={() => setShowCustomize(v => !v)}
            >
              <div className="absolute inset-0 bg-[conic-gradient(from_0deg,transparent_40%,#D4AF37_100%)] animate-[spin_3s_linear_infinite]"></div>
              <div className="relative flex items-center gap-2 px-5 py-2.5 bg-background rounded-full text-sm text-foreground group-hover:text-accent-gold transition-colors font-medium tracking-wide">
                <Sparkles size={16} className="text-accent-gold" />
                Benim İçin Özelleştir
              </div>
            </div>
            <p className="text-xs md:text-sm text-foreground/50 leading-relaxed max-w-sm mx-auto sm:mx-0 sm:ml-2">
              Daha fazla yoğunlaştırabilir veya sevdiğiniz başka bir koku ile MİX edebilir, şişe ebatını değiştirebilirsiniz.
            </p>
          </div>

          <AnimatePresence>
            {showCustomize && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="mt-4 md:mt-6 p-4 md:p-6 bg-foreground/5 border border-foreground/10 rounded-2xl space-y-5 md:space-y-6">

                  {/* Konsantrasyon */}
                  <div>
                    <h4 className="text-xs md:text-sm font-bold uppercase tracking-widest text-foreground/50 mb-3">Konsantrasyon</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 md:gap-3">
                      <button
                        onClick={() => setConcentration('edp')}
                        className={`flex items-center justify-between p-3 md:px-4 md:py-3 rounded-xl border text-sm md:text-base transition-colors ${concentration === 'edp' ? 'border-accent-gold bg-accent-gold/10 text-foreground' : 'border-foreground/10 text-foreground/60 hover:border-foreground/30'}`}
                      >
                        EDP (Standart)
                        {concentration === 'edp' && <Check size={14} className="text-accent-gold" />}
                      </button>
                      <button
                        onClick={() => setConcentration('extrait')}
                        className={`flex items-center justify-between p-3 md:px-4 md:py-3 rounded-xl border text-sm md:text-base transition-colors ${concentration === 'extrait' ? 'border-accent-gold bg-accent-gold/10 text-foreground' : 'border-foreground/10 text-foreground/60 hover:border-foreground/30'}`}
                      >
                        Esans (Extrait) +{money(EXTRAIT_SURCHARGE)}
                        {concentration === 'extrait' && <Check size={14} className="text-accent-gold" />}
                      </button>
                    </div>
                  </div>

                  {/* Şişe Seçimi (kutu dahil) */}
                  <div>
                    <h4 className="text-xs md:text-sm font-bold uppercase tracking-widest text-foreground/50 mb-3">Şişe Seçimi (Kutu Dahil)</h4>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 md:gap-3">
                      {BOTTLE_OPTIONS.map(b => (
                        <button
                          key={b.code}
                          onClick={() => setBottleCode(b.code)}
                          className={`flex flex-col items-center gap-1.5 p-2 md:p-3 rounded-xl border transition-colors ${bottleCode === b.code ? 'border-accent-gold bg-accent-gold/10' : 'border-foreground/10 hover:border-foreground/30'}`}
                        >
                          <img src={toSecureImageUrl(b.imageUrl)} alt={b.label} className="w-10 h-10 md:w-14 md:h-14 object-contain" />
                          <span className="text-xs md:text-sm font-medium text-foreground text-center leading-tight">{b.label}</span>
                          <span className="text-[10px] md:text-xs text-foreground/50">{b.volumeMl}ml • {money(b.price)}</span>
                          {bottleCode === b.code && <Check size={12} className="text-accent-gold mt-1" />}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Fiyat + Aksiyonlar */}
                  <div className="pt-4 border-t border-foreground/10 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                    <div className="flex-1">
                      <span className="text-xs text-foreground/50 uppercase tracking-widest block mb-1">Özel Konfigürasyon Fiyatı</span>
                      <span className="text-2xl font-light text-foreground">{money(customPrice)}</span>
                    </div>
                    <button
                      onClick={handleAddCustomToCart}
                      className="flex items-center justify-center gap-2 px-4 py-3 md:px-6 md:py-3 bg-foreground text-background rounded-full text-xs md:text-sm font-medium uppercase tracking-widest hover:bg-accent-gold/80 transition-colors"
                    >
                      <ShoppingCart size={16} /> Sepete Ekle
                    </button>
                  </div>

                  {/* Mix */}
                  <div className="pt-2">
                    <button
                      onClick={handleMix}
                      disabled={!canMix}
                      title={!canMix ? 'Mix seçeneği yalnızca Extrait konsantrasyonunda aktif olur' : undefined}
                      className={`w-full flex items-center justify-center gap-2 px-4 py-3 md:px-6 md:py-3 rounded-full text-xs md:text-sm font-medium uppercase tracking-widest border transition-colors ${
                        canMix
                          ? 'border-accent-gold text-accent-gold hover:bg-accent-gold hover:text-background'
                          : 'border-foreground/10 text-foreground/30 cursor-not-allowed'
                      }`}
                    >
                      <Wand2 size={16} /> {t("Bu Ürünü Bana Mix'le", 'Mix This For Me', 'اخلط لي هذا العطر', "Përzieje këtë për mua")} ({t("+300 TL'den başlar",`from +${money(300)}`, `ابتداءً من +${money(300)}`, `nga +${money(300)}`)})
                    </button>
                    {!canMix && (
                      <p className="text-xs text-foreground/40 mt-2 text-center">
                        {t('Mix seçeneği yalnızca "Extrait" konsantrasyonu seçildiğinde aktif olur.', 'The Mix option is only available when the "Extrait" concentration is selected.', 'خيار الخلط متاح فقط عند اختيار تركيز "إكستريت".', "Opsioni Mix aktivizohet vetëm kur zgjidhet përqendrimi \"Extrait\".")}
                      </p>
                    )}
                  </div>

                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

    </>
  )
}
