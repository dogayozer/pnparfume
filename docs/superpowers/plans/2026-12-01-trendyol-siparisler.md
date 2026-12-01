# Trendyol Siparişleri Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans (inline). Steps use checkbox syntax.

**Goal:** Admin panelinde "Trendyol Siparişleri" sayfası: elle eşitleme, günlük liste/özet, Paraşüt taslak fatura, termal yazıcıya 10x15 cm etiket.

**Architecture:** `trendyolClient.ts` (API okuma) + `trendyolSync.ts` (upsert) + `trendyolInvoice.ts` (plan + atomik kilitli taslak fatura, mevcut `createDraftSalesInvoice` yeniden kullanılır) + `code128.ts` (etiket barkodu) + üç admin rotası + `TrendyolOrdersTab.tsx`.

**Tech Stack:** Next.js route handlers, Prisma, `node:test` + `tsx` (`npm run test:unit`, yalnız `src/lib/*.test.ts` → tüm lib dosyaları alt klasörsüz).

**Spec:** `docs/superpowers/specs/2026-12-01-trendyol-siparisler-design.md`

## Global Constraints
- Trendyol: `GET https://apigw.trendyol.com/integration/order/sellers/{sellerId}/v2/orders`, query `startDate`/`endDate` (ms), `page` (0'dan), `size` ≤200, `orderByField=PackageLastModifiedDate`, `orderByDirection=DESC`; en çok 2 haftalık pencere; `Authorization: Basic base64(apiKey:apiSecret)`, `User-Agent: {sellerId} - SelfIntegration`.
- Anahtar: `MarketplaceOrder.trendyolOrderId = String(shipmentPackageId)`.
- API Key/Secret hiçbir yanıtta tarayıcıya gönderilmez (mevcut mağaza rotalarındaki sızıntı da kapatılır); gizli değerler loga/hata mesajına yazılmaz.
- Fatura: yalnız TASLAK; kurumsal alıcı (`isCommercial`) için açılmaz; alıcı TC `11111111111`; kargo satırı yok; kişi her sipariş için yeni oluşturulur; KDV oranı satırın `vatRate`'i.
- Şema yalnız ekleme; canlı DB'ye ekleme SQL'i Vercel Storage Query ile (`db push` YASAK). Kod yayına çıkmadan ÖNCE sütunlar eklenmeli.
- Commit mesajları `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` ile biter.

## Review Focus
- Aynı paket iki kez eşitlenince tek kayıt; bir mağazada hata diğerini durdurmaz; mağaza yoksa açıklayıcı hata.
- Kurumsal alıcıda fatura açılmaz; aynı paket için iki fatura açılmaz (eşzamanlı).
- Etiket barkodu: Code128-B kodlaması doğru (başlangıç, sağlama toplamı, bitiş).

### Task 1: Şema + mağaza sızıntısı
- [ ] `MarketplaceOrder`: `orderNumber String?`, `orderDate DateTime?`, `cargoProviderName String?`, `customerEmail String?`, `customerPhone String?`, `shipmentAddress Json?`, `lines Json?`, `isCommercial Boolean @default(false)`, `packageStatus String?`, `parasutInvoiceId/Status/Error/InvoiceNo String?`, `parasutAt/parasutIssuedAt DateTime?`. SQL dosyası `2026-12-01-trendyol-db.sql`. `prisma generate`.
- [ ] `GET/POST /api/admin/marketplace/stores` yanıtlarından `apiKey`/`apiSecret` çıkarılır (`select`).

### Task 2: Trendyol istemcisi
**Interfaces:** `fetchTrendyolPackages(store: {sellerId:string;apiKey:string;apiSecret:string}, range:{start:Date;end:Date}, deps?): Promise<TrendyolPackage[]>`; `packageToOrderData(pkg: TrendyolPackage): OrderUpsertData` (saf).
- [ ] Testler (sahte fetch): başlıklar (Basic + User-Agent), sayfalama (`totalPages` kadar, en çok 10), ms tarihleri, 401/500 → hata (gizli değersiz); `packageToOrderData` alan eşlemesi (`trendyolOrderId`=paket id, `orderDate`, kargo, adres, `lines`, `isCommercial`=`commercial`, `totalPrice`=`packageTotalPrice`, `status`).
- [ ] RED → implement → GREEN; commit.

### Task 3: Eşitleme + rotalar
**Interfaces:** `syncTrendyolOrders(opts:{days?:number}, deps?): Promise<{fetched:number;created:number;updated:number;errors:number;stores:number}>` (aktif `platform='trendyol'` mağazalar; `days` 1–14, varsayılan 7). Rotalar: `POST /api/admin/trendyol/sync`, `GET /api/admin/trendyol/orders?date=YYYY-MM-DD` (günün siparişleri + özet; İstanbul günü).
- [ ] Testler (bellek içi db + sahte istemci): oluşturma/güncelleme sayımı, tekrar eşitleme tek kayıt, mağaza hatası yalıtımı, mağaza yok hatası, `days` kıskaçlama. Gün aralığı yardımcı fonksiyonu İstanbul sınırlarını test eder.
- [ ] RED → implement → GREEN; commit.

### Task 4: Trendyol Paraşüt faturası
**Interfaces:** `buildTrendyolInvoicePlan(o): InvoicePlan` (kurumsal → `TrendyolInvoiceError`); `createTrendyolDraftInvoice(id, deps?): Promise<DraftInvoiceResult>`; rota `POST /api/admin/trendyol/orders/[id]/invoice`. `InvoiceLine.vatRate` `number`'a genişler. `syncParasutInvoices` ve admin PDF rotası `MarketplaceOrder` için de çalışır.
- [ ] Testler: plan (satır tutarı `lineUnitPrice×quantity` net/KDV'ye ayrılır, `vatRate` satırdan, kargo yok, kurumsal hata, TC), kilit (eşzamanlı tek fatura), kişi her seferinde oluşturma.
- [ ] RED → implement → GREEN; commit.

### Task 5: Etiket barkodu + arayüz
**Interfaces:** `code128B(text: string): number[]` (çubuk/boşluk genişlikleri) ve `code128Svg(text, opts?): string`.
- [ ] Testler: bilinen Code128-B örnekleri (sağlama toplamı, bitiş deseni), geçersiz karakter hatası.
- [ ] `TrendyolOrdersTab.tsx` (gün seçici, Eşitle, özet, tablo, fatura rozet/düğme/PDF, Etiket → `@page 100mm 150mm` yazdırma), sol menü sekmesi ve başlık. tsc + lint.

### Task 6: Canlıya alma
- [ ] Ekleme SQL'i canlı DB'ye, `main`'e push, rota 401 ile canlı doğrulaması; kullanıcıya mağaza bilgisini girip "Eşitle"yi denemesi için yönerge.
