import { notFound } from 'next/navigation';
import { categories, getToolsByCategory, type Tool } from '@/lib/catalog';
import { Breadcrumbs } from '@/components/breadcrumbs';
import Link from 'next/link';
import type { Metadata } from 'next';
import { buildBreadcrumbSchema, buildCategoryBreadcrumbs } from '@/lib/breadcrumbs';
import { getCategorySeoContent } from '@/lib/catalog/category-seo';
import { getImageConverterAliasConfig, popularImageConverterAliasSlugs } from '@/lib/catalog/image-converter-aliases';
import { buildCategoryMetadata, buildNotFoundMetadata } from '@/lib/seo/metadata';
import { buildCollectionPageSchema, buildFaqSchema } from '@/lib/seo/schema';
import {
  CategoryBackLink,
  CategoryFaqSection,
  CategoryFeaturedToolsSection,
  CategoryHeroSection,
  RelatedCategoriesSection,
  CategoryGuideSection,
  CategoryComparisonSection,
} from '@/components/category-page-sections';
import { CategoryQuickRoutesSection, CategoryToolGridSection } from '@/components/category-page-interactive';
import { CATEGORY_FILTERS } from '@/lib/catalog/category-filters';
import { toLightTool } from '@/lib/catalog/light-tool';
import { generateCategoryContent } from '@/lib/seo/category-content-generator';
import { AdSlot } from '@/components/ads/AdSlot';

interface CategoryPageProps {
  params: Promise<{ id: string }>;
}

export const dynamicParams = false;

function getFilterOptions(categoryId: string, categoryTools: Tool[]) {
  return (CATEGORY_FILTERS[categoryId] ?? []).map(({ label, keyword }) => {
    const wanted = keyword.toLowerCase();
    return {
      label,
      toolIds: categoryTools
        .filter((tool) => [tool.name, tool.id, tool.description, ...tool.keywords].some((text) => text.toLowerCase().includes(wanted)))
        .map((tool) => tool.id),
    };
  });
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { id } = await params;
  const category = categories.find((item) => item.id === id);

  if (!category) {
    return buildNotFoundMetadata('Category Not Found', 'The requested category is unavailable.');
  }

  const generated = generateCategoryContent(id, category.name, category.description);
  return buildCategoryMetadata(category, generated.seoDescription);
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { id } = await params;
  const category = categories.find((c) => c.id === id);
  const categoryTools = getToolsByCategory(id);
  const seoContent = getCategorySeoContent(id);
  const generated = category ? generateCategoryContent(id, category.name, category.description) : null;
  const relatedCategories = seoContent
    ? categories.filter((item) => seoContent.relatedCategoryIds.includes(item.id) && item.id !== id)
    : [];
  const featuredTools = seoContent
    ? categoryTools.filter((tool) => seoContent.featuredToolIds.includes(tool.id))
    : [];
  const featuredToolIds = new Set(featuredTools.map((tool) => tool.id));
  const remainingCategoryTools = categoryTools.filter((tool) => !featuredToolIds.has(tool.id));
  const popularImageRoutes = id === 'image-tools'
    ? popularImageConverterAliasSlugs
      .map((slug) => {
        const alias = getImageConverterAliasConfig(slug);
        if (!alias) {
          return null;
        }

        const sourceLabel = alias.sourceToken.toUpperCase();
        const targetLabel = alias.targetToken.toUpperCase();

        return {
          href: `/${slug}`,
          title: `${sourceLabel} to ${targetLabel}`,
          description: `Open Universal Image Converter with ${sourceLabel} to ${targetLabel} preselected.`,
        };
      })
      .filter((item): item is { href: string; title: string; description: string } => item !== null)
    : id === 'land-measurement-tools'
    ? [
        {
          href: '/kanal-marla-calculator',
          title: 'Kanal Marla Calculator',
          description: 'Convert Kanal and Marla to square feet and yards.',
        },
        {
          href: '/kanal-to-marla',
          title: 'Kanal to Marla Converter',
          description: 'Convert Kanal area measurements to Marla.',
        },
        {
          href: '/marla-to-kanal',
          title: 'Marla to Kanal Converter',
          description: 'Convert Marla area measurements to Kanal.',
        },
      ]
    : [];
  const quickRoutesTitle = id === 'image-tools' ? 'Popular Conversion Routes' : id === 'land-measurement-tools' ? 'Land Unit Conversion Tools' : '';
  const quickRoutesSubtitle = id === 'image-tools' ? 'These URLs open the same Universal Image Converter with format preselected.' : id === 'land-measurement-tools' ? 'Quick regional land conversion calculators and estimators.' : '';
  const breadcrumbs = category ? buildCategoryBreadcrumbs(category) : [];

  const breadcrumbSchema = category ? buildBreadcrumbSchema(breadcrumbs) : null;

  const categorySchema = category
    ? buildCollectionPageSchema({
        name: category.name,
        description: generated?.seoDescription ?? category.description,
        path: `/categories/${category.id}`,
        tools: categoryTools,
      })
    : null;

  const faqSchema = category && generated?.faq?.length
    ? buildFaqSchema(generated.faq)
    : null;

  if (!category) {
    return (
      <main className="min-h-screen py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-2xl font-bold text-slate-900 mb-4">Category not found</h1>
          <Link href="/categories" className="text-indigo-600 hover:text-indigo-700">
            Back to Categories
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen py-10 sm:py-12">
      {breadcrumbSchema && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      )}
      {categorySchema && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(categorySchema) }} />
      )}
      {faqSchema && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      )}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={breadcrumbs} />

        <CategoryBackLink />

        <CategoryHeroSection category={category} toolCount={categoryTools.length} intro={seoContent?.intro ?? null} />

        <CategoryFeaturedToolsSection tools={featuredTools.map(toLightTool)} />

        {popularImageRoutes.length > 0 && (
          <CategoryQuickRoutesSection
            title={quickRoutesTitle}
            subtitle={quickRoutesSubtitle}
            items={popularImageRoutes}
          />
        )}

        <CategoryToolGridSection
          tools={remainingCategoryTools.map(toLightTool)}
          hasFeaturedTools={featuredTools.length > 0}
          filters={getFilterOptions(category.id, remainingCategoryTools)}
        />

        <CategoryComparisonSection categoryId={category.id} />

        <AdSlot placement="category-mid" />

        <RelatedCategoriesSection categories={relatedCategories} />

        {generated?.detailedContent && <CategoryGuideSection content={generated.detailedContent} />}

        <CategoryFaqSection items={generated?.faq ?? []} />
      </div>
    </main>
  );
}

export function generateStaticParams() {
  return categories.map((category) => ({ id: category.id }));
}
