import { T } from '@/lib/i18n'
import { allArticles } from '@/data/articlesMk'
import { ArticleList } from '@/components/kesfet/ArticleList'
import { SITE } from '@/lib/siteMode'

export const metadata = SITE.mode === 'mk'
  ? {
      title: 'Водич за мириси | PN Parfüm',
      description: 'Стручни статии за психологијата на мирисите и изборот на вистинскиот парфем.',
    }
  : {
      title: 'Koku Rehberi & Keşfet | PN Parfüm',
      description: 'yapay zeka analiz, koku psikolojisi ve doğru parfüm seçimi hakkında uzman makaleleri.',
    }

export default function KesfetPage() {
  return (
    <div className="min-h-screen px-6 py-12 md:px-12 max-w-7xl mx-auto">
      <div className="mb-16">
        <h1 className="text-4xl md:text-5xl font-light mb-4"><T tr="Koku Rehberi" en="Fragrance Guide" ar="دليل العطور" mk="Водич за мириси" sq="Udhëzuesi i aromave" /></h1>
        <p className="text-foreground/60 max-w-2xl text-lg">
          <T tr="Koku alma duyusu, beynimizin duygular ve hafıza ile ilgilenen kısmına doğrudan bağlı olan tek duyudur. Parfüm sanatının ardındaki bilimi ve koku bilimi sırlarını keşfedin." en="The sense of smell is the only sense directly linked to the part of our brain that handles emotion and memory. Discover the science behind the art of perfume." ar="حاسة الشم هي الحاسة الوحيدة المرتبطة مباشرة بالجزء المسؤول عن المشاعر والذاكرة في الدماغ. اكتشف العلم وراء فن العطور." mk="Мирисот е единственото сетило директно поврзано со делот од мозокот што управува со емоциите и меморијата. Откријте ја науката зад уметноста на парфемот." sq="Nuhatja është shqisa e vetme e lidhur drejtpërdrejt me pjesën e trurit që menaxhon emocionet dhe kujtesën. Zbuloni shkencën pas artit të parfumit." />
        </p>
      </div>

      <ArticleList articles={allArticles()} />
    </div>
  )
}
