// Ana sayfa SSS (AEO): hem görünen bölümde hem FAQPage JSON-LD'de aynı metin kullanılır.
// Yalnızca sitede doğrulanmış bilgiler yazılır; fiyat/kargo/iade vaadi eklenmez.
// mk ve sq metinler taslaktır; yayından önce ana dili konuşan biri okumalıdır.
export interface FaqText { q: string; a: string }
export interface FaqItem {
  tr: FaqText
  en: FaqText
  ar: FaqText
  mk: FaqText
  sq: FaqText
}

export const HOME_FAQ: FaqItem[] = [
  {
    tr: {
      q: 'PN Parfüm kimdir, parfümleri nerede üretiliyor?',
      a: "PN Parfüm (Pien Parfum), 2002'den beri İstanbul Silivri'deki merkez ofis ve laboratuvarında parfüm üreten 24 yıllık tecrübeli bir Türk parfüm üreticisidir. Laboratuvarımızda 400 farklı koku seçeneği bulunur.",
    },
    en: {
      q: 'Who is PN Parfüm and where are the perfumes made?',
      a: 'PN Parfüm (Pien Parfum) is a Turkish perfume manufacturer with 24 years of experience, producing since 2002 at its head office and laboratory in Silivri, Istanbul. Our laboratory offers 400 different fragrance options.',
    },
    ar: {
      q: 'من هي PN Parfüm وأين تُصنع العطور؟',
      a: 'PN Parfüm (Pien Parfum) شركة تركية لتصنيع العطور بخبرة 24 عامًا، تنتج منذ عام 2002 في مقرها ومختبرها في سيليفري بإسطنبول. يضم مختبرنا 400 خيار عطري مختلف.',
    },
    mk: {
      q: 'Кој е PN Parfüm и каде се произведуваат парфемите?',
      a: 'PN Parfüm (Pien Parfum) е турски производител на парфеми со 24 години искуство, кој произведува од 2002 година во своето седиште и лабораторија во Силиври, Истанбул. Нашата лабораторија нуди 400 различни мирисни опции.',
    },
    sq: {
      q: 'Kush është PN Parfüm dhe ku prodhohen parfumet?',
      a: 'PN Parfüm (Pien Parfum) është një prodhues turk parfumesh me 24 vjet përvojë, që prodhon që nga viti 2002 në zyrën qendrore dhe laboratorin e tij në Silivri, Stamboll. Laboratori ynë ofron 400 opsione të ndryshme aromash.',
    },
  },
  {
    tr: {
      q: 'Hangi parfüm koleksiyonlarınız var?',
      a: 'Sitede beş koleksiyon bulunur: PN (ana koleksiyon), Pien (275 koku), Pien Creative (25 özel koku), Pien Intense (81 koku) ve Pien Luxury (14 Extrait de Parfum). Koleksiyonlarda cinsiyet, mevsim ve koku ailesine göre filtreleme yapabilirsiniz.',
    },
    en: {
      q: 'Which perfume collections do you offer?',
      a: 'There are five collections: PN (main collection), Pien (275 fragrances), Pien Creative (25 special fragrances), Pien Intense (81 fragrances) and Pien Luxury (14 Extrait de Parfum). You can filter by gender, season and fragrance family in the collections.',
    },
    ar: {
      q: 'ما هي مجموعات العطور المتوفرة لديكم؟',
      a: 'تتوفر خمس مجموعات: PN (المجموعة الرئيسية) وPien (275 عطرًا) وPien Creative (25 عطرًا خاصًا) وPien Intense (81 عطرًا) وPien Luxury (14 عطرًا من نوع Extrait de Parfum). يمكنك التصفية في المجموعات حسب الجنس والموسم وعائلة العطر.',
    },
    mk: {
      q: 'Кои колекции на парфеми ги нудите?',
      a: 'Има пет колекции: PN (главна колекција), Pien (275 мириси), Pien Creative (25 специјални мириси), Pien Intense (81 мирис) и Pien Luxury (14 Extrait de Parfum). Во колекциите можете да филтрирате по пол, сезона и мирисна фамилија.',
    },
    sq: {
      q: 'Cilat koleksione parfumesh ofroni?',
      a: 'Ka pesë koleksione: PN (koleksioni kryesor), Pien (275 aroma), Pien Creative (25 aroma speciale), Pien Intense (81 aroma) dhe Pien Luxury (14 Extrait de Parfum). Në koleksione mund të filtroni sipas gjinisë, stinës dhe familjes së aromës.',
    },
  },
  {
    tr: {
      q: 'Bana uygun parfümü nasıl seçebilirim?',
      a: "Koku testimizi çözebilir, yapay zeka koku danışmanımız Aura'ya ruh halinizi, ortamınızı ve sevdiğiniz notaları anlatabilir veya 5'li Keşif Kutusu ile beş kokuyu 10 ml şişelerde deneyebilirsiniz.",
    },
    en: {
      q: 'How can I choose the right perfume for me?',
      a: 'Take our fragrance quiz, tell Aura (our AI fragrance advisor) about your mood, setting and favourite notes, or try five fragrances in 10 ml bottles with the 5-piece Discovery Box.',
    },
    ar: {
      q: 'كيف أختار العطر المناسب لي؟',
      a: 'يمكنك إجراء اختبار العطر، أو إخبار Aura مستشارنا الذكي بمزاجك وأجوائك ونوتاتك المفضلة، أو تجربة خمسة عطور في زجاجات 10 مل مع صندوق الاكتشاف الخماسي.',
    },
    mk: {
      q: 'Како да го изберам парфемот што ми одговара?',
      a: 'Можете да го направите нашиот тест за мириси или да ѝ кажете на Aura, нашиот советник за мириси со вештачка интелигенција, за вашето расположение, околина и омилени ноти.',
    },
    sq: {
      q: 'Si mund ta zgjedh parfumin që më përshtatet?',
      a: 'Mund të bëni testin tonë të aromave ose t\'i tregoni Aurës, këshilltares sonë të aromave me inteligjencë artificiale, për gjendjen tuaj shpirtërore, ambientin dhe notat e preferuara.',
    },
  },
  {
    tr: {
      q: 'Kendi parfüm markamı kurabilir miyim?',
      a: 'Evet. Koku seçimi, marka tescili yönlendirmesi, logo, şişe, kutu ve etiket tasarımı ile fason (private label) parfüm üretiminde destek veriyoruz. Kapsam, adet ve koşullar projeye göre görüşülür; ayrıntılar Girişimcilere Özel sayfasındadır.',
    },
    en: {
      q: 'Can I launch my own perfume brand?',
      a: 'Yes. We support fragrance selection, trademark registration guidance, logo, bottle, box and label design, and private-label contract manufacturing. Scope, quantities and terms are agreed per project; details are on our entrepreneurs page.',
    },
    ar: {
      q: 'هل يمكنني إطلاق علامتي العطرية الخاصة؟',
      a: 'نعم. نقدم الدعم في اختيار العطر وتوجيه تسجيل العلامة وتصميم الشعار والزجاجة والعلبة والملصق والتصنيع الخاص. يتم الاتفاق على النطاق والكميات والشروط حسب المشروع.',
    },
    mk: {
      q: 'Дали можам да направам сопствен бренд на парфеми?',
      a: 'Да. Поддржуваме избор на мирис, насоки за регистрација на бренд, дизајн на лого, шише, кутија и етикета, како и производство под приватна етикета. Обемот, количините и условите се договараат по проект.',
    },
    sq: {
      q: 'A mund të krijoj markën time të parfumit?',
      a: 'Po. Mbështesim zgjedhjen e aromës, udhëzimet për regjistrimin e markës, dizajnin e logos, shishes, kutisë dhe etiketës, si dhe prodhimin me markë private. Shtrirja, sasitë dhe kushtet merren vesh sipas projektit.',
    },
  },
  {
    tr: {
      q: 'Toptan alım, bayilik veya distribütörlük mümkün mü?',
      a: "Evet. Bayilik ve distribütörlük için sitemizde ayrı başvuru formları vardır. Başvurular ön taleptir; fiyat, minimum adet ve koşullar değerlendirme sonrası görüşülür. Franchise veya mağaza açma desteği sunulmaz.",
    },
    en: {
      q: 'Are wholesale, dealership or distributorship available?',
      a: 'Yes. There are separate application forms for dealership and distributorship. Applications are preliminary requests; pricing, minimum quantities and terms are discussed after review. Franchise or store-opening support is not offered.',
    },
    ar: {
      q: 'هل البيع بالجملة أو الوكالة أو التوزيع متاح؟',
      a: 'نعم. توجد نماذج طلب منفصلة للوكالة والتوزيع. الطلبات أولية، وتتم مناقشة الأسعار والحد الأدنى للكمية والشروط بعد المراجعة. لا نقدم دعمًا للامتياز التجاري أو فتح المتاجر.',
    },
    mk: {
      q: 'Дали е возможна големопродажба, дилерство или дистрибуција?',
      a: 'Да. На нашата страница има посебни формулари за дилерство и дистрибуција. Апликациите се прелиминарни барања; цените, минималните количини и условите се договараат по прегледот. Не нудиме поддршка за франшиза или отворање продавници.',
    },
    sq: {
      q: 'A është i mundur shitja me shumicë, dealeri apo distribuimi?',
      a: 'Po. Në faqen tonë ka formularë të veçantë për dealer dhe distribuim. Aplikimet janë kërkesa paraprake; çmimet, sasitë minimale dhe kushtet diskutohen pas shqyrtimit. Nuk ofrojmë mbështetje për franshizë ose hapje dyqanesh.',
    },
  },
]
