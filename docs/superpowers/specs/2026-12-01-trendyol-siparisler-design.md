# Trendyol Siparişleri sayfası — tasarım (2026-12-01)

## Amaç
Admin panelinde "Trendyol Siparişleri" sayfası: günlük siparişler (adet, ciro), siparişten Paraşüt'e taslak fatura, MNG termal yazıcıya 10x15 cm kargo etiketi. Yalnız **Pien Kozmetik** mağazası (Paraşüt bağlantısı da bu şirket).

## Kapsam
- Dahil: Trendyol'dan elle "Eşitle" düğmesiyle sipariş çekme, gün seçip listeleme, Paraşüt taslak fatura, yazdırılabilir etiket, kesilen faturanın numara/PDF'inin gösterilmesi (mevcut `parasutSync` genişletilir, aynı düğmeyle çalışır).
- Hariç: otomatik/saatlik eşitleme (sahip kararı: yalnız manuel), webhook, faturayı Trendyol'a geri yükleme, iade/iptal yönetimi, kurumsal (vergi no'lu) alıcı faturası, Fodos/Piaks/Teknoson mağazaları, Trendyol resmî ortak etiketi (yalnız TEX/Aras + ZPL; sahip MNG kullanıyor).

## Anti-hedefler
- Kod faturayı kesmez/onaylamaz; yalnız taslak açar.
- Trendyol API Secret'ı tarayıcıya hiç gönderilmez; mağaza bilgilerini sahip admin panelinden girer.
- Kurumsal alıcı için yanlış (TC 11111111111) fatura taslağı açılmaz.

## Yaklaşım (seçildi: B, manuel)
`MarketplaceOrder` tablosu genişletilir; `POST /api/admin/trendyol/sync` Trendyol'dan çekip yazar; sayfa tablodan okur. Seçilmeyenler: A (her açılışta canlı çekmek), C (webhook).

## Tasarım
- **Kaynak:** `GET https://apigw.trendyol.com/integration/order/sellers/{sellerId}/v2/orders` (startDate/endDate ms, `size` ≤200, sayfa 0'dan, en çok 2 haftalık pencere, geçmiş ~1 ay), `Authorization: Basic base64(key:secret)`, `User-Agent: {sellerId} - SelfIntegration`. Kimlik bilgileri `MarketplaceStore` (platform `trendyol`, aktif) kaydından.
- **Şema (yalnız ekleme, `MarketplaceOrder`):** `orderNumber String?`, `orderDate DateTime?`, `cargoProviderName String?`, `customerEmail String?`, `customerPhone String?`, `shipmentAddress Json?`, `lines Json?`, `isCommercial Boolean @default(false)`, `packageStatus String?`, `parasutInvoiceId String?`, `parasutStatus String?`, `parasutError String?`, `parasutAt DateTime?`, `parasutInvoiceNo String?`, `parasutIssuedAt DateTime?`. Anahtar: `trendyolOrderId` = `String(shipmentPackageId)` (bir siparişin birden çok paketi çakışmasın); upsert bu alanla.
- **Eşitleme:** `POST /api/admin/trendyol/sync` gövde `{ days?: 1–14 }` (varsayılan 7); aktif Trendyol mağazaları için sayfa sayfa çeker (en çok 10 sayfa), upsert eder, `{ fetched, created, updated, errors }` döner. Hatalar mağaza bazında yalıtılır; gizli değer mesaja yazılmaz. Mağaza yoksa açıklayıcı hata.
- **Sayfa:** admin sol menüde "Trendyol Siparişleri" sekmesi (yeni dosya `TrendyolOrdersTab.tsx`, mevcut `BankAccountsTab` deseni): gün seçici (varsayılan bugün), üstte "Eşitle" düğmesi, gün özeti (paket adedi, toplam ciro), sipariş tablosu (no, saat, müşteri, ürünler, tutar, durum, kargo, fatura rozeti), satırda "Paraşüt'e fatura" ve "Etiket" düğmeleri.
- **Fatura:** `buildTrendyolInvoicePlan(order)`: satır tutarı `lineUnitPrice × quantity` (KDV dahil kabul, **canlıda `packageTotalPrice` ile karşılaştırılarak doğrulanır**), KDV oranı satırın `vatRate`'i, kargo satırı YOK (kargoyu satıcı öder), alıcı TC `11111111111`, `isCommercial` ise açılmaz ve "kurumsal alıcı: Paraşüt'ten elle kesin" der. Kişi her sipariş için yeni oluşturulur (Trendyol e-postaları maskeli/ortak olabilir, e-postayla birleştirmek farklı müşterileri karıştırır). Aynı atomik kilit deseni (`creating` → `draft`/`error`) ve "Yeniden dene". Mevcut `createDraftSalesInvoice` kullanılır.
- **Faturanın kesilmesi:** mevcut `syncParasutInvoices` `MarketplaceOrder` taslaklarını da tarar; kesilince rozet "Kesildi · No", PDF düğmesi (yalnız admin rotası).
- **Etiket:** tarayıcıda yazdırılan 10×15 cm (`@page size: 100mm 150mm`) etiket: alıcı adı, tam adres, telefon, il/ilçe, sipariş no, kargo firması, **takip no + Code128 barkod**, ürün özeti, gönderen (PN Parfüm / Pien Kozmetik, Silivri/İstanbul). Resmî MNG etiketinin yerini tutmaz, yardımcı adres etiketidir; barkod yalnız Trendyol'un verdiği `cargoTrackingNumber`'ı kodlar.

## Benim varsayımlarım (itiraz edilebilir)
1. `lineUnitPrice` satıcı indirimi sonrası KDV dahil birim fiyattır; Trendyol'un kendi indirimi (`lineTyDiscount`) faturaya dahildir. İlk gerçek siparişte toplam kontrol edilir; uyuşmazsa düzeltilir.
2. Sahip Trendyol mağaza bilgilerini Entegrasyonlar/Pazaryeri sekmesinden girer; kodda sabit anahtar yok.
3. Etiketteki gönderen adresi sitedeki bilinen adres (Yeni Sanayi Sit. E-Blok 9. Cad. No:8 Silivri/İstanbul).
4. Paraşüt şirketi tek (PİEN KOZMETİK) olduğundan fatura düğmesi mağaza ayrımı yapmaz.

## Doğrulama ölçütü
- Eşitleme: aynı paket iki kez eşitlenince tek kayıt kalır; bir mağazada hata diğerini durdurmaz.
- Fatura: aynı paket için iki fatura açılmaz; kurumsal alıcıda açılmaz; toplam siparişle uyuşur.
- Etiket: adres ve barkod doğru, 10x15 cm tek sayfa.
