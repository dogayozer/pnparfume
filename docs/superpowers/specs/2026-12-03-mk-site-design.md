# mk.pnparfume.com — Makedonya sitesi tasarımı

Tarih: 2026-12-03. Durum: onay bekliyor.

## Amaç ve neden
Makedonya'daki dağıtımcının kullanacağı, Makedonca ve Arnavutça konuşan müşterilere
hitap eden ayrı bir PN Parfüm sitesi. Ana site (pnparfume.com, Türkiye) ile aynı kod,
ama kendi verisi, admini, ödeme kuralı, WhatsApp numarası ve n8n akışı olacak.
Mağaza (ürün, sepet, sipariş) tam açık; bayilik, satış noktası ve dijital bayilik
başvuruları da bu sitede toplanır. (Sahip kararı: ana sitenin tamamı mk/sq dilinde açılır.)

## Hedefler
- `mk.pnparfume.com` adresinde Makedonca (mk), Arnavutça (sq) ve İngilizce çalışan mağaza.
- Ayrı admin, ayrı veritabanı: dağıtımcı kendi siparişlerini ve başvurularını görür.
- Ödeme: yalnızca kapıda ödeme. Fiyatlar MKD (yanında isteğe bağlı EUR).
- Bayilik/distribütör/B2B formları dağıtımcının e-postasına, WhatsApp numarasına ve
  kendi n8n akışına gider.

## Hedef dışı
- Ana sitenin (Türkiye) davranışının değişmesi. Canlı veritabanına dokunulmaz.
- Çok kiracılı tek uygulama (raftaki "dijital bayilik" planı) bu işin kapsamında değil.
- Kart ödemesi, havale, otomatik kargo etiketi: ilk sürümde yok.

## Kısıtlar
- Canlı Neon veritabanında `db push` yasak; yeni DB'ye şema SQL ile kurulur.
- Müşteriye görünen yerde ilham alınan marka adı yazılmaz (yalnız `PN {kod}`).
- Ana siteye yükleme/yayın yalnız sahibin onayıyla; `master` dalı push edilmez.
- Mevcut `t('tr','en','ar')` altyapısı korunur; mevcut sayfaların davranışı bozulmaz.

## Yaklaşımlar
- **A (seçildi):** aynı depodan ikinci bir Vercel projesi + ikinci Neon veritabanı;
  `SITE_MODE=mk` ortam değişkeni farkları belirler. Ana siteden tam yalıtım, küçük kod farkı.
  Bedeli: iki yayını güncel tutmak ve şema değişikliğini iki DB'ye uygulamak.
- B: tek uygulamada çok kiracı (`tenantId`). Canlı DB'de her tablo değişir; riskli, reddedildi.
- C: ayrı depoya kopya. Kod zamanla ayrışır; reddedildi.

## Tasarım (A)

**1. Site modu.** `src/lib/siteMode.ts`: `SITE_MODE` (`tr` varsayılan | `mk`) okur ve
özellikleri tek yerden verir: kullanılabilir diller, para birimi, ödeme yöntemleri,
Türkiye'ye özel entegrasyonlar açık mı. Ana sitede değişken yoktur, davranış aynı kalır.

**2. Diller.** `Lang` tipine `mk` ve `sq` eklenir. `t()` ek parametrelerle genişler
(`t(tr, en, ar, mk, sq)`); eksik çeviri sırasıyla İngilizceye düşer, böylece mevcut
68 çağrı bozulmadan kalır ve çeviri kademeli doldurulur. Mağaza ve kurumsal sayfaların
metinleri mk/sq olarak eklenir. `mk` modunda dil menüsü mk, sq, en gösterir; varsayılan mk.
Middleware'deki Türkiye-dışı→İngilizce yönlendirmesi `mk` modunda kapalıdır; çerez
`pn_lang` mk | sq | en kabul eder. `/en`, `/ar` kurumsal sayfaları mk modunda
mk/sq/en karşılıklarına bağlanır (yeni `/mk`, `/sq` yol ağaçları ya da ortak bileşen:
yapıcının kararı, mevcut `/en` `/ar` desenine uyarak).

**3. Ödeme ve sipariş.** `paymentMethod` alanına `cod` değeri eklenir (şema değişikliği
yok: alan serbest metin). Sipariş akışı mevcut `api/orders/international` rotasını örnek
alan yeni bir kapıda ödeme rotasıdır; fiyatlar sunucuda yeniden hesaplanır, kupon ilk
sürümde yok. PayTR rotaları `mk` modunda 404/devre dışıdır. Sepet ve ödeme sayfası
`mk` modunda yalnız kapıda ödeme sunar; teslimat adresi alanları Makedonya'ya uyarlanır
(il/şehir, posta kodu serbest).

**4. Para birimi ve fiyat.** Fiyat veritabanında MKD olarak tutulur (ürün başına
fiyat, dönüşüm formülü yok): admin ilk kurulumda ürün fiyatlarını MKD girer ya da
Excel ile yükler (var olan ProductExcelPanel kullanılır). Arayüzde para biçimi
`siteMode`'dan gelir (TL → MKD, KDV satırı yok).

**5. Entegrasyonlar.** `mk` modunda kapalı: PayTR, HepsiJET, Netgsm, Trendyol, Paraşüt,
Aura'nın TR'ye özel metinleri. Admin sekmeleri (Trendyol, Paraşüt, HepsiJET) gizlenir.
Açık kalanlar: SMTP e-postası, n8n bildirimi (`N8N_*` ve admin ayarları ile, kendi
URL'si), WhatsApp düğmesi (yeni numara, admin açma/kapama anahtarı mevcut), banka
bilgisi yok.

**6. Başvurular.** Bayilik, distribütör, B2B formları aynı API'leri kullanır; varış
e-postası, WhatsApp ve n8n adresi ortam değişkeni/admin ayarından okunur, `mk` projesinde
dağıtımcının değerleridir. Form metinleri mk/sq/en çevrilir.

**7. Admin.** Aynı admin arayüzü, ayrı DB ve ayrı `SESSION_SECRET` / admin şifresi.
İlk sürümde Türkiye'ye özel sekmeler gizlidir. Dağıtımcıya kendi admin hesabı verilir.

**8. Yayın.** İkinci Vercel projesi (aynı GitHub deposu, `main` dalı), alan adı
`mk.pnparfume.com` (DNS CNAME kaydını sahip ekler), ortam değişkenleri sahip tarafından
girilir (şifre/anahtarlar sohbette yazılmaz). Yeni Neon veritabanına şema, repodaki
şemadan üretilen SQL ile kurulur.

## Test ölçütleri
- `siteMode` birim testleri: tr varsayılan, mk özellikleri.
- `t()` düşme sırası: eksik mk/sq İngilizceye, o da Türkçeye düşer.
- Kapıda ödeme sipariş rotası: sunucu fiyat hesabı, hız sınırı, geçersiz girdi.
- `mk` modunda PayTR/HepsiJET rotaları kapalı; `tr` modunda değişmemiş.
- Mevcut test paketi (167 test) geçmeye devam eder.

## Yapıcıya bırakılanlar
Çeviri taslak metinlerinin yazımı (yerel konuşurla gözden geçirilecek), `/mk` `/sq`
yol yapısı, ortak form bileşeninin biçimi.

## Benim kararlarım (kontrol edin)
- Yalnız kapıda ödeme, kupon yok, kargo dağıtımcıda elle.
- Fiyat doğrudan MKD olarak girilir (kur dönüşümü yok).
- Eksik çeviri İngilizceye düşer.
- Türkiye'ye özel admin sekmeleri mk'de gizli.

## Sahibin yanıtı gerekenler
1. Ürün seti: 338 ürünün tamamı mı, dağıtımcının seçtiği alt küme mi?
2. Fiyatlar kim, ne zaman girer (MKD)? Excel hazır mı?
3. Dağıtımcının e-posta adresi, WhatsApp numarası ve n8n adresi (gizli değerler sohbete
   yazılmaz, Vercel'e sahibi girer).
4. Yasal metinler (gizlilik, iade, mesafeli satış): Makedonya hukukuna göre dağıtımcıdan mı?
5. Mk/sq çevirilerini yerel biri gözden geçirecek mi?
