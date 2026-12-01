# Paraşüt fatura geri bildirimi — tasarım (2026-12-01)

## Amaç
Muhasebe Paraşüt'te taslağı resmî e-arşiv faturasına çevirince: admin panelinde "Kesildi" + fatura numarası + PDF, müşteri panelinde "Faturanı indir" görünsün. E-posta/SMS bildirimi YOK (sahip kararı).

## Kapsam
- Dahil: taslağı açılmış (`parasutStatus='draft'`) perakende siparişler; kayıtlı müşterinin kendi siparişi (müşteri paneli), admin paneli.
- Hariç: müşteriye e-posta/SMS, misafir (hesapsız) siparişlerin fatura indirmesi, iptal/iade faturası, kurumsal alıcı.

## Anti-hedefler
- Paraşüt'ün iç adresleri/kimlik bilgileri müşteriye asla gösterilmez; PDF siteden geçer.
- Bir müşteri başka müşterinin faturasını indiremez.
- Kod faturayı hiçbir koşulda kesmez/onaylamaz/iptal etmez (yalnız okur).

## Yaklaşım
Periyodik eşitleme (Vercel cron) + iki PDF rotası. Seçilmeyenler: webhook (Paraşüt'ün sunduğunu doğrulayamadım), her sayfa açılışında Paraşüt'e sormak (yavaş, limit riski).

## Tasarım
- **Şema (`Order`, yalnız ekleme):** `parasutInvoiceNo String?`, `parasutIssuedAt DateTime?` (dolu = resmî fatura kesildi).
- **`src/lib/parasutSync.ts`:** `syncParasutInvoices(deps?)`: `parasutStatus='draft' AND parasutIssuedAt IS NULL` siparişleri (en çok 50, en eski önce) Paraşüt'te sorgular; e-arşiv/e-fatura belgesi oluşmuşsa `parasutInvoiceNo` + `parasutIssuedAt` yazar. Sipariş başına hata yalıtılır, hiçbir şey throw etmez; sonuç `{ checked, issued, errors }`.
- **Cron:** `GET /api/cron/parasut-sync`, `CRON_SECRET` kontrolü (mevcut `hepsijet-sync` deseni), `vercel.json`'a saatlik (`0 * * * *`).
- **PDF:** `GET /api/admin/orders/[id]/invoice` (`requireAdmin`) ve `GET /api/orders/[id]/invoice` (müşteri Bearer oturumu; `order.customerId === oturum kullanıcısı` değilse 404). İkisi de Paraşüt'ten PDF'i alıp `application/pdf` olarak aktarır; fatura kesilmediyse 404.
- **Admin paneli:** rozet kesildiyse "Fatura: Kesildi · No" + "PDF" düğmesi (Bearer ile fetch → blob).
- **Müşteri paneli (`/profil`):** kesilmiş faturalı siparişte "Faturanı indir" düğmesi (Bearer ile fetch → blob). Sipariş API'si `parasutIssuedAt` varlığını döner, no/PDF adresini değil.

## Benim varsayımlarım (itiraz edilebilir)
1. Saatlik kontrol yeterli (anlık değil; muhasebe kestikten en çok ~1 saat sonra görünür).
2. Paraşüt'ün belge ilişkisi ve PDF uç noktası alan adları canlıda doğrulanır; ilk gerçek faturada hata olursa düzeltmesi tek dosyada.
3. Resmî fatura için test: muhasebenin ilk gerçek faturasıyla doğrulanır; test taslağı resmîleştirilmez (e-arşiv geri alınamaz).

## Doğrulama ölçütü
- Cron, kesilmiş faturayı bulunca siparişe no+zaman yazar; kesilmemiş taslak değişmez; aynı fatura iki kez işlenmez.
- Müşteri yalnız kendi siparişinin PDF'ini alır (başkasınınki 404, oturumsuz 401).
- Paraşüt kapalıyken cron hata verip diğer siparişleri etkilemez.
