# mk.pnparfume.com kurulum rehberi

Makedonya dağıtımcısının sitesi, ana siteyle **aynı koddan** çalışır; ayrı bir Vercel projesi, ayrı bir
Neon veritabanı ve `NEXT_PUBLIC_SITE_MODE=mk` ortam değişkeniyle ayrışır. Ana site (pnparfume.com) bu
değişkeni hiç görmez, davranışı değişmez. Şifre ve anahtarlar sohbete yazılmaz; hepsini siz Vercel
panelinde girersiniz.

## 1. Neon: boş veritabanı
1. Neon panelinde yeni bir proje/veritabanı açın (ör. `pnparfume-mk-db`). Canlı `pnparfume-db`'ye dokunmayın.
2. Bağlantı adresini (`DATABASE_URL`) kopyalayın; yalnızca Vercel'e yapıştıracaksınız.

## 2. Şemayı kurma (SQL ile; `db push` kullanılmaz)
Bu repoda şu komutla şema SQL'i üretilir (veritabanına bağlanmaz):

```powershell
npx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script > mk-schema.sql
```

`mk-schema.sql` dosyasının içeriğini Neon'un **SQL Editor** ekranında yeni veritabanında çalıştırın.
Sonradan şema değişirse aynı SQL farkı **iki veritabanına** da uygulanmalıdır (ana site + mk).

## 3. İkinci Vercel projesi
1. Vercel'de aynı GitHub deposundan (`dogayozer/pnparfume`, dal `main`) yeni bir proje ekleyin (ör. `pnparfume-mk`).
2. Ortam değişkenleri (değerleri siz girin):

| Ad | Açıklama |
|---|---|
| `NEXT_PUBLIC_SITE_MODE` | `mk` (zorunlu; build'e gömülür, değiştirince yeniden yayın gerekir) |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | Dağıtımcının WhatsApp numarası, yalnız rakam (örn. `38970123456`). Boşsa düğme çizilmez. |
| `NEXT_PUBLIC_SITE_URL` | `https://mk.pnparfume.com` |
| `DATABASE_URL` | Yeni Neon veritabanı adresi |
| `SESSION_SECRET` | Yeni, uzun rastgele değer (ana sitenkinden farklı) |
| `ADMIN_BOOTSTRAP_PASSWORD` | Dağıtımcının ilk admin şifresi (ilk girişten sonra değiştirilir) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | Dağıtımcının e-posta gönderim hesabı |
| `N8N_WEBHOOK_URL` | Dağıtımcının n8n akışı: bayilik/distribütör başvuruları (`dealership_lead`, `distributor_lead`) |
| `N8N_ORDER_WEBHOOK_URL` | Sipariş olayları (`cod_order`); boşsa `N8N_WEBHOOK_URL`'ye düşer |
| `N8N_WEBHOOK_SECRET` | n8n'in doğruladığı gizli başlık (`X-Webhook-Secret`) |

Bu projede **gerekmeyen** (tanımlamayın): `PAYTR_*`, `NETGSM_*`, `HEPSIJET_*`, Trendyol/Paraşüt anahtarları, Meilisearch ve yapay zekâ anahtarları (arama için gerekirse ayrıca konuşulur).

3. Vercel Analytics bu projede de açılabilir; Google Analytics/GTM mk sitesinde yüklenmez.

## 4. Alan adı
`mk.pnparfume.com` alt alanını yeni Vercel projesine ekleyin. DNS tarafında `mk` için Vercel'in verdiği
**CNAME** kaydını girin (alan adı sağlayıcınızda).

## 5. İlk admin girişi ve ürünler
1. `https://mk.pnparfume.com/admin` adresine `ADMIN_BOOTSTRAP_PASSWORD` ile girin; şifreyi değiştirin.
2. Ürünler: yönetim panelindeki Excel panelinden ürün listesini yükleyin (338 ürünün tamamı mı, dağıtımcının seçtiği alt küme mi: **sahibi + dağıtımcı karar verir**).
3. Fiyatlar **doğrudan MKD olarak** girilir (kur dönüşümü yoktur). Ürün başına perakende fiyatı MKD'dir.
4. Admin'de Entegrasyonlar sekmesinden yalnız e-posta (SMTP) ve WhatsApp açma/kapama anahtarlarını kontrol edin. Trendyol, Paraşüt ve HepsiJET sekmeleri bu sitede görünmez.

## 6. Kapıda ödeme test siparişi
1. Sitede bir ürünü sepete ekleyin; ödeme ekranında yalnız **Kapıda ödeme** seçeneği görünmelidir.
2. Ad, telefon, adres ve şehir ile siparişi tamamlayın. Admin siparişler listesinde `paymentMethod: cod` kaydı ve n8n'de `cod_order` olayı görünmelidir.
3. Kargo ücreti yoktur (dağıtımcı elle ayarlar), kupon alanı yoktur.

## 7. n8n akışı için webhook alanları
Gövde: `{ event, site, at, data }`; `site` değeri bu sitede `mk.pnparfume.com`.
- `dealership_lead` / `distributor_lead` (başvurular): form alanları `data` içinde.
- `cod_order`: `orderNumber`, `city`, `phone`, `totalAmount`.
Güvenlik başlığı `X-Webhook-Secret` (= `N8N_WEBHOOK_SECRET`).

## 8. Yayına almadan önce kontrol listesi
- [ ] Yasal sayfalar (gizlilik, iade, mesafeli satış): Makedonya hukukuna göre dağıtımcıdan alınıp eklenecek. Sepetteki onay kutusu şu an genel bir metin içerir, TR sözleşmesine bağlanmaz.
- [ ] Mk/sq çevirileri yerel konuşurla gözden geçirilecek (kodda `TASLAK` yorumu olanlar).
- [ ] Çevrilmemiş sayfalar (profil, hesap, yorumlar, test, asistan, bazı uzun metinler) şimdilik İngilizce görünür.
- [ ] Dağıtımcının e-posta adresi, WhatsApp numarası ve n8n adresi girildi; test başvurusu (bayilik formu) ulaştı.
- [ ] Kurumsal iletişim sayfasındaki adres/saat: bu sürümde PN Parfüm merkez bilgisini gösterir; dağıtımcının bilgisiyle değiştirilecekse söyleyin.
- [ ] Ürün fiyatları MKD, ürün seti netleşti.
- [ ] Ana site (`pnparfume.com`) etkilenmedi: açılışta Türkçe, TL ve kart ödemesi çalışıyor.
