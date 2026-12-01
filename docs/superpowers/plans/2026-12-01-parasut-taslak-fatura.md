# Paraşüt Taslak Fatura Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ödemesi alınan perakende siparişler için Paraşüt'te kendiliğinden taslak satış faturası açmak; muhasebe onaylayıp keser.

**Architecture:** Saf bir eşleme fonksiyonu (sipariş → fatura planı), OAuth (Authorization Code + PKCE) modülü ve refresh token deposu, ince bir Paraşüt HTTP istemcisi ve hepsini birleştiren tek giriş noktası `createParasutDraftInvoice(orderId)`. Giriş noktası hata yutar, sipariş üzerinde atomik "claim" ile çift fatura önler.

**Tech Stack:** Next.js 16 route handlers, Prisma 7 (Neon Postgres), `node:test` + `tsx`. `npm run test:unit` yalnız `src/lib/*.test.ts` çalıştırır → tüm Paraşüt kütüphane dosyaları alt klasörsüz `src/lib/parasut*.ts` + `src/lib/parasut*.test.ts`.

**Spec:** `docs/superpowers/specs/2026-12-01-parasut-taslak-fatura-design.md` (kimlik doğrulama bölümü 2026-12-01'de revize edildi: password grant yok).

## Global Constraints

- Kod faturayı asla onaylamaz/kesmez (e-arşiv oluşturma çağrısı yok); yalnız taslak satış faturası.
- Paraşüt hatası siparişi, ödemeyi, SMS'i, kuponu, stok düşümünü bozmaz; `createParasutDraftInvoice` asla throw etmez.
- Perakende alıcı: TC `11111111111`, vergi dairesi boş, kişi tipi bireysel.
- KDV %20; site fiyatları KDV dahil → Paraşüt'e net birim fiyat + KDV oranı.
- OAuth: authorize `https://id.parasut.com/realms/parasut/protocol/openid-connect/auth`, token `https://id.parasut.com/realms/parasut/protocol/openid-connect/token`, scope `openid offline_access`, `code_challenge_method=S256`, `redirect_uri=https://pnparfume.com/api/parasut/callback` (başvuruda kayıtlı, değişmez), API tabanı `https://api.parasut.com/v4/{PARASUT_COMPANY_ID}/`, `Authorization: Bearer`.
- Ortam değişkenleri: `PARASUT_CLIENT_ID`, `PARASUT_CLIENT_SECRET`, `PARASUT_COMPANY_ID`. Gizli değerler (client secret, access/refresh token, `code_verifier`) koda, loga, hata mesajına yazılmaz; tokenlar DB'de AES-256-GCM ile şifreli (anahtar: `SESSION_SECRET`'tan SHA-256 ile türetilir).
- Müşteriye görünen fatura kalem adları `productLabel(sku)` (`src/lib/collections.ts`) ile üretilir; ilham alınan marka adı asla yazılmaz.
- Kapsam dışı: kurumsal alıcı, `bank_transfer_intl` siparişleri, iade, toplu geriye dönük fatura.
- `prisma/migrations` yok: şema değişikliği `npx prisma db push` ile uygulanır; canlı veritabanına bunu **sahibi** yapar (Task 2 ve 4).
- Admin kimliği `Authorization: Bearer` başlığıyla gelir (`requireAdmin(req)`); tarayıcı yönlendirmesi başlık taşıyamaz → bağlantı başlatma `POST` + JSON `{ url }` ile yapılır.
- Commit mesajları `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` ile biter. Push yalnız sahibinin onayıyla.

## Review Focus

- `items` null/boş/bozuk JSON → fatura açılmaz, `parasutStatus=error`, mesajı "kalem yok"; sipariş etkilenmez.
- E-posta/telefon/adres boş → yine fatura açılır (kişi adı yoksa "Perakende Müşteri (PN-xxxx)").
- Float yuvarlama: net toplam × 1,20 ile `totalAmount` farkı ≤ 0,02 TL.
- Eşzamanlı iki "ödendi" çağrısı (PayTR tekrar bildirimi + admin tıklaması) → tek fatura.
- Paraşüt bağlı değil / refresh `invalid_grant` / 5xx / zaman aşımı → `error` kaydı, bağlanıp "Yeniden dene" ile tekrar çalışır; takılı `creating` 10 dk sonra yeniden alınabilir.
- Callback'e sahte/yeniden kullanılan/süresi geçmiş `state` → reddedilir, token yazılmaz.
- İndirim/kargo: `shipping = totalAmount − (Σ kalem − discountApplied)` negatif çıkarsa 0'a kıskaçlanır, kalem satırı eklenmez.

---

### Task 1: Sipariş → fatura planı (saf eşleme)

**Files:**
- Create: `src/lib/parasutInvoice.ts`
- Test: `src/lib/parasutInvoice.test.ts`

**Interfaces:**
- Produces:
  - `type ParasutOrderInput = { orderNumber: string; totalAmount: number; discountApplied: number; customerName: string | null; customerEmail: string | null; customerPhone: string | null; customerAddress: string | null; items: unknown }`
  - `type InvoiceLine = { description: string; quantity: number; unitPriceNet: number; vatRate: 20 }`
  - `type InvoicePlan = { contact: { name: string; email: string; phone: string; address: string; taxNumber: '11111111111' }; lines: InvoiceLine[]; invoiceDiscountNet: number; description: string }`
  - `class InvoiceMappingError extends Error`
  - `function buildInvoicePlan(o: ParasutOrderInput): InvoicePlan`

- [ ] **Step 1: Başarısız testler** (`node:test`, `assert/strict`): (a) iki kalemli sipariş (`Pien M 1` ×2 @599, `M 81` ×1 @699, kargo 49, `discountApplied` 0, `totalAmount` 1946): kalem açıklamaları `productLabel(sku)` çıktısına eşit, `unitPriceNet === round2(599/1.2)`, ek satır `'Kargo'` ×1 net `round2(49/1.2)`; `(Σ q·net − invoiceDiscountNet) × 1.2` ile `totalAmount` farkı ≤ 0.02. (b) `discountApplied: 100` → `invoiceDiscountNet === round2(100/1.2)`. (c) kargo negatif çıkacak veri → kargo satırı yok. (d) `items: null` ve `[]` → `InvoiceMappingError`. (e) `customerName: null` → `contact.name === 'Perakende Müşteri (PN-1001)'`; e-posta/telefon/adres `''`. (f) `contact.taxNumber === '11111111111'`.
- [ ] **Step 2:** `npx tsx --test src/lib/parasutInvoice.test.ts` → Expected: FAIL (modül yok).
- [ ] **Step 3:** `buildInvoicePlan` yaz; `round2 = (n) => Math.round(n * 100) / 100`; kargo = `totalAmount − (Σ price·qty − discountApplied)` (negatifse 0); `description` = `Sipariş ${orderNumber}`.
- [ ] **Step 4:** Aynı komut → Expected: PASS. Commit: `feat(parasut): sipariş→fatura planı eşlemesi`.

### Task 2: OAuth modülü, token deposu, bağlantı rotaları

**Files:**
- Modify: `prisma/schema.prisma` (yeni model `ParasutAuth`)
- Create: `src/lib/parasutAuth.ts`, `src/lib/parasutCrypto.ts`
- Create: `src/app/api/admin/parasut/connect/route.ts` (POST), `src/app/api/parasut/callback/route.ts` (GET), `src/app/api/admin/parasut/status/route.ts` (GET)
- Test: `src/lib/parasutCrypto.test.ts`, `src/lib/parasutAuth.test.ts`

**Interfaces:**
- Şema: `model ParasutAuth { id String @id @default("singleton"); refreshTokenEnc String?; accessTokenEnc String?; accessExpiresAt DateTime?; pendingState String?; pendingVerifier String?; pendingAt DateTime?; connectedAt DateTime?; lastError String?; updatedAt DateTime @updatedAt }`
- Produces (`parasutCrypto.ts`): `encryptSecret(plain: string, secret?: string): string`, `decryptSecret(enc: string, secret?: string): string` (AES-256-GCM, anahtar `SHA-256(secret ?? process.env.SESSION_SECRET)`, yanlış anahtar/bozuk veri → throw).
- Produces (`parasutAuth.ts`):
  - `type AuthDeps = { fetch: typeof fetch; env: Record<string, string | undefined>; now: () => Date; db: AuthDb }` (`AuthDb`: `parasutAuth.findUnique/upsert/updateMany` imzaları)
  - `async function startConnect(deps?: Partial<AuthDeps>): Promise<{ url: string }>`
  - `async function completeConnect(params: { code: string; state: string }, deps?): Promise<void>` (geçersiz/süresi geçmiş/kullanılmış state → `ParasutAuthError`)
  - `async function getAccessToken(deps?): Promise<string>` (bağlı değilse `ParasutAuthError('Paraşüt bağlı değil')`)
  - `async function getConnectionStatus(deps?): Promise<{ connected: boolean; connectedAt: string | null; lastError: string | null }>`
  - `class ParasutAuthError extends Error`
- Routes: `POST /api/admin/parasut/connect` → `{ url }` (yetkisiz 401); `GET /api/parasut/callback?code&state` → işlem sonrası `/admin?parasut=connected` veya `/admin?parasut=error` yönlendirmesi; `GET /api/admin/parasut/status` → `getConnectionStatus()` (yetkisiz 401).

- [ ] **Step 1: Başarısız testler.** Crypto: şifrele→çöz eşit; farklı anahtar → throw; aynı metin iki kez farklı şifre metni (rastgele IV). Auth (sahte `fetch` + bellek içi `db`): (a) `startConnect` URL'si `response_type=code`, `scope=openid%20offline_access`, `code_challenge_method=S256`, kayıtlı `redirect_uri`, `client_id` içerir; `pendingState` ve `pendingVerifier` yazılır; `code_challenge === base64url(sha256(verifier))`. (b) `completeConnect` doğru state ile token isteğine `grant_type=authorization_code`, `code_verifier`, `redirect_uri` gönderir, tokenlar **şifreli** yazılır (düz metin DB'de yok), `pending*` temizlenir; aynı state ikinci kez → `ParasutAuthError`; 10 dk'dan eski state → hata. (c) `getAccessToken`: süresi dolmamış access token varsa fetch çağrılmaz; dolmuşsa `grant_type=refresh_token` ile yeniler ve **dönen yeni refresh token'ı** kaydeder. (d) refresh `400 invalid_grant` + satırdaki refresh token bu arada değişmişse (eşzamanlı yenileme) yeni tokenla bir kez daha dener; değişmemişse `lastError` yazıp `ParasutAuthError`. (e) hata mesajlarında client secret/token geçmez.
- [ ] **Step 2:** `npx tsx --test src/lib/parasutCrypto.test.ts src/lib/parasutAuth.test.ts` → Expected: FAIL.
- [ ] **Step 3:** Modülleri ve üç route'u yaz (PKCE: `crypto.randomBytes(32)` verifier base64url; `state` 24 bayt rastgele; token isteği `application/x-www-form-urlencoded`, istemci bilgisi form alanı; 15 sn `AbortController`). `schema.prisma`'ya modeli ekle, `npx prisma generate`.
- [ ] **Step 4:** Aynı komut → Expected: PASS; `npm run test:unit` yeşil; `npx tsc --noEmit` yeni hata yok. **Sahibi** `npx prisma db push` ile `ParasutAuth` tablosunu oluşturur (yeni tablo, mevcut veriye dokunmaz). Commit: `feat(parasut): OAuth (PKCE) bağlantısı ve şifreli token deposu`.

### Task 3: Canlı bağlantı ve API alan adı doğrulaması (deneme)

**Files:**
- Create (geçici, commit edilmez): `scripts/parasut-spike.ts`
- Modify: `docs/superpowers/specs/2026-12-01-parasut-taslak-fatura-design.md` ("Doğrulanan API ayrıntıları" bölümüne ekleme)

**Interfaces:**
- Consumes: `getAccessToken()` (Task 2). Bağlantı kurulmuş olmalıdır.
- Produces: doğrulanmış gövde alan adları: kişi (contacts) ve satış faturası (sales_invoices + sales_invoice_details), fatura düzeyi indirim alanları, KDV alanı, e-postayla kişi arama filtresi, `unit_price` net/brüt anlamı, "taslak" durumunun nasıl anlaşıldığı. Task 4 bunları kullanır.

- [ ] **Step 1:** Sahibi `PARASUT_CLIENT_ID/SECRET/COMPANY_ID` değerlerini `.env.local`'a koyar, `npm run dev` ile siteyi açar, admin panelinde "Paraşüt'e bağlan"a basıp yetkilendirir (Task 6'daki düğme yoksa geçici olarak `POST /api/admin/parasut/connect` çağrısı sonucunu tarayıcıda açar). **Durum "bağlı" olmadan bu görev başlamaz.**
- [ ] **Step 2:** `scripts/parasut-spike.ts`: `getAccessToken()` ile `GET /v4/{company}/contacts?filter[email]=…`, bir kişi + tek kalemli taslak satış faturası oluşturur; yanıt kimliklerini ve hata gövdelerini (token maskeli) basar. **Canlı hesapta gerçek bir taslak oluşturur: çalıştırmadan önce sahibine söyle; sonra sahibi taslağı Paraşüt panelinden siler.**
- [ ] **Step 3:** Çalıştır: `npx tsx scripts/parasut-spike.ts` → Expected: kişi ve taslak fatura kimliği basılır, fatura toplamı beklenen brüt tutarla eşleşir.
- [ ] **Step 4:** Fatura düzeyi indirimini, kalem KDV'sini ve `unit_price` anlamını yanıttaki toplamla doğrula; sonuçları spec'e yaz; betiği sil.

### Task 4: Paraşüt API istemcisi

**Files:**
- Create: `src/lib/parasutClient.ts`
- Test: `src/lib/parasutClient.test.ts`

**Interfaces:**
- Consumes: `InvoicePlan` (Task 1); `getAccessToken` (Task 2); Task 3'te doğrulanan alan adları.
- Produces:
  - `type ParasutDeps = { fetch: typeof fetch; env: Record<string, string | undefined>; getToken: () => Promise<string> }`
  - `class ParasutError extends Error` (mesajı gizli değer içermez; `status?: number`)
  - `async function createDraftSalesInvoice(plan: InvoicePlan, deps?: Partial<ParasutDeps>): Promise<{ invoiceId: string }>`

- [ ] **Step 1: Başarısız testler** (sahte `fetch`): (a) kişi e-postayla bulunursa yeni kişi oluşturulmaz; bulunmazsa oluşturulur (`taxNumber` `11111111111`); e-posta boşsa arama yapmadan oluşturulur. (b) fatura gövdesi `plan.lines` sayısı kadar detay içerir; `invoiceDiscountNet > 0` ise indirim alanı vardır; e-arşiv/onay uç noktası **hiç çağrılmaz**. (c) istekler `Authorization: Bearer <deps.getToken()>` taşır. (d) 401/500 → `ParasutError`, mesajda token/secret yok. (e) `PARASUT_COMPANY_ID` eksik → `ParasutError('Paraşüt ayarı eksik')`.
- [ ] **Step 2:** `npx tsx --test src/lib/parasutClient.test.ts` → Expected: FAIL.
- [ ] **Step 3:** İstemciyi yaz (15 sn zaman aşımı, JSON:API `Content-Type: application/json`).
- [ ] **Step 4:** PASS. Commit: `feat(parasut): API istemcisi (kişi, taslak fatura)`.

### Task 5: Sipariş alanları + giriş noktası `createParasutDraftInvoice`

**Files:**
- Modify: `prisma/schema.prisma` (`Order`, `status` alanının altı)
- Create: `src/lib/parasutDraftInvoice.ts`
- Test: `src/lib/parasutDraftInvoice.test.ts`

**Interfaces:**
- Consumes: `buildInvoicePlan`, `InvoiceMappingError` (Task 1); `createDraftSalesInvoice`, `ParasutError` (Task 4); `ParasutAuthError` (Task 2).
- Şema: `Order`'a `parasutInvoiceId String?`, `parasutStatus String?` (`creating` | `draft` | `error`), `parasutError String?`, `parasutAt DateTime?`.
- Produces:
  - `type DraftInvoiceResult = { status: 'created' | 'skipped' | 'error'; invoiceId?: string; reason?: string }`
  - `type DraftInvoiceDeps = { db: DraftInvoiceDb; createInvoice: typeof createDraftSalesInvoice; now: () => Date }` (`DraftInvoiceDb`: yalnız kullanılan `order.findUnique` / `order.updateMany` / `order.update` imzaları)
  - `async function createParasutDraftInvoice(orderId: string, deps?: Partial<DraftInvoiceDeps>): Promise<DraftInvoiceResult>` — asla throw etmez.

- [ ] **Step 1:** `schema.prisma`'ya dört alanı ekle; `npx prisma generate`.
- [ ] **Step 2: Başarısız testler** (bellek içi sahte `db`): (a) `paymentMethod === 'bank_transfer_intl'` → `skipped`, `createInvoice` çağrılmaz. (b) başarı: `parasutInvoiceId` dolar, `parasutStatus='draft'`, `parasutError=null`. (c) zaten `parasutInvoiceId` var → `skipped`, çağrı yok. (d) `Promise.all([f(id), f(id)])` → `createInvoice` tam 1 kez (claim: `updateMany where {id, parasutInvoiceId: null, OR:[{parasutStatus:null},{parasutStatus:'error'},{parasutStatus:'creating', parasutAt:{lt: now−10dk}}]}` → `count===1` olan devam eder). (e) `ParasutError` veya `ParasutAuthError` → `status:'error'`, `parasutStatus='error'`, `parasutError` ≤ 300 karakter, throw yok. (f) `items:null` → `error`, mesaj "kalem yok". (g) bilinmeyen sipariş → `{status:'error', reason:'order_not_found'}`.
- [ ] **Step 3:** `npx tsx --test src/lib/parasutDraftInvoice.test.ts` → Expected: FAIL.
- [ ] **Step 4:** Fonksiyonu yaz (sıra: bul → intl atla → claim → plan → istemci → sonucu yaz). Varsayılan `db` = `prisma` (`@/lib/prisma`).
- [ ] **Step 5:** PASS; `npm run test:unit` tümü yeşil. **Sahibi** `npx prisma db push` ile dört nullable sütunu uygular. Commit: `feat(parasut): taslak fatura giriş noktası ve sipariş alanları`.

### Task 6: "Ödendi" noktalarına bağlama

**Files:**
- Modify: `src/app/api/paytr/callback/route.ts` (başarılı ödeme bloğu, `notifyOrderN8n('order_paid', …)` çağrısından sonra)
- Modify: `src/app/api/admin/orders/route.ts` (PUT, `status === 'paid'` bloğunun dışında, sonrasında)

**Interfaces:**
- Consumes: `createParasutDraftInvoice(orderId: string): Promise<DraftInvoiceResult>` (Task 5).

- [ ] **Step 1:** PayTR callback'te `existingOrder.id` ile `await createParasutDraftInvoice(existingOrder.id)`; ayrı `try/catch` içinde, ödeme/SMS/kupon/n8n adımlarından **sonra**.
- [ ] **Step 2:** Admin PUT'ta `status === 'paid'` iken (kaynak `awaiting_transfer` veya `pending`) aynı çağrı, aynı güvenceyle.
- [ ] **Step 3:** `src/app/api/checkout/order/route.ts` değiştirilmez (hiçbir yerden çağrılmıyor, müşteri bilgisi yazmıyor); sahibe raporda not.
- [ ] **Step 4:** `npm run lint` ve `npx tsc --noEmit` → Expected: yeni hata yok. Commit: `feat(parasut): ödeme onayında taslak fatura tetikle`.

### Task 7: Admin paneli: bağlantı, durum, "Yeniden dene"

**Files:**
- Create: `src/app/api/admin/orders/parasut/route.ts`
- Modify: `src/app/admin/page.tsx` (sipariş ödeme etiketi bloğu ~satır 1338 yakını, sipariş detay paneli ~satır 3855–4045; Entegrasyonlar bölümünde "Paraşüt" kartı)

**Interfaces:**
- Consumes: `createParasutDraftInvoice` (Task 5); `getConnectionStatus`, `startConnect` rotaları (Task 2); `requireAdmin`.
- Produces: `POST /api/admin/orders/parasut` gövde `{ orderId: string }` → `200 { status, invoiceId?, reason? }`; yetkisiz `401`; `orderId` yok `400`.

- [ ] **Step 1:** Yeniden deneme route'u.
- [ ] **Step 2:** Panelde ödendi siparişlerde rozet: `draft` → "Fatura: Taslak", `error` → "Fatura: Hata" (başlıkta `parasutError`), `creating` → "Fatura: Açılıyor", boş → "Fatura: Yok"; `error`/boşken "Fatura aç / Yeniden dene" düğmesi, sonra liste yenilenir. Mevcut stil sınıflarıyla tutarlı.
- [ ] **Step 3:** Entegrasyonlar bölümünde "Paraşüt" kartı: durum (`status` rotası) ve "Paraşüt'e bağlan / Yeniden bağlan" düğmesi (`POST connect` → dönen `url`'ye `window.location`); `?parasut=connected|error` sorgusuna göre bildirim.
- [ ] **Step 4:** `GET /api/admin/orders` zaten tüm `Order` alanlarını döner (doğrula). `npm run lint`, `npx tsc --noEmit`. Commit: `feat(parasut): admin panelinde bağlantı, fatura durumu ve yeniden dene`.

### Task 8: Uçtan uca doğrulama

**Files:** yok (yalnız doğrulama)

- [ ] **Step 1:** `npm run test:unit` → tümü PASS; `npm run build` → Expected: başarılı.
- [ ] **Step 2:** Sahibi Vercel'e `PARASUT_*` üç değişkeni ekler ve deploy eder (sahibi yükler/yayınlar), canlı admin panelinden "Paraşüt'e bağlan"ı tamamlar. Küçük bir havale test siparişi onaylanınca Paraşüt'te **tek** taslak fatura görünür; kalemler, KDV ve toplam siparişle eşleşir.
- [ ] **Step 3:** Aynı siparişi tekrar "paid" yap veya "Yeniden dene": ikinci fatura açılmaz.
- [ ] **Step 4:** Bağlantıyı kopar (ör. geçici olarak `PARASUT_CLIENT_SECRET`'i boz) ve sipariş onayla: sipariş "ödendi" olur, panelde "Hata" görünür; düzeltip "Yeniden dene" → taslak açılır.
- [ ] **Step 5:** Sahibe rapor: test taslaklarını Paraşüt'ten silmesi, açık kalan işler (kurumsal alıcı, ihracat, iade).
