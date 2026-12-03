import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'cdn.dsmcdn.com',
      },
      {
        protocol: 'http',
        hostname: 'cdn.dsmcdn.com',
      },
      {
        protocol: 'http',
        hostname: 'parfumtasarla.com',
      },
      {
        protocol: 'https',
        hostname: 'parfumtasarla.com',
      },
      {
        protocol: 'http',
        hostname: 'www.parfumtasarla.com',
      },
      {
        protocol: 'https',
        hostname: 'www.parfumtasarla.com',
      },
      {
        protocol: 'http',
        hostname: 'kasaptanetyiyelim.com',
      },
      {
        protocol: 'https',
        hostname: 'kasaptanetyiyelim.com',
      },
      {
        protocol: 'http',
        hostname: 'www.kasaptanetyiyelim.com',
      },
      {
        protocol: 'https',
        hostname: 'www.kasaptanetyiyelim.com',
      }
    ],
    unoptimized: true
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  // "Mix Parfüm Tasarımı" / "Kendi Kokunu Yarat" (Blend Engine) şimdilik kapalı: sayfalar
  // katalog'a geçici (307) yönlendiriliyor. Geri açmak için bu bloğu ve Navbar/ProductActions
  // /sitemap'teki işaretli yerleri geri alın. 5'li Keşif Kutusu (/mix/discovery-set) açık.
  async redirects() {
    return [
      { source: '/mix', destination: '/katalog', permanent: false },
      { source: '/mix/engine', destination: '/katalog', permanent: false },
    ]
  },
  // Güvenlik: önceden hiç özel header yoktu, sadece Vercel'in otomatik HSTS'i
  // vardı. X-Frame-Options/frame-ancestors (clickjacking), X-Content-Type-Options
  // (MIME sniffing) ve Referrer-Policy risksiz eklenebilir. CSP'de script-src
  // 'unsafe-inline' bilinçli bir taviz: layout.tsx GTM'i ve JSON-LD'yi inline
  // <script> ile enjekte ediyor (nonce tabanlı bir CSP daha sıkı olurdu ama
  // middleware + next/script entegrasyonunda ayrı bir değişiklik gerektirir) —
  // yine de script KAYNAKLARINI (hangi domainlerden script yüklenebileceğini)
  // ve frame-ancestors'ı kısıtlıyor, hiç CSP olmamasından çok daha iyi.
  // mk sitesinde /llms.txt, mk'ye özel dosyadan sunulur (TR dosyası TRY fiyatlı mağazayı anlatır).
  async rewrites() {
    return process.env.NEXT_PUBLIC_SITE_MODE === 'mk'
      ? { beforeFiles: [{ source: '/llms.txt', destination: '/llms-mk.txt' }], afterFiles: [], fallback: [] }
      : { beforeFiles: [], afterFiles: [], fallback: [] }
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://*.googletagmanager.com https://www.google-analytics.com https://www.paytr.com",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: blob: https: http:",
              "font-src 'self' data:",
              // GA4 ölçüm isteklerini analytics.google.com, bölgesel *.google-analytics.com,
              // www.google.com/g/collect ve stats.g.doubleclick.net'e gönderiyor — önceki
              // listede sadece www.google-analytics.com vardı ve Analytics verisi engelleniyordu.
              "connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://analytics.google.com https://*.googletagmanager.com https://www.google.com https://stats.g.doubleclick.net",
              // PayTR iframe'i kart doğrulamasında (3D Secure) bankaların kendi alan adlarına
              // yönleniyor; frame-src iframe'in sonraki yönlendirmelerini de denetlediği için
              // sadece paytr.com'a izin vermek ödeme ekranını kırıyordu ("üzgün sayfa" ikonu).
              // Banka alan adları sabit/öngörülebilir olmadığından tüm https çerçevelere izin veriliyor.
              "frame-src 'self' https:",
              "frame-ancestors 'self'",
            ].join('; '),
          },
        ],
      },
    ]
  },
};

export default nextConfig;
