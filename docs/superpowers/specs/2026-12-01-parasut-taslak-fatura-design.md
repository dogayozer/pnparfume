# Paraşüt taslak fatura entegrasyonu — tasarım (2026-12-01)

## Amaç
Ödemesi alınan perakende siparişler için Paraşüt'te kendiliğinden **taslak** satış faturası açılır; muhasebe Paraşüt'ten kontrol edip resmî e-arşiv faturasını keser. Hedef: muhasebenin siparişleri elle Paraşüt'e girmesini ortadan kaldırmak.

## Kapsam
- Dahil: perakende (bireysel) siparişler; kart (PayTR), TR havale onayı.
- Hariç (sonraya): vergi numaralı kurumsal alıcı, yurt dışı havale (ihracat faturası), resmî faturanın koddan kesilmesi, iade/iptal faturası.

## Anti-hedefler
- Kod hiçbir koşulda faturayı onaylamaz/kesmez (e-arşiv oluşturma yok).
- Paraşüt hatası siparişi, ödemeyi, SMS'i veya stok düşümünü asla bozmaz.
- Aynı sipariş için ikinci fatura açılmaz.

## Yaklaşım (seçildi: B)
Tek ortak fonksiyon `createParasutDraftInvoice(orderId)`; "ödendi" olan üç yer onu çağırır. Seçilmeyenler: A (üç yere dağınık doğrudan çağrı: çift fatura/unutma riski), C (n8n üzerinden: iş mantığı akışta kalır, hata takibi zor).

## Tasarım
- **Kimlik doğrulama (revize, 2026-12-01):** Paraşüt yalnız Authorization Code + PKCE (S256) sunar. Admin, panelde "Paraşüt'e bağlan" düğmesine basar → site `https://id.parasut.com/realms/parasut/protocol/openid-connect/auth` adresine (scope `openid offline_access`, `redirect_uri=https://pnparfume.com/api/parasut/callback`, `state`, `code_challenge`) yönlendirir → Paraşüt callback'e `code` ile döner → site token adresinden `access_token` + `refresh_token` alır. Refresh token tek satırlık `ParasutAuth` tablosunda **AES-256-GCM ile şifreli** saklanır (anahtar `SESSION_SECRET`'tan türetilir; o değişirse yeniden bağlanılır). Access token (~300 sn) kısa süre DB'de önbelleklenir; refresh'te dönen yeni refresh token hemen kaydedilir. Eşzamanlı yenilemede `invalid_grant` gelirse satır yeniden okunur, token değiştiyse bir kez yeni tokenla denenir. Bağlantı 30 gün kullanılmazsa/`invalid_grant` kalıcıysa panelde "Bağlantı koptu — yeniden bağlan" gösterilir; siparişler etkilenmez, fatura `error` olur.
- **Ortam değişkenleri:** `PARASUT_CLIENT_ID`, `PARASUT_CLIENT_SECRET`, `PARASUT_COMPANY_ID` (kullanıcı adı/şifre yok).
- **Callback güvenliği:** admin kimliği Bearer başlığıyla geldiği için tarayıcı yönlendirmesi taşıyamaz; bağlantı `POST /api/admin/parasut/connect` (admin) ile başlar ve tek kullanımlık, 10 dk geçerli `state` + `code_verifier` DB'ye yazılır. Callback yalnız bu `state`'i doğrulayarak token alır.
- **Veri modeli (Prisma, `Order`):** `parasutInvoiceId String?`, `parasutStatus String?` (`draft` | `error`), `parasutError String?`, `parasutAt DateTime?`.
- **Akış:** fonksiyon önce `parasutInvoiceId` doluysa çıkar; yoksa kişiyi (contact) bulur/oluşturur, taslak satış faturasını kalemleriyle açar, sonucu siparişe yazar. Hata olursa `parasutStatus=error` ve mesaj kaydedilir, sipariş etkilenmez.
- **Çağrı noktaları:** PayTR geri çağrısı (başarılı ödeme), admin havale onayı (`awaiting_transfer` → `paid`), varsa kullanımdaki eski `checkout/order` yolu (kullanım durumu planda doğrulanır). Hepsinde hata yutulur.
- **Admin paneli:** sipariş satırında fatura durumu (Taslak açıldı / Hata / Yok) ve hata durumunda "Yeniden dene" düğmesi.
- **Çift fatura koruması:** `parasutInvoiceId` kontrolü + `parasutStatus` için koşullu güncelleme (eşzamanlı iki çağrıda yalnızca biri ilerler).

## Benim varsayımlarım (itiraz edilebilir)
1. Alıcı TC'si `11111111111`, vergi dairesi boş; kişi tipi bireysel.
2. KDV %20; site fiyatları KDV dahil kabul edilir, Paraşüt'e net birim fiyat + KDV oranı gönderilir. Kargo ücreti ayrı kalem mi, siparişte var mı: planda koddan doğrulanır, ilk sürümde varsa tek kalem olarak eklenir.
3. Kişi tekilleştirme: e-posta ile mevcut kişi aranır, yoksa oluşturulur (e-posta yoksa sipariş numarasıyla anılan yeni kişi).
4. Paraşüt API alan adları ve uç noktaları uygulamadan önce resmî dokümandan teyit edilir; önce küçük bir gerçek istekle token ve taslak oluşturma denenir.

## Bu işe girmeyenler
Resmî fatura kesme, e-posta/PDF gönderimi, kurumsal müşteri, ihracat faturası, iade, eski siparişlere toplu geriye dönük fatura.

## Doğrulama ölçütü
- Test siparişi ödenince Paraşüt'te tek bir taslak fatura görünür, tutar/kalemler siparişle eşleşir.
- Aynı geri çağrı iki kez gelirse ikinci fatura açılmaz.
- Paraşüt kapalıyken sipariş yine "ödendi" olur, panelde "Hata" görünür, "Yeniden dene" ile taslak açılır.

## Doğrulanan API ayrıntıları (2026-12-01, devhub.parasut.com/oauth-rehberi)
- **Kimlik doğrulama password grant DEĞİL:** resmî rehber yalnız *Authorization Code + PKCE* akışını anlatır. Token adresi `https://id.parasut.com/realms/parasut/protocol/openid-connect/token`. Parametreler: `grant_type=authorization_code`, `client_id`, `client_secret` (gizli istemci), `code`, `redirect_uri` (başvuruda kayıtlı), `code_verifier`. İstemci bilgisi form alanı ya da `Authorization: Basic base64(id:secret)` olarak gönderilebilir.
- Yanıt: `access_token` (Bearer; `expires_in` şu an 300 sn, değeri okunmalı), `refresh_token` (en son dönen kullanılmalı; `refresh_expires_in` şu an 2.592.000 sn = 30 gün), `scope` (`openid offline_access`). Yenileme: `grant_type=refresh_token` + `client_id` + `client_secret` + `refresh_token`.
- API: `https://api.parasut.com/v4/{company_id}/…`, başlık `Authorization: Bearer <access_token>`; `company_id` = Paraşüt kayıt numarası.
- Sonuç: tasarımdaki "kullanıcı adı/şifre ile token" geçersiz. Bir kez tarayıcıda yetkilendirme gerekir; refresh token kalıcı saklanmalı (30 gün, her yenilemede yeni token döner).
- Kişi / satış faturası gövde alan adları dokümantasyon portalından okunamadı (sayfa JS ile yükleniyor); Task 1 denemesiyle canlı hesapta doğrulanacak.
