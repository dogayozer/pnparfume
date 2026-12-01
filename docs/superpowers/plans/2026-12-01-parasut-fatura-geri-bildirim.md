# Paraşüt Fatura Geri Bildirimi Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans (inline). Steps use checkbox syntax.

**Goal:** Muhasebe Paraşüt'te resmî faturayı kesince admin panelinde "Kesildi · No + PDF", müşteri panelinde "Faturanı indir" görünsün.

**Architecture:** `parasutClient.ts`'e okuma fonksiyonları (belge durumu, PDF) eklenir; `parasutSync.ts` taslak siparişleri tarar; saatlik cron çağırır; iki PDF rotası (admin, müşteri) PDF'i siteden aktarır; iki panelde düğme.

**Tech Stack:** Next.js route handlers, Prisma, `node:test` + `tsx` (`npm run test:unit`, yalnız `src/lib/*.test.ts`).

**Spec:** `docs/superpowers/specs/2026-12-01-parasut-fatura-geri-bildirim-design.md`

## Global Constraints
- Kod faturayı kesmez/onaylamaz/iptal etmez; yalnız okur (GET).
- Paraşüt iç adresleri/kimlik bilgileri müşteriye gösterilmez; PDF siteden geçer; müşteri yalnız kendi siparişini indirir (başkasınınki 404, oturumsuz 401).
- Paraşüt alan adları (UNVERIFIED, ilk gerçek faturada doğrulanır): satış faturası okuma `GET /sales_invoices/{id}?include=active_e_document` → belge `relationships.active_e_document.data {id,type}` (`e_archives`|`e_invoices`), numara `included[].attributes.invoice_number` (yoksa `invoice_series`+`invoice_id`); PDF `GET /{e_archives|e_invoices}/{id}/pdf` → `data.attributes.url`.
- Şema yalnız ekleme; canlı DB'ye ekleme SQL'i Vercel Storage Query ile uygulanır (`db push` YASAK).
- Cron deseni `hepsijet-sync` gibi (`CRON_SECRET` Bearer); `vercel.json` saatlik `0 * * * *`.
- Commit mesajları `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` ile biter.

## Review Focus
- Kesilmemiş taslak değişmez; aynı fatura iki kez işlenmez; bir siparişte Paraşüt hatası diğerlerini durdurmaz.
- Başka müşterinin faturası 404, oturumsuz 401; PDF içeriği `application/pdf`.
- Fatura numarası boş/eksik gelirse `parasutIssuedAt` yine yazılır, numara "-" gösterilir.

### Task 1: İstemci okuma fonksiyonları
**Files:** Modify `src/lib/parasutClient.ts`, `src/lib/parasutClient.test.ts`
**Interfaces:**
- Produces: `type InvoiceDocument = { issued: boolean; invoiceNo: string | null; docType: 'e_archives' | 'e_invoices' | null; docId: string | null }`; `getInvoiceDocument(invoiceId: string, deps?: Partial<ParasutDeps>): Promise<InvoiceDocument>`; `fetchInvoicePdf(invoiceId: string, deps?): Promise<Uint8Array | null>` (belge yoksa null).
- [ ] Testler (sahte fetch): belge yoksa `issued:false`; e_archives varsa `issued:true`, `invoiceNo` includes'tan; numara yoksa `invoice_series+invoice_id`; PDF: belge yoksa null, varsa pdf url'sinden baytlar; hiçbir POST/DELETE çağrılmaz.
- [ ] RED çalıştır → implement (mevcut `call` yardımcısı modül düzeyine çıkarılır) → GREEN; commit.

### Task 2: Eşitleme + şema
**Files:** Modify `prisma/schema.prisma` (`Order`: `parasutInvoiceNo String?`, `parasutIssuedAt DateTime?`); Create `src/lib/parasutSync.ts`, `src/lib/parasutSync.test.ts`; `docs/superpowers/plans/2026-12-01-parasut-db-2.sql`
**Interfaces:**
- Consumes: `getInvoiceDocument` (Task 1).
- Produces: `syncParasutInvoices(deps?: Partial<SyncDeps>): Promise<{ checked: number; issued: number; errors: number }>`.
- [ ] Testler (bellek içi db + sahte getDoc): kesilmişse no+zaman yazılır; kesilmemişse dokunulmaz; hata veren sipariş diğerini durdurmaz (`errors:1`); en fazla 50, `parasutIssuedAt` dolu olan taranmaz.
- [ ] RED → implement → GREEN; `prisma generate`; commit.

### Task 3: Cron + PDF rotaları
**Files:** Create `src/app/api/cron/parasut-sync/route.ts`, `src/app/api/admin/orders/[id]/invoice/route.ts`, `src/app/api/orders/[id]/invoice/route.ts`; Modify `vercel.json`
**Interfaces:** Consumes `syncParasutInvoices`, `fetchInvoicePdf`, `requireAdmin`, müşteri Bearer doğrulaması (`/api/user/me` ile aynı yardımcı).
- [ ] Cron: `CRON_SECRET` yoksa/yanlışsa 401; sonuç JSON döner. Admin PDF: yetkisiz 401, fatura yoksa 404, `Content-Type: application/pdf`. Müşteri PDF: oturumsuz 401, başkasının siparişi 404.
- [ ] `npx tsc --noEmit`, lint; commit.

### Task 4: Paneller
**Files:** Modify `src/app/admin/ParasutPanel.tsx`, `src/app/admin/page.tsx` (Order tipi), `src/app/profil/page.tsx` ve müşteri sipariş API'si
- [ ] Admin rozet: `parasutIssuedAt` doluysa "Fatura: Kesildi · No" + "PDF" düğmesi (Bearer fetch → blob).
- [ ] Müşteri: kesilmiş faturalı siparişte "Faturanı indir" (Bearer fetch → blob); sipariş verisinde yalnız `parasutIssuedAt` var/yok bilgisi gider (no/ID/hata alanı müşteri API'sinden DÖNMEZ).
- [ ] `npx tsc --noEmit`, lint; commit.

### Task 5: Canlıya alma ve doğrulama
- [ ] Ekleme SQL'i canlı DB'ye (Vercel Storage → pnparfume-db → Query), `main`'e push; `CRON_SECRET` Vercel'de tanımlı mı kontrol.
- [ ] Cron'u elle çağır: kesilmemiş test taslağı değişmez; ilk gerçek faturada no+PDF doğrulanır.
