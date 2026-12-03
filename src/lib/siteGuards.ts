// Türkiye'ye özel entegrasyon rotaları (PayTR, HepsiJET, Trendyol, Paraşüt, Netgsm) mk sitesinde kapalıdır.
import { SITE, type SiteConfig } from './siteMode'

export function trOnlyGuard(site: SiteConfig = SITE): Response | null {
  return site.trIntegrations ? null : new Response(null, { status: 404 })
}
