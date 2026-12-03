// Yalnızca mk sitesinde (mk.pnparfume.com) yayımlanan Koku Rehberi makaleleri: Makedonya/Balkan pazarı, mağaza ek geliri, mevsim ve hediye.
// TR sitesinde görünmez (bkz. allArticles). Kaynak metin İngilizce; mk ve sq çevirileri aşağıdadır ve taslaktır:
// yayından önce ana dili konuşan biri okumalıdır.
// Marka güvenliği: gerçek tasarım/ilham markası adı geçmez; yalnızca PN ve Pien koleksiyonları anılır.
// Fiyat, minimum adet, kâr oranı, münhasırlık veya numune sözü verilmez; koşullar proje bazında görüşülür.
import type { Article } from '@/data/articles'
import { SITE } from '@/lib/siteMode'
import { articles } from '@/data/articles'

export const mkOnlyArticles: Article[] = [
  {
    slug: 'makedonija-parfemi-pazar-vodich',
    title: 'Perfume Brands in North Macedonia: A Practical Market Guide',
    excerpt: 'What shoppers in North Macedonia expect from a perfume, how local and imported brands differ, and what to check before choosing a brand or a supplier.',
    coverImage: '/blog-locations.jpg',
    date: 'December 4, 2026',
    readTime: '5 min read',
    content: `
## A Market Built on Gifts and Everyday Wear
Perfume in North Macedonia is bought for two main reasons: as a gift and as a daily signature scent. Gift seasons, weddings and family occasions drive a large share of purchases, while everyday buyers look for a scent that lasts through a long day and still feels fresh in warm weather.

### What Shoppers Look For
- **Longevity:** People compare how long a scent stays on the skin before they compare anything else.
- **Clear scent families:** Fresh, woody, floral, sweet and oriental are easy to understand; vague descriptions lose trust.
- **A fair price for the concentration:** Buyers learn quickly to ask whether a bottle is a light cologne or a richer eau de parfum or extrait.
- **Easy ordering:** Cash on delivery is familiar and trusted, and clear prices in euro make comparison simple.

### Local and Imported Brands
International names are well known, but their prices and their limited availability leave room for brands that offer a complete range at accessible prices. A good brand in this market is consistent: the same bottle quality, the same scent from one order to the next, and honest descriptions of notes and concentration.

### What to Check Before Choosing a Brand or Supplier
- **Range:** Does the brand cover women, men and unisex, and several scent families?
- **Concentration:** Is the essence level stated clearly for each line?
- **Presentation:** Bottle, box and label quality matter as much as the scent when the product is a gift.
- **Origin and experience:** A manufacturer with its own laboratory can keep quality steady across orders.
- **Support:** Clear communication in your own language, and clear terms agreed in writing.

### Where PN Parfüm Fits
PN Parfüm has produced perfume since 2002 at its own laboratory in Silivri, Istanbul, and offers 400 different fragrance options across the PN, Pien, Pien Creative, Pien Intense and Pien Luxury collections. Shops, dealers and distributors who want to work with the range can apply through the dealership and distributor forms on this site; pricing, quantities and terms are discussed after the application is reviewed.
    `,
  },
  {
    slug: 'parfem-kutok-dopolnitelen-prihod',
    title: 'Extra Income for Your Store: Adding a Perfume Corner',
    excerpt: 'How shops, pharmacies, cosmetics and gift stores can add perfume to their range, what makes a corner work, and how to start without a large commitment.',
    coverImage: '/blog-signature.jpg',
    date: 'December 4, 2026',
    readTime: '5 min read',
    content: `
## Why Perfume Suits an Existing Store
Perfume takes little shelf space, does not spoil, and suits the buyer who is already in your store for something else. It works as an add-on sale next to cosmetics, accessories, clothing, gifts or pharmacy and personal-care products, and it brings people back before holidays and gift occasions.

### What Makes a Perfume Corner Work
- **A small, curated range:** Start with a clear mix of women's, men's and unisex scents instead of a crowded wall.
- **Testing:** Customers buy what they can smell. Keep clean testers or small sample sizes available.
- **Gift-ready packaging:** Boxed bottles sell in gift seasons without extra work from your staff.
- **Simple explanations:** A short card per scent (fresh, woody, floral, sweet) helps staff and customers choose quickly.
- **Seasonal change:** Lighter, fresher scents for summer and richer ones for colder months keep the corner interesting.

### Start Small
You do not need to open a perfume shop. One shelf or one counter is enough to learn which scents your customers prefer, and you can widen the range as you see what sells.

### How PN Parfüm Can Work With a Store
PN Parfüm supplies wholesale to shops, dealers and distributors. The range covers 400 fragrance options in several collections, from everyday lines to the Pien Luxury extrait collection. We do not offer franchise or store-opening support; we supply the products, and the terms are agreed per project.

### Next Step
If you run a store and want to add perfume, send a dealership application on this site and tell us your store type, your city and the kind of customer you serve. We will review it and reply with the next steps.
    `,
  },
  {
    slug: 'balkan-parfemi-sezoni-podaroci',
    title: 'Perfume in the Balkans: Seasons, Gifts and Warm Weather',
    excerpt: 'Hot summers, family occasions and gift traditions shape how people in the Balkans buy perfume. A practical guide to choosing scents for the climate and the occasion.',
    coverImage: '/blog-sillage.jpg',
    date: 'December 4, 2026',
    readTime: '4 min read',
    content: `
## Scent Choice Follows the Climate
The Balkans have hot, dry summers and cold winters, and a perfume behaves differently in each. Heat makes scents stronger and spreads them faster, so a scent that feels pleasant in winter can feel heavy in July.

### Summer
- **Fresh and light:** Citrus, aquatic and light green notes feel clean in the heat.
- **Lighter application:** Fewer sprays are enough when the skin is warm.
- **Apply to pulse points:** Wrists and the back of the neck, away from direct sun on the skin.

### Autumn and Winter
- **Richer notes:** Woods, amber, spice and vanilla suit cold weather and evening wear.
- **Higher concentration:** An eau de parfum or extrait holds up well in colder, drier air.

### Gifts and Occasions
Perfume is a common gift for birthdays, weddings, name days, religious and family holidays, and the start of the year. For gifts, three things matter most: a presentation that looks complete, a scent that most people find pleasant, and a size that fits the occasion. When you do not know the recipient well, a balanced fresh or woody scent is a safer choice than a very sweet or very heavy one.

### Ordering From Abroad
For buyers in North Macedonia, cash on delivery and prices in euro make ordering simple. Our fragrance consultant Aura can suggest scents when you describe the occasion, the season and the notes you like.

### Explore the Range
PN Parfüm offers 400 fragrance options across the PN, Pien, Pien Creative, Pien Intense and Pien Luxury collections, with filters by gender, season and scent family in the catalog.
    `,
  },
]

type Text = { title: string; excerpt: string; content: string; date: string; readTime: string }

export const mkOnlyI18n: Record<'mk' | 'sq', Record<string, Text>> = {
  mk: {
    'makedonija-parfemi-pazar-vodich': {
      title: 'Брендови на парфеми во Македонија: практичен водич за пазарот',
      excerpt: 'Што очекуваат купувачите во Македонија од еден парфем, по што се разликуваат домашните и увезените брендови и што да проверите пред да изберете бренд или добавувач.',
      date: '4 декември 2026',
      readTime: '5 мин читање',
      content: `
## Пазар изграден на подароци и секојдневно носење
Парфемот во Македонија најчесто се купува од две причини: како подарок и како секојдневен препознатлив мирис. Подароците, свадбите и семејните прилики носат голем дел од купувањата, а секојдневните купувачи бараат мирис што трае цел ден и останува свеж и по топло време.

### Што бараат купувачите
- **Издржливост:** Луѓето најпрво споредуваат колку долго мирисот останува на кожата.
- **Јасни мирисни фамилии:** Свежо, дрвено, цветно, слатко и ориентално се лесно разбирливи; нејасните описи ја губат довербата.
- **Фер цена за концентрацијата:** Купувачите брзо учат да прашуваат дали шишето е лесна колоњска вода или посилна парфемска вода или екстракт.
- **Лесно нарачување:** Плаќањето при достава е познато и доверливо, а јасните цени во евра ја олеснуваат споредбата.

### Домашни и увезени брендови
Меѓународните имиња се добро познати, но нивните цени и ограничената достапност оставаат простор за брендови што нудат цела палета по достапни цени. Добриот бренд на овој пазар е доследен: ист квалитет на шишето, ист мирис од една до друга нарачка и искрени описи на нотите и концентрацијата.

### Што да проверите пред да изберете бренд или добавувач
- **Палета:** Дали брендот опфаќа женски, машки и унисекс мириси и повеќе мирисни фамилии?
- **Концентрација:** Дали нивото на есенција е јасно наведено за секоја линија?
- **Презентација:** Шишето, кутијата и етикетата се исто толку важни колку мирисот кога производот е подарок.
- **Потекло и искуство:** Производител со сопствена лабораторија може да го одржува квалитетот стабилен низ нарачките.
- **Поддршка:** Јасна комуникација на вашиот јазик и јасни услови договорени писмено.

### Каде се вклопува PN Parfüm
PN Parfüm произведува парфеми од 2002 година во сопствена лабораторија во Силиври, Истанбул, и нуди 400 различни мирисни опции низ колекциите PN, Pien, Pien Creative, Pien Intense и Pien Luxury. Продавници, дилери и дистрибутери што сакаат да работат со палетата можат да аплицираат преку формуларите за дилерство и дистрибуција на оваа страница; цените, количините и условите се договараат по прегледот на апликацијата.
      `,
    },
    'parfem-kutok-dopolnitelen-prihod': {
      title: 'Дополнителен приход за вашата продавница: парфемски кутак',
      excerpt: 'Како продавниците, аптеките, козметичките и подарок-продавниците можат да додадат парфеми во понудата, што го прави еден кутак успешен и како да започнете без голема обврска.',
      date: '4 декември 2026',
      readTime: '5 мин читање',
      content: `
## Зошто парфемот е погоден за постојна продавница
Парфемот зафаќа малку простор на полица, не се расипува и им одговара на купувачите што веќе се во вашата продавница за нешто друго. Работи како дополнителна продажба покрај козметика, додатоци, облека, подароци или аптекарски производи и производи за лична нега и ги враќа луѓето пред празниците и приликите за подароци.

### Што го прави парфемскиот кутак успешен
- **Мала, избрана палета:** Започнете со јасна мешавина од женски, машки и унисекс мириси наместо преполн ѕид.
- **Тестирање:** Клиентите купуваат она што можат да го помирисаат. Чувајте чисти тестери или мали примероци.
- **Подарок-пакување:** Шишињата во кутија се продаваат во сезоната на подароци без дополнителна работа за вашите вработени.
- **Едноставни објаснувања:** Мала картичка за секој мирис (свеж, дрвен, цветен, слаток) им помага на вработените и на клиентите да изберат брзо.
- **Сезонска промена:** Полесни, посвежи мириси за лето и побогати за постудените месеци го одржуваат кутакот интересен.

### Започнете мало
Не треба да отворате парфемска продавница. Една полица или еден пулт е доволен за да дознаете кои мириси ги претпочитаат вашите клиенти, а палетата можете да ја проширите кога ќе видите што се продава.

### Како PN Parfüm може да соработува со продавница
PN Parfüm снабдува на големо продавници, дилери и дистрибутери. Палетата опфаќа 400 мирисни опции во повеќе колекции, од секојдневни линии до екстракт колекцијата Pien Luxury. Не нудиме франшиза или поддршка за отворање продавници; ги обезбедуваме производите, а условите се договараат по проект.

### Следен чекор
Ако водите продавница и сакате да додадете парфеми, испратете апликација за дилерство на оваа страница и наведете го типот на вашата продавница, градот и видот клиенти што ги опслужувате. Ќе ја прегледаме и ќе ви одговориме со следните чекори.
      `,
    },
    'balkan-parfemi-sezoni-podaroci': {
      title: 'Парфемот на Балканот: сезони, подароци и топло време',
      excerpt: 'Жешките лета, семејните прилики и традициите за подароци влијаат врз тоа како луѓето на Балканот купуваат парфеми. Практичен водич за избор на мириси според климата и приликата.',
      date: '4 декември 2026',
      readTime: '4 мин читање',
      content: `
## Изборот на мирис го следи климатот
Балканот има жешки, суви лета и студени зими, а парфемот се однесува поинаку во секоја од нив. Топлината ги прави мирисите посилни и ги шири побрзо, па мирис што е пријатен во зима може да се почувствува тежок во јули.

### Лето
- **Свежо и лесно:** Агруми, аквати и лесни зелени ноти се чисти на топло.
- **Помалку прскање:** Помалку прскања се доволни кога кожата е топла.
- **Нанесете на пулсните точки:** Зглобовите и задниот дел од вратот, подалеку од директно сонце на кожата.

### Есен и зима
- **Побогати ноти:** Дрво, килибар, зачини и ванила одговараат на студеното време и вечерното носење.
- **Повисока концентрација:** Парфемска вода или екстракт добро се држи во постуден и посув воздух.

### Подароци и прилики
Парфемот е чест подарок за родендени, свадби, именденови, верски и семејни празници и за почетокот на годината. За подарок најважни се три работи: презентација што изгледа завршена, мирис што на повеќето им е пријатен и големина што одговара на приликата. Кога не го познавате добро примателот, избалансиран свеж или дрвен мирис е побезбеден избор од многу слатк или многу тежок.

### Нарачување од странство
За купувачите во Македонија, плаќањето при достава и цените во евра го прават нарачувањето едноставно. Нашиот консултант за мириси Aura може да предложи мириси кога ќе ја опишете приликата, сезоната и нотите што ги сакате.

### Истражете ја палетата
PN Parfüm нуди 400 мирисни опции низ колекциите PN, Pien, Pien Creative, Pien Intense и Pien Luxury, со филтри по пол, сезона и мирисна фамилија во каталогот.
      `,
    },
  },
  sq: {
    'makedonija-parfemi-pazar-vodich': {
      title: 'Markat e parfumeve në Maqedoninë e Veriut: udhëzues praktik i tregut',
      excerpt: 'Çfarë presin blerësit në Maqedoninë e Veriut nga një parfum, si ndryshojnë markat vendase nga ato të importuara dhe çfarë të kontrolloni përpara se të zgjidhni një markë ose furnizues.',
      date: '4 dhjetor 2026',
      readTime: '5 min lexim',
      content: `
## Një treg i ndërtuar mbi dhurata dhe veshje të përditshme
Parfumi në Maqedoninë e Veriut blihet kryesisht për dy arsye: si dhuratë dhe si aromë e përditshme dalluese. Stinët e dhuratave, dasmat dhe rastet familjare sjellin një pjesë të madhe të blerjeve, ndërsa blerësit e përditshëm kërkojnë një aromë që zgjat gjatë gjithë ditës dhe mbetet e freskët edhe në mot të ngrohtë.

### Çfarë kërkojnë blerësit
- **Qëndrueshmëri:** Njerëzit krahasojnë së pari sa gjatë qëndron aroma në lëkurë.
- **Familje të qarta aromash:** E freskët, e drunjtë, lulore, e ëmbël dhe orientale kuptohen lehtë; përshkrimet e paqarta humbasin besimin.
- **Çmim i drejtë për përqendrimin:** Blerësit mësojnë shpejt të pyesin nëse shishja është një kolonjë e lehtë apo një ujë parfumi ose ekstrakt më i pasur.
- **Porositje e lehtë:** Pagesa në dorëzim është e njohur dhe e besueshme, ndërsa çmimet e qarta në euro e bëjnë krahasimin të thjeshtë.

### Marka vendase dhe të importuara
Emrat ndërkombëtarë janë të njohur, por çmimet dhe disponueshmëria e kufizuar lënë hapësirë për marka që ofrojnë një gamë të plotë me çmime të arritshme. Një markë e mirë në këtë treg është e qëndrueshme: e njëjta cilësi e shishes, e njëjta aromë nga një porosi te tjetra dhe përshkrime të sinqerta të notave dhe përqendrimit.

### Çfarë të kontrolloni përpara se të zgjidhni një markë ose furnizues
- **Gama:** A mbulon marka aroma për gra, për burra dhe unisex, si dhe disa familje aromash?
- **Përqendrimi:** A është niveli i esencës i shprehur qartë për çdo linjë?
- **Prezantimi:** Shishja, kutia dhe etiketa janë po aq të rëndësishme sa aroma kur produkti është dhuratë.
- **Origjina dhe përvoja:** Një prodhues me laborator të vet mund ta mbajë cilësinë të qëndrueshme nga një porosi në tjetrën.
- **Mbështetja:** Komunikim i qartë në gjuhën tuaj dhe kushte të qarta të rënë dakord me shkrim.

### Ku përshtatet PN Parfüm
PN Parfüm prodhon parfume që nga viti 2002 në laboratorin e vet në Silivri, Stamboll, dhe ofron 400 opsione të ndryshme aromash në koleksionet PN, Pien, Pien Creative, Pien Intense dhe Pien Luxury. Dyqanet, dilerët dhe distributorët që duan të punojnë me gamën mund të aplikojnë përmes formularëve të dealerit dhe distribuimit në këtë faqe; çmimet, sasitë dhe kushtet diskutohen pas shqyrtimit të aplikimit.
      `,
    },
    'parfem-kutok-dopolnitelen-prihod': {
      title: 'Të ardhura shtesë për dyqanin tuaj: një cep parfumesh',
      excerpt: 'Si mund të shtojnë parfume në ofertë dyqanet, farmacitë, dyqanet e kozmetikës dhe të dhuratave, çfarë e bën një cep të funksionojë dhe si të filloni pa një angazhim të madh.',
      date: '4 dhjetor 2026',
      readTime: '5 min lexim',
      content: `
## Pse parfumi i përshtatet një dyqani ekzistues
Parfumi zë pak vend në raft, nuk prishet dhe i përshtatet blerësit që është tashmë në dyqanin tuaj për diçka tjetër. Funksionon si shitje shtesë pranë kozmetikës, aksesorëve, veshjeve, dhuratave ose produkteve të farmacisë dhe kujdesit personal dhe i kthen njerëzit para festave dhe rasteve për dhurata.

### Çfarë e bën një cep parfumesh të funksionojë
- **Gamë e vogël e zgjedhur:** Filloni me një përzierje të qartë aromash për gra, për burra dhe unisex në vend të një muri të stërmbushur.
- **Testimi:** Klientët blejnë atë që mund ta nuhasin. Mbani testues të pastër ose shishe të vogla mostër.
- **Paketim për dhuratë:** Shishet në kuti shiten në stinën e dhuratave pa punë shtesë për stafin tuaj.
- **Shpjegime të thjeshta:** Një kartë e shkurtër për çdo aromë (e freskët, e drunjtë, lulore, e ëmbël) i ndihmon stafin dhe klientët të zgjedhin shpejt.
- **Ndryshim sipas stinës:** Aroma më të lehta e më të freskëta për verën dhe më të pasura për muajt e ftohtë e mbajnë cepin interesant.

### Filloni i vogël
Nuk keni nevojë të hapni një dyqan parfumesh. Një raft ose një banak mjafton për të mësuar cilat aroma i pëlqejnë klientët tuaj, dhe gamën mund ta zgjeroni kur të shihni çfarë shitet.

### Si mund të punojë PN Parfüm me një dyqan
PN Parfüm furnizon me shumicë dyqane, dilerë dhe distributorë. Gama përfshin 400 opsione aromash në disa koleksione, nga linjat e përditshme deri te koleksioni ekstrakt Pien Luxury. Nuk ofrojmë franshizë ose mbështetje për hapjen e dyqaneve; ne furnizojmë produktet dhe kushtet merren vesh sipas projektit.

### Hapi tjetër
Nëse drejtoni një dyqan dhe doni të shtoni parfume, dërgoni një aplikim dealeri në këtë faqe dhe na tregoni llojin e dyqanit, qytetin dhe llojin e klientëve që shërbeni. Do ta shqyrtojmë dhe do t'ju përgjigjemi me hapat e radhës.
      `,
    },
    'balkan-parfemi-sezoni-podaroci': {
      title: 'Parfumi në Ballkan: stinët, dhuratat dhe moti i ngrohtë',
      excerpt: 'Verërat e nxehta, rastet familjare dhe traditat e dhuratave formësojnë mënyrën si blejnë parfume njerëzit në Ballkan. Një udhëzues praktik për zgjedhjen e aromave sipas klimës dhe rastit.',
      date: '4 dhjetor 2026',
      readTime: '4 min lexim',
      content: `
## Zgjedhja e aromës ndjek klimën
Ballkani ka vera të nxehta e të thata dhe dimra të ftohtë, dhe një parfum sillet ndryshe në secilën. Të nxehtit i bën aromat më të forta dhe i përhap më shpejt, kështu që një aromë e këndshme në dimër mund të ndihet e rëndë në korrik.

### Vera
- **E freskët dhe e lehtë:** Agrumet, notat ujore dhe ato të lehta të gjelbra ndihen të pastra në të nxehtë.
- **Më pak spërkatje:** Mjaftojnë më pak spërkatje kur lëkura është e ngrohtë.
- **Aplikoni në pikat e pulsit:** Kyçet e duarve dhe pjesa e pasme e qafës, larg diellit të drejtpërdrejtë mbi lëkurë.

### Vjeshta dhe dimri
- **Nota më të pasura:** Druri, qelibari, erëzat dhe vanilja i përshtaten motit të ftohtë dhe veshjes së mbrëmjes.
- **Përqendrim më i lartë:** Një ujë parfumi ose ekstrakt qëndron mirë në ajër më të ftohtë e më të thatë.

### Dhurata dhe raste
Parfumi është dhuratë e zakonshme për ditëlindje, dasma, festa fetare e familjare dhe për fillimin e vitit. Për një dhuratë, tri gjëra janë më të rëndësishme: një prezantim që duket i plotë, një aromë që shumicës i pëlqen dhe një madhësi që i përshtatet rastit. Kur nuk e njihni mirë marrësin, një aromë e ekuilibruar e freskët ose e drunjtë është zgjedhje më e sigurt se një aromë shumë e ëmbël ose shumë e rëndë.

### Porositje nga jashtë
Për blerësit në Maqedoninë e Veriut, pagesa në dorëzim dhe çmimet në euro e bëjnë porositjen të thjeshtë. Këshilltarja jonë e aromave Aura mund të sugjerojë aroma kur ta përshkruani rastin, stinën dhe notat që pëlqeni.

### Eksploroni gamën
PN Parfüm ofron 400 opsione aromash në koleksionet PN, Pien, Pien Creative, Pien Intense dhe Pien Luxury, me filtra sipas gjinisë, stinës dhe familjes së aromës në katalog.
      `,
    },
  },
}

// mk sitesinde ortak makaleler + yalnızca mk makaleleri; diğer modlarda yalnızca ortak makaleler.
export function allArticles(): Article[] {
  return SITE.mode === 'mk' ? [...articles, ...mkOnlyArticles] : articles
}
