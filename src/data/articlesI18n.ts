// Koku Rehberi (Keşfet) makalelerinin çevirileri. Kaynak metin articles.ts içinde Türkçe;
// burada yalnızca mk / sq / en var (ar ve tr Türkçe kaynağa düşer).
// Biçim, articles.ts'tekiyle aynıdır: "## " başlık, "### " alt başlık, "- " madde, "**..:**" kalın etiket.
// mk ve sq metinler taslaktır; yayından önce ana dili konuşan biri okumalıdır.
import { mkOnlyI18n } from '@/data/articlesMk'

export type ArticleLang = 'mk' | 'sq' | 'en'
export type ArticleText = { title: string; excerpt: string; content: string; date: string; readTime: string }

export const articleI18n: Record<ArticleLang, Record<string, ArticleText>> = {
  en: {
    'imza-kokunuzu-nasil-secersiniz': {
      title: 'How to Choose Your Signature Scent (An AI-Analysis Approach)',
      excerpt: 'Choosing a perfume is not only about smelling good; it is a powerful message sent to the subconscious. Discover the science of finding your own signature scent.',
      date: 'August 12, 2026',
      readTime: '4 min read',
      content: `
## AI Analysis and the Scent Connection
The human brain processes scent in the limbic system, which governs emotion and memory directly. Unlike sight or hearing, scent reaches our subconscious without passing through filters. That is why a perfume can change what people around you think of you within seconds.

### Choosing Notes That Suit Your Character
**1. If You Want to Project a Leading, Authoritative Profile:**
Woody notes (cedar, vetiver, sandalwood) and light leather touches evoke trustworthiness and solidity. Turn to these notes for business meetings or formal invitations.

**2. A Dynamic, Energetic First Impression:**
Citrus notes (bergamot, lemon, grapefruit) stimulate the brain and tell the person in front of you that you are energetic, young and innovative. A perfect choice for mornings or after sport.

**3. Mysterious and Attractive:**
Oriental notes (vanilla, amber, spices) add warmth and mystery. According to AI-analysis research, slightly sweet and spicy scents spark curiosity and increase memorability. Choose these notes for evenings out.

### What Is a Signature Scent?
A signature scent is the scent profile that makes people remember you when you enter or leave a room. You do not have to use a single perfume, but if your perfumes share a *common base note* (for example, they always contain musk or always patchouli), the brain matches you with one single scent memory.
`,
    },
    'mekanlara-gore-parfum-kullanim-rehberi': {
      title: 'A Guide to Wearing Perfume by Setting',
      excerpt: 'At the office, on a first date or at a nightclub... Which scent family should you choose in each setting? Here is perfume selection by the psychology of the environment.',
      date: 'August 14, 2026',
      readTime: '5 min read',
      content: `
## Every Setting Has Its Own Language
Just as you choose your clothes according to where you are going, you should choose your perfume the same way. The wrong perfume in the wrong place is like "going to a funeral in loud colours".

### 1. Office and Work Environment
At work you share a crowded space. Heavy oriental, overly sweet or dominant floral scents can disturb your colleagues.
- **Recommended:** Fresh, clean and minimal scents (aquatic notes, green tea, light citrus or clean woody notes).
- **The Message It Sends:** "I am professional, careful and respectful."

### 2. First Date (Romantic)
On a first date the aim is to make the other person want to come closer without overwhelming them. A very heavy scent (a perfume with very high sillage) can build an invisible wall between you.
- **Recommended:** Warm, inviting scents that stay close to the skin (light vanilla, elegant white flowers, soft musk).
- **The Message It Sends:** "I am warm, trustworthy and charming."

### 3. Nightclub / Party
Competition is high here. You need to be noticed among other perfumes, cigarette smoke and high energy.
- **Recommended:** High-sillage, sweet, spicy or intense oriental scents (oud, intense amber, tonka bean, intense leather).
- **The Message It Sends:** "I am confident, bold and I am here!"

### 4. Gym
When you exercise your body temperature rises and perfume evaporates much faster than normal.
- **Recommended:** Only very light deodorants or citrus-based, very volatile and fresh scents. Never spray a heavy perfume!
`,
    },
    'koku-piramidi-nedir': {
      title: 'What Is the Fragrance Pyramid? The Secret of Top, Heart and Base Notes',
      excerpt: 'Why does a perfume smell different the moment you spray it and hours later? We look at the Fragrance Pyramid, the foundation of perfume design.',
      date: 'August 10, 2026',
      readTime: '3 min read',
      content: `
## Perfume Is a Living Chemistry
When you spray perfume it changes over time, develops and goes on a journey on your skin. This is because a perfume is a blend of aromas with different levels of volatility. In the world of scent this is called the **Fragrance Pyramid**.

### 1. Top Notes (0 - 15 Minutes)
This is the first scent you smell the moment you spray. Its molecules are the lightest and fastest to evaporate.
- **Role:** To create the first impression and sell the perfume.
- **Character:** Citrus (lemon, bergamot), fruits and light green notes belong to this group. Very lively, but they disappear quickly.

### 2. Heart (Middle) Notes (15 Minutes - 4 Hours)
This is the part that appears after the top notes have gone and defines the true "character" of the perfume. It is the perfume's signature.
- **Role:** To form the main theme of the perfume and soften the transition to the base notes.
- **Character:** Flowers (rose, jasmine, lavender), spices (cinnamon, cardamom) and some green notes sit on this level.

### 3. Base Notes (4 Hours - 24+ Hours)
These are the heaviest molecules, which give the perfume its longevity and stay longest on your skin. Usually it is the light, warm scent that remains on your clothes hours after spraying.
- **Role:** To increase the perfume's longevity and fix the scent to the skin (fixative).
- **Character:** Woody notes (cedar, sandalwood), amber, vanilla, musk and leather notes belong to this group.

*When trying a perfume, do not fall for the charm of the top notes right away. Let the perfume stay on your skin for at least 30 minutes and see how the heart notes harmonise with your skin chemistry.*
`,
    },
    'pahali-parfum-daha-mi-kalicidir': {
      title: 'Is an Expensive Perfume Always Longer-Lasting? (The Longevity Paradox)',
      excerpt: 'The belief that "the higher the price, the longer it lasts" is largely an illusion. We unravel the economic secrets of perfume chemistry.',
      date: 'August 15, 2026',
      readTime: '4 min read',
      content: `
## The Political Economy of the Longevity Paradox
Although consumers expect perfumes with a high retail price to stay on the skin proportionally longer, in the fragrance industry there is no direct correlation between pricing strategy and the physical volatility of molecules.

**The equation "expensive equals long-lasting" is largely an illusion.** What sets a perfume's shelf price is not the thermodynamic structure of the formula but brand positioning, the value placed on creative work and the use of rare botanical extracts.

## Luxury and Volatility
Take, for example, a completely natural and very costly pure citrus oil (bergamot or pure lemon). The molecules of these oils are physically very light. They must obey the laws of thermodynamics; with body heat and gas diffusion they evaporate and vanish in only 2 hours.

In contrast, molecules with huge carbon chains produced synthetically in the laboratory (synthetic musks such as Galaxolide and Ambroxan) are incredibly cheap compared with natural raw materials. These materials, costing pennies per millilitre, can stay on fabric or skin for weeks.

**In short:** Longevity is not a luxury indicator tied to the price tag or the prestige of the brand, but a simple physical-chemistry matter based on the mass and weight of the synthetic polymers and heavy molecules added to the formula.
`,
    },
    'ten-uyumu-ve-sebum-etkilesimi': {
      title: 'The Science Behind "Skin Chemistry": Sebum and Skin Lipids',
      excerpt: 'Why does the same perfume smell completely different on two people and last for different lengths of time? The secret of skin biochemistry and diffusion.',
      date: 'August 16, 2026',
      readTime: '5 min read',
      content: `
## Human Skin and Evaporation Kinetics
The evaporation profile of perfume molecules is not a static value that depends only on the mass of the molecule. The most critical factor dictating the diffusion rate (how the scent spreads and fades) is the unique biochemical structure of the skin the perfume touches.

The scientific reality behind the popular concept of **"skin chemistry"** between individuals rests on the skin's hydrolipidic acid mantle, its surface temperature and sebum (oil) production.

## Dry Skin vs. Oily Skin
The overwhelming majority of aromatic molecules in fragrance formulas are lipophilic (they like to dissolve in oil). This chemical affinity directly determines how long the molecules hold on to the skin surface.

- **Dry Skin:** When perfume is sprayed on dry skin, the scent molecules evaporate quickly into the atmosphere because they cannot find enough oil or moisture barrier (lipid film) to cling to.
- **Oily Skin:** On well-moisturised skin or skin with high sebum production, scent molecules form strong bonds (van der Waals interactions) with the carbon-chain lipids on the skin surface. An oily skin substrate acts almost like a **natural fixative**, so the release of scent over time is much more gradual and balanced.

If your skin is dry, using an unscented body lotion before spraying your perfume will extend its life remarkably.
`,
    },
    'parfum-yayilimini-silaji-artirmak': {
      title: 'Maximising Perfume Projection (Sillage)',
      excerpt: 'Why do we spray perfume on pulse points? Environmental factors, heat transfer and the secrets that make a scent more noticeable.',
      date: 'August 17, 2026',
      readTime: '3 min read',
      content: `
## Heat Transfer and Preparation Kinetics
The vapour pressure of molecules rises exponentially with the temperature of the system. This is the main reason consumers are advised to apply perfume to **"pulse points"** such as the neck, wrists or behind the ears.

In these areas of the body the arteries are very close to the skin surface, and the body heat they give off transfers high thermal (kinetic) energy to scent molecules, instantly maximising their spread into the surroundings (sillage).

## The Price of Thermodynamics
But thermodynamics has a price: although high temperature lets a perfume spread over a much wider area, it raises the evaporation rate so much that it **shortens the perfume's life (longevity)** and causes the notes to tire quickly.

To prevent this rapid depletion, perfume professionals use these methods:
- **Occlusive Agents:** Forming a thin film barrier on the skin that prevents moisture evaporation (applying unscented creams based on petroleum jelly or mineral oil).
- **Moisturising Agents:** Applying lotions containing glycerin, urea or lactic acid (AHA) to create a thick reservoir on the skin where scent molecules can be trapped.

In this way the scent molecules are kept from escaping quickly through the microscopic cracks of dry skin, and both high projection and long-lasting longevity are achieved.
`,
    },
  },
  mk: {
    'imza-kokunuzu-nasil-secersiniz': {
      title: 'Како да го изберете вашиот препознатлив мирис (пристап со анализа на вештачка интелигенција)',
      excerpt: 'Изборот на парфем не е само да мириснете убаво; тоа е силна порака испратена до потсвеста. Откријте ги научните тајни за пронаоѓање на вашиот препознатлив мирис.',
      date: '12 август 2026',
      readTime: '4 мин читање',
      content: `
## Анализа со вештачка интелигенција и врската со мирисот
Човечкиот мозок го обработува мирисот во лимбичкиот систем, кој директно управува со емоциите и меморијата. За разлика од видот или слухот, мирисот стигнува до нашата потсвест без да помине низ филтри. Затоа еден парфем може за секунди да го промени мислењето што другите го имаат за вас.

### Избор на ноти што одговараат на вашиот карактер
**1. Ако сакате да оставите впечаток на лидер и авторитет:**
Дрвените ноти (кедар, ветивер, сандалово дрво) и ненаметливиот допир на кожа будат чувство на доверба и цврстина. Посегнете по нив за деловни состаноци или свечени прилики.

**2. Динамичен и енергичен прв впечаток:**
Цитрусите (бергамот, лимон, грејпфрут) го стимулираат мозокот и му порачуваат на соговорникот дека сте енергични, млади и иновативни. Совршен избор за утрото или по спорт.

**3. Тајновито и привлечно:**
Ориенталните ноти (ванила, килибар, зачини) носат топлина и мистерија. Според истражувањата од анализата со вештачка интелигенција, малку слатките и зачинети мириси будат љубопитност и го зголемуваат паметењето. Изберете ги за вечерен излез.

### Што е препознатлив мирис?
Препознатлив мирис е мирисниот профил по кој луѓето ве паметат кога влегувате или излегувате од просторија. Не мора да користите само еден парфем, но ако вашите парфеми имаат *заедничка базна нота* (на пример, секогаш содржат мошус или секогаш пачули), мозокот ве поврзува со една единствена мирисна меморија.
`,
    },
    'mekanlara-gore-parfum-kullanim-rehberi': {
      title: 'Водич за користење парфем според околината',
      excerpt: 'Во канцеларија, на прв состанок или во ноќен клуб... Која мирисна фамилија да ја изберете во која околина? Ете го изборот на парфем според психологијата на просторот.',
      date: '14 август 2026',
      readTime: '5 мин читање',
      content: `
## Секоја околина има свој јазик
Како што облеката ја бирате според местото каде одите, така треба да го бирате и парфемот. Погрешен парфем на погрешно место е како „одење на погреб во облека со викачки бои“.

### 1. Канцеларија и деловна средина
На работа делите преполн простор. Тешки ориентални, премногу слатки или доминантни цветни мириси можат да им пречат на колегите.
- **Препорачано:** Свежи, чисти и минималистички мириси (акватични ноти, зелен чај, лесни цитруси или чисти дрвени ноти).
- **Пораката што ја праќа:** „Професионален сум, внимателен и почитувам.“

### 2. Прв состанок (романтичен)
На првиот состанок целта е другата личност да посака да се доближи, а не да ја задушите. Многу тежок мирис (парфем со многу висока силаж) може да изгради невидлив ѕид меѓу вас.
- **Препорачано:** Топли и привлечни мириси што остануваат блиску до кожата (лесна ванила, елегантни бели цвеќиња, мек мошус).
- **Пораката што ја праќа:** „Сум топол, доверлив и воодушевувачки.“

### 3. Ноќен клуб / забава
Тука конкуренцијата е голема. Треба да се забележите меѓу другите парфеми, чадот од цигари и високата енергија.
- **Препорачано:** Мириси со висока силаж, слатки, зачинети или интензивни ориентални (уд, интензивен килибар, тонка зрно, интензивна кожа).
- **Пораката што ја праќа:** „Сигурен сум, храбар и тука сум!“

### 4. Теретана
Додека вежбате, телесната температура расте и парфемот испарува многу побрзо од вообичаеното.
- **Препорачано:** Само многу лесни дезодоранси или цитрусни, многу испарливи и свежи мириси. Никогаш не прскајте тежок парфем!
`,
    },
    'koku-piramidi-nedir': {
      title: 'Што е мирисната пирамида? Тајната на горните, средните и базните ноти',
      excerpt: 'Зошто парфемот мирис поинаку во моментот на прскање отколку по неколку часа? Ја разгледуваме мирисната пирамида, основата на дизајнот на парфемите.',
      date: '10 август 2026',
      readTime: '3 мин читање',
      content: `
## Парфемот е жива хемија
Кога ќе испрскате парфем, тој со време се менува, се развива и патува по вашата кожа. Причината е што парфемите се составени од арома со различни нивоа на испарливост. Во светот на мирисите ова се вика **мирисна пирамида**.

### 1. Горни (врвни) ноти (0 - 15 минути)
Тоа е првиот мирис што го чувствувате штом ќе прскате. Нивните молекули се најлесни и најбргу испаруваат.
- **Улога:** Да остават прв впечаток и да го „продадат“ парфемот.
- **Карактер:** Овде спаѓаат цитрусите (лимон, бергамот), овошјето и лесните зелени ноти. Многу се живи, но брзо исчезнуваат.

### 2. Средни (срцеви) ноти (15 минути - 4 часа)
Тоа е делот што се појавува откако горните ноти ќе испарат и го одредува вистинскиот „карактер“ на парфемот. Тој е потписот на парфемот.
- **Улога:** Да ја формираат главната тема на парфемот и да го омекнат преминот кон базните ноти.
- **Карактер:** На ова ниво се цвеќињата (роза, јасмин, лаванда), зачините (цимет, кардамон) и некои зелени ноти.

### 3. Базни ноти (4 часа - 24+ часа)
Тоа се најтешките молекули кои му даваат траење на парфемот и најдолго остануваат на кожата. Обично тоа е лесниот и топол мирис што останува на облеката часови по прскањето.
- **Улога:** Да го зголемат траењето на парфемот и да го фиксираат мирисот на кожата (фиксатор).
- **Карактер:** Тука спаѓаат дрвените ноти (кедар, сандалово дрво), килибарот, ванилата, мошусот и нотите на кожа.

*Кога пробувате парфем, не се препуштајте веднаш на шармот на горните ноти. Оставете го парфемот на кожата најмалку 30 минути и погледнете како средните ноти се усогласуваат со хемијата на вашата кожа.*
`,
    },
    'pahali-parfum-daha-mi-kalicidir': {
      title: 'Дали скапиот парфем секогаш трае подолго? (Парадоксот на траењето)',
      excerpt: 'Верувањето „колку е повисока цената, толку подолго трае“ е во голема мера илузија. Ги разоткриваме економските тајни на хемијата на парфемите.',
      date: '15 август 2026',
      readTime: '4 мин читање',
      content: `
## Политичка економија на парадоксот на траењето
Иако потрошувачите очекуваат парфемите со висока малопродажна цена да траат пропорционално подолго на кожата, во парфемската индустрија не постои директна корелација помеѓу стратегијата на цените и физичката испарливост на молекулите.

**Равенката „скапо значи долготрајно“ е во голема мера илузија.** Она што ја одредува цената на полицата не е термодинамичката структура на формулата, туку позиционирањето на брендот, вреднувањето на креативниот труд и употребата на ретки ботанички екстракти.

## Луксуз и испарливост
Да земеме, на пример, сосема природно и многу скапо чисто цитрусно масло (бергамот или чист лимон). Молекулите на овие масла физички се многу лесни. Мораат да ги почитуваат законите на термодинамиката; со телесната топлина и дифузијата на гасовите испаруваат и исчезнуваат за само 2 часа.

Спротивно на тоа, молекулите со огромни јаглеродни синџири произведени синтетички во лабораторија (синтетички мошусови како галаксолид и амброксан) се неверојатно евтини во споредба со природните суровини. Овие материјали, чиј милилитар чини ситни пари, можат да останат на ткаенината или кожата со недели.

**Накратко:** Траењето не е показател за луксуз врзан за цената или престижот на брендот, туку едноставно прашање на физичка хемија засновано на масата и тежината на синтетичките полимери и тешките молекули додадени во формулата.
`,
    },
    'ten-uyumu-ve-sebum-etkilesimi': {
      title: 'Научната основа на „усогласеноста со кожата“: себум и липиди на кожата',
      excerpt: 'Зошто истиот парфем мирис сосема поинаку на две лица и трае различно долго? Тајната на биохемијата на кожата и дифузијата.',
      date: '16 август 2026',
      readTime: '5 мин читање',
      content: `
## Човечката кожа и кинетиката на испарување
Профилот на испарување на молекулите на парфемот не е статична вредност што зависи само од масата на молекулата. Најкритичниот фактор што ја диктира брзината на дифузија (како мирисот се шири и бледнее) е уникатната биохемиска структура на кожата со која парфемот доаѓа во допир.

Научната реалност зад популарниот поим **„усогласеност со кожата“** меѓу поединците се темели на хидролипидниот киселински слој на кожата, нејзината површинска температура и производството на себум (маст).

## Сува кожа наспроти масна кожа
Огромното мнозинство ароматични молекули во парфемските формули се липофилни (сакаат да се растворат во маст). Оваа хемиска афинитетност директно одредува колку долго молекулите ќе се задржат на површината на кожата.

- **Сува кожа:** Кога парфем се прска на сува кожа, мирисните молекули брзо испаруваат во атмосферата бидејќи не наоѓаат доволно маст или бариера од влага (липиден филм) за да се прилепат.
- **Масна кожа:** На добро навлажнета кожа или кожа со високо производство на себум, мирисните молекули градат силни врски (ван дер Валсови интеракции) со липидите со јаглеродни синџири на површината на кожата. Масната кожа делува речиси како **природен фиксатор**, па ослободувањето на мирисот со време е многу пополека и порамномерно.

Ако кожата ви е сува, користењето лосион за тело без мирис пред прскање на парфемот неверојатно ќе му го продолжи траењето.
`,
    },
    'parfum-yayilimini-silaji-artirmak': {
      title: 'Максимизирање на ширењето на парфемот (силаж)',
      excerpt: 'Зошто парфемот го прскаме на точките на пулсот? Фактори од околината, пренос на топлина и тајните што го прават мирисот позабележлив.',
      date: '17 август 2026',
      readTime: '3 мин читање',
      content: `
## Пренос на топлина и кинетика
Притисокот на пареата на молекулите расте експоненцијално со температурата на системот. Тоа е главната причина зошто на потрошувачите им се препорачува да го нанесуваат парфемот на **„точките на пулсот“**, како вратот, зглобовите или зад ушите.

На овие делови од телото артериите се многу блиску до површината на кожата, а телесната топлина што ја испуштаат пренесува висока термичка (кинетичка) енергија на мирисните молекули и веднаш го максимизира нивното ширење во околината (силаж).

## Цената на термодинамиката
Но термодинамиката има цена: иако високата температура му овозможува на парфемот да се шири на многу поширок простор, толку многу ја зголемува брзината на испарување што **го скратува траењето на парфемот** и предизвикува нотите брзо да се заморат.

За да го спречат ова брзо исцрпување, професионалците во парфемството применуваат следните методи:
- **Оклузивни средства:** Создавање тенок филм-бариера на кожата што го спречува испарувањето на влагата (нанесување кремови без мирис на база на вазелин или минерално масло).
- **Хидратантни средства:** Нанесување лосиони што содржат глицерин, уреа или млечна киселина (AHA) за да се создаде густ резервоар на кожата во кој мирисните молекули можат да се заробат.

На тој начин се спречува мирисните молекули брзо да побегнат низ микроскопските пукнатини на сувата кожа и се постигнува и високо ширење и долго траење.
`,
    },
  },
  sq: {
    'imza-kokunuzu-nasil-secersiniz': {
      title: 'Si ta zgjidhni aromën tuaj të veçantë (qasje me analizë të inteligjencës artificiale)',
      excerpt: 'Zgjedhja e parfumit nuk ka të bëjë vetëm me një erë të këndshme; është një mesazh i fuqishëm drejt nënvetëdijes. Zbuloni sekretet shkencore për të gjetur aromën tuaj të veçantë.',
      date: '12 gusht 2026',
      readTime: '4 min lexim',
      content: `
## Analiza e inteligjencës artificiale dhe lidhja me aromën
Truri i njeriut e përpunon aromën në sistemin limbik, që drejton drejtpërdrejt emocionet dhe kujtesën. Ndryshe nga shikimi ose dëgjimi, aroma arrin në nënvetëdijen tonë pa kaluar nëpër filtra. Prandaj një parfum mund t'ia ndryshojë brenda pak sekondash mendimin që kanë të tjerët për ju.

### Zgjedhja e notave që i përshtaten karakterit tuaj
**1. Nëse dëshironi të jepni një profil lideri dhe autoriteti:**
Notat e drurit (kedër, vetiver, sandal) dhe një prekje e lehtë lëkure japin ndjesi besueshmërie dhe qëndrueshmërie. Drejtojuni këtyre notave për takime pune ose ftesa zyrtare.

**2. Një përshtypje e parë dinamike dhe plot energji:**
Agrumet (bergamot, limon, grejpfrut) stimulojnë trurin dhe i thonë personit përballë se jeni energjik, i ri dhe inovator. Zgjedhje e përkryer për mëngjeset ose pas sportit.

**3. Misterioz dhe tërheqës:**
Notat orientale (vanilje, qelibar, erëza) shtojnë ngrohtësi dhe mister. Sipas kërkimeve të analizës së inteligjencës artificiale, aromat paksa të ëmbla dhe me erëza ngjallin kureshtje dhe rrisin të qenit i paharrueshëm. Zgjidhini për dalje në mbrëmje.

### Çfarë është aroma e veçantë?
Aroma e veçantë është profili i aromës që bën që njerëzit t'ju kujtojnë kur hyni ose dilni nga një dhomë. Nuk jeni të detyruar të përdorni vetëm një parfum, por nëse parfumet tuaja kanë një *notë bazë të përbashkët* (për shembull, gjithmonë me myshk ose gjithmonë me paçuli), truri ju lidh me një kujtesë të vetme aromatike.
`,
    },
    'mekanlara-gore-parfum-kullanim-rehberi': {
      title: 'Udhëzues për përdorimin e parfumit sipas ambientit',
      excerpt: 'Në zyrë, në takimin e parë ose në një klub nate... Cilën familje aromash duhet të zgjidhni në cilin ambient? Ja zgjedhja e parfumit sipas psikologjisë së ambientit.',
      date: '14 gusht 2026',
      readTime: '5 min lexim',
      content: `
## Çdo ambient ka gjuhën e vet
Ashtu si rrobat i zgjidhni sipas vendit ku shkoni, kështu duhet ta zgjidhni edhe parfumin. Parfumi i gabuar në vendin e gabuar është si „të shkosh në një varrim me rroba me ngjyra të ndezura“.

### 1. Zyra dhe ambienti i punës
Në punë ndani një hapësirë të mbushur. Aromat e rënda orientale, tepër të ëmbla ose me lule dominuese mund t'i shqetësojnë kolegët.
- **E rekomanduar:** Aroma të freskëta, të pastra dhe minimaliste (nota ujore, çaj jeshil, agrume të lehta ose nota të pastra druri).
- **Mesazhi që jep:** „Jam profesional, i kujdesshëm dhe i respektueshëm.“

### 2. Takimi i parë (romantik)
Në takimin e parë qëllimi është që tjetri të dëshirojë të afrohet, jo ta mbytni. Një aromë shumë e rëndë (parfum me silazh shumë të lartë) mund të ngrejë një mur të padukshëm mes jush.
- **E rekomanduar:** Aroma të ngrohta dhe tërheqëse që qëndrojnë afër lëkurës (vanilje e lehtë, lule të bardha elegante, myshk i butë).
- **Mesazhi që jep:** „Jam i ngrohtë, i besueshëm dhe magjepsës.“

### 3. Klubi i natës / festa
Këtu konkurrenca është e lartë. Duhet të vihesh re mes parfumeve të tjera, tymit të cigareve dhe energjisë së lartë.
- **E rekomanduar:** Aroma me silazh të lartë, të ëmbla, me erëza ose orientale intensive (ud, qelibar intensiv, fasule tonka, lëkurë intensive).
- **Mesazhi që jep:** „Jam i sigurt, i guximshëm dhe jam këtu!“

### 4. Palestra
Kur stërviteni, temperatura e trupit rritet dhe parfumi avullon shumë më shpejt se zakonisht.
- **E rekomanduar:** Vetëm deodorantë shumë të lehtë ose aroma me bazë agrumesh, shumë të avullueshme dhe të freskëta. Mos spërkatni kurrë parfum të rëndë!
`,
    },
    'koku-piramidi-nedir': {
      title: 'Çfarë është piramida e aromave? Sekreti i notave të sipërme, të zemrës dhe të bazës',
      excerpt: 'Pse parfumi ka erë tjetër në çastin e spërkatjes dhe disa orë më vonë? Shqyrtojmë piramidën e aromave, themelin e dizajnit të parfumit.',
      date: '10 gusht 2026',
      readTime: '3 min lexim',
      content: `
## Parfumi është një kimi e gjallë
Kur spërkatni parfum, ai me kalimin e kohës ndryshon, zhvillohet dhe bën një udhëtim mbi lëkurën tuaj. Arsyeja është se parfumet përbëhen nga aroma me nivele të ndryshme avullueshmërie. Në botën e aromave kjo quhet **piramida e aromave**.

### 1. Notat e sipërme (0 - 15 minuta)
Është aroma e parë që ndjeni sapo spërkatni. Molekulat e tyre janë më të lehtat dhe avullojnë më shpejt.
- **Roli:** Të krijojnë përshtypjen e parë dhe të „shesin“ parfumin.
- **Karakteri:** Këtu bëjnë pjesë agrumet (limon, bergamot), frutat dhe notat e lehta jeshile. Janë shumë të gjalla, por zhduken shpejt.

### 2. Notat e zemrës (të mesit) (15 minuta - 4 orë)
Është pjesa që shfaqet pasi notat e sipërme avullojnë dhe përcakton „karakterin“ e vërtetë të parfumit. Është nënshkrimi i parfumit.
- **Roli:** Të formojnë temën kryesore të parfumit dhe të zbusin kalimin te notat e bazës.
- **Karakteri:** Në këtë nivel janë lulet (trëndafili, jasemini, livando), erëzat (kanella, kardamomi) dhe disa nota jeshile.

### 3. Notat e bazës (4 orë - 24+ orë)
Janë molekulat më të rënda që i japin parfumit qëndrueshmëri dhe qëndrojnë më gjatë mbi lëkurë. Zakonisht është ajo aromë e lehtë dhe e ngrohtë që mbetet në rroba orë pas spërkatjes.
- **Roli:** Të rrisin qëndrueshmërinë e parfumit dhe ta fiksojnë aromën në lëkurë (fiksator).
- **Karakteri:** Këtu bëjnë pjesë notat e drurit (kedër, sandal), qelibari, vanilja, myshku dhe notat e lëkurës.

*Kur provoni një parfum, mos u mashtroni menjëherë nga hijeshia e notave të sipërme. Lëreni parfumin në lëkurë të paktën 30 minuta dhe shihni si përshtaten notat e zemrës me kiminë e lëkurës suaj.*
`,
    },
    'pahali-parfum-daha-mi-kalicidir': {
      title: 'A qëndron gjithmonë më gjatë një parfum i shtrenjtë? (Paradoksi i qëndrueshmërisë)',
      excerpt: 'Besimi „sa më e lartë çmimi, aq më e gjatë qëndrueshmëria“ është kryesisht një iluzion. Zbërthejmë sekretet ekonomike të kimisë së parfumit.',
      date: '15 gusht 2026',
      readTime: '4 min lexim',
      content: `
## Ekonomia politike e paradoksit të qëndrueshmërisë
Megjithëse konsumatorët presin që parfumet me çmim të lartë shitjeje të qëndrojnë proporcionalisht më gjatë në lëkurë, në industrinë e aromave nuk ka korrelacion të drejtpërdrejtë mes strategjisë së çmimit dhe avullueshmërisë fizike të molekulave.

**Barazimi „i shtrenjtë do të thotë i qëndrueshëm“ është kryesisht një iluzion.** Ajo që përcakton çmimin e raftit nuk është struktura termodinamike e formulës, por pozicionimi i markës, vlerësimi i punës krijuese dhe përdorimi i ekstrakteve botanike të rralla.

## Luksi dhe avullueshmëria
Marrim, për shembull, një vaj agrumesh të pastër, krejtësisht natyral dhe shumë të kushtueshëm (bergamot ose limon i pastër). Molekulat e këtyre vajrave janë fizikisht shumë të lehta. Duhet t'u binden ligjeve të termodinamikës; me ngrohtësinë e trupit dhe difuzionin e gazit avullojnë dhe zhduken vetëm për 2 orë.

Në të kundërt, molekulat me zinxhirë të mëdhenj karboni të prodhuara sintetikisht në laborator (myshqet sintetike si Galaxolide dhe Ambroxan) janë jashtëzakonisht të lira krahasuar me lëndët e para natyrale. Këto lëndë, me një mililitër që kushton pak qindarka, mund të qëndrojnë në rrobë ose lëkurë me javë.

**Shkurt:** Qëndrueshmëria nuk është tregues luksi i lidhur me etiketën e çmimit apo prestigjin e markës, por një çështje e thjeshtë fiziko-kimike që bazohet te masa dhe pesha e polimereve sintetike dhe e molekulave të rënda të shtuara në formulë.
`,
    },
    'ten-uyumu-ve-sebum-etkilesimi': {
      title: 'Baza shkencore e „përshtatjes me lëkurën“: sebumi dhe lipidet e lëkurës',
      excerpt: 'Pse i njëjti parfum ka erë krejt ndryshe te dy persona dhe qëndron për kohë të ndryshme? Sekreti i biokimisë së lëkurës dhe i difuzionit.',
      date: '16 gusht 2026',
      readTime: '5 min lexim',
      content: `
## Lëkura e njeriut dhe kinetika e avullimit
Profili i avullimit të molekulave të parfumit nuk është një vlerë statike që varet vetëm nga masa e molekulës. Faktori më kritik që përcakton shpejtësinë e difuzionit (si përhapet dhe shuhet aroma) është struktura biokimike e veçantë e lëkurës me të cilën bie në kontakt parfumi.

Realiteti shkencor pas konceptit popullor **„përshtatja me lëkurën“** mes individëve bazohet te mantelja hidrolipidike acide e lëkurës, temperatura e saj sipërfaqësore dhe prodhimi i sebumit (yndyrës).

## Lëkura e thatë kundrejt lëkurës së yndyrshme
Shumica dërrmuese e molekulave aromatike në formulat e aromave janë lipofile (u pëlqen të treten në yndyrë). Ky afinitet kimik përcakton drejtpërdrejt sa kohë do të mbahen molekulat në sipërfaqen e lëkurës.

- **Lëkura e thatë:** Kur parfumi spërkatet në lëkurë të thatë, molekulat e aromës avullojnë shpejt në atmosferë sepse nuk gjejnë mjaft yndyrë ose pengesë lagështie (film lipidik) ku të ngjiten.
- **Lëkura e yndyrshme:** Në një lëkurë të lagur mirë ose me prodhim të lartë sebumi, molekulat e aromës krijojnë lidhje të forta (ndërveprime van der Waals) me lipidet me zinxhirë karboni në sipërfaqen e lëkurës. Një lëkurë e yndyrshme vepron pothuajse si një **fiksator natyral**, ndaj çlirimi i aromës me kalimin e kohës bëhet shumë më gradual dhe i baraspeshuar.

Nëse lëkura juaj është e thatë, përdorimi i një locioni trupi pa erë para spërkatjes së parfumit do ta zgjasë jashtëzakonisht jetën e tij.
`,
    },
    'parfum-yayilimini-silaji-artirmak': {
      title: 'Maksimizimi i përhapjes së parfumit (silazh)',
      excerpt: 'Pse e spërkasim parfumin në pikat e pulsit? Faktorët mjedisorë, transferimi i nxehtësisë dhe sekretet që e bëjnë aromën më të dukshme.',
      date: '17 gusht 2026',
      readTime: '3 min lexim',
      content: `
## Transferimi i nxehtësisë dhe kinetika
Presioni i avullit të molekulave rritet në mënyrë eksponenciale me temperaturën e sistemit. Kjo është arsyeja kryesore pse konsumatorëve u këshillohet ta aplikojnë parfumin në **„pikat e pulsit“**, si qafa, kyçet ose pas veshëve.

Në këto zona të trupit arteriet janë shumë afër sipërfaqes së lëkurës, dhe nxehtësia e trupit që lëshojnë u transferon molekulave të aromës energji të lartë termike (kinetike) dhe e maksimizon menjëherë përhapjen e tyre në ambient (silazh).

## Çmimi i termodinamikës
Por termodinamika ka një çmim: megjithëse temperatura e lartë e lejon parfumin të përhapet në një sipërfaqe shumë më të gjerë, e rrit aq shumë shpejtësinë e avullimit sa **e shkurton jetën e parfumit** dhe bën që notat të lodhen shpejt.

Për ta parandaluar këtë shterim të shpejtë, profesionistët e parfumerisë përdorin këto metoda:
- **Agjentë okluzivë:** Krijimi i një filmi të hollë pengese në lëkurë që pengon avullimin e lagështisë (aplikimi i kremrave pa erë me bazë vazelinë ose vaj minerali).
- **Agjentë hidratues:** Aplikimi i locioneve që përmbajnë glicerinë, ure ose acid laktik (AHA) për të krijuar një depo të trashë në lëkurë ku molekulat e aromës mund të kapen.

Kështu molekulat e aromës parandalohen të ikin shpejt nëpër çarjet mikroskopike të lëkurës së thatë dhe arrihen si përhapje e lartë, ashtu edhe qëndrueshmëri e gjatë.
`,
    },
  },
}

// mk sitesine özel makalelerin mk/sq çevirileri (en için kaynak metin İngilizcedir).
Object.assign(articleI18n.mk, mkOnlyI18n.mk)
Object.assign(articleI18n.sq, mkOnlyI18n.sq)

export function localizeArticle<T extends { slug: string; title: string; excerpt: string; content: string; date: string; readTime: string }>(
  article: T,
  lang: string,
): T {
  const tr = (articleI18n as Record<string, Record<string, ArticleText>>)[lang]?.[article.slug]
  return tr ? { ...article, ...tr } : article
}
