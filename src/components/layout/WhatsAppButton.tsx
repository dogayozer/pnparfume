'use client';
import { useEffect, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { SITE } from '@/lib/siteMode';
import { useT } from '@/lib/i18n';

// Sağ alt köşede, ChatWidget'ın hemen üzerinde yer alan sabit WhatsApp sohbet butonu
export function WhatsAppButton() {
  const t = useT();
  // mk sitesinde numara ortam değişkeniyle verilir; admin bayrağı (TR paneli) beklenmez.
  const [enabled, setEnabled] = useState(SITE.mode === 'mk');
  useEffect(() => {
    if (SITE.mode === 'mk') return;
    fetch('/api/site-flags').then(r => r.json()).then(d => setEnabled(!!d.whatsapp)).catch(() => {});
  }, []);
  if (!enabled || !SITE.whatsappNumber) return null;
  const num = SITE.whatsappNumber;
  const msg = t(
    'Merhaba, PN Parfüm hakkında bilgi almak istiyorum.',
    'Hello, I would like information about PN Parfüm.',
    'مرحباً، أود الحصول على معلومات حول PN Parfüm.',
    'Здраво, би сакал информации за PN Parfüm.',
    'Përshëndetje, do të doja informacion për PN Parfüm.'
  );
  const whatsappUrl = `https://wa.me/${num}?text=${encodeURIComponent(msg)}`;
  const label = t('WhatsApp ile sohbet başlat', 'Start a WhatsApp chat', 'ابدأ محادثة واتساب', 'Започни разговор на WhatsApp', 'Nise bisedën në WhatsApp') + ` (+${num})`;

  return (
    <a
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label}
      className="fixed bottom-24 right-4 md:bottom-24 md:right-6 z-40 flex items-center gap-2 rounded-full bg-[#25D366] text-white px-4 py-3 shadow-lg hover:bg-[#1ebe5d] hover:scale-105 active:scale-95 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[#25D366]/60"
    >
      <MessageCircle size={22} className="shrink-0" />
      <span className="hidden sm:inline text-sm font-medium tracking-wide">
        WhatsApp
      </span>
    </a>
  );
}
