// Türkiye'ye özel entegrasyon rotaları (PayTR, HepsiJET, Trendyol, Paraşüt, Netgsm) mk sitesinde kapalıdır.
import { SITE, type SiteConfig } from './siteMode'

export function trOnlyGuard(site: SiteConfig = SITE): Response | null {
  return site.trIntegrations ? null : new Response(null, { status: 404 })
}

// Havale/EFT ile sipariş yalnız Türkiye sitesinde açıktır.
export function bankTransferGuard(site: SiteConfig = SITE): Response | null {
  return (site.paymentMethods as string[]).includes('bank_transfer') ? null : new Response(null, { status: 404 })
}
