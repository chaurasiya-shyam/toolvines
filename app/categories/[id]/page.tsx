import { categories, getToolsByCategory } from '@/lib/catalog';
import { ToolCard } from '@/components/tool-card';
import { Breadcrumbs } from '@/components/breadcrumbs';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import type { Metadata } from 'next';
import { buildBreadcrumbSchema, buildCategoryBreadcrumbs } from '@/lib/breadcrumbs';
import { getCategorySeoContent } from '@/lib/catalog/category-seo';
import { buildCategoryMetadata, buildNotFoundMetadata } from '@/lib/seo/metadata';
import { buildCollectionPageSchema, buildFaqSchema } from '@/lib/seo/schema';

interface CategoryPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { id } = await params;
  const category = categories.find((item) => item.id === id);
  const seoContent = getCategorySeoContent(id);

  if (!category) {
    return buildNotFoundMetadata('Category Not Found', 'The requested category page is unavailable on ToolVines.');
  }

  const description = seoContent?.seoDescription ?? category.description;

  return buildCategoryMetadata(category, description);
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { id } = await params;
  const category = categories.find((c) => c.id === id);
  const categoryTools = getToolsByCategory(id);
  const seoContent = getCategorySeoContent(id);
  const relatedCategories = seoContent
    ? categories.filter((item) => seoContent.relatedCategoryIds.includes(item.id) && item.id !== id)
    : [];
  const featuredTools = seoContent
    ? categoryTools.filter((tool) => seoContent.featuredToolIds.includes(tool.id))
    : [];
  const featuredToolIds = new Set(featuredTools.map((tool) => tool.id));
  const remainingCategoryTools = categoryTools.filter((tool) => !featuredToolIds.has(tool.id));
  const breadcrumbs = category ? buildCategoryBreadcrumbs(category) : [];

  const breadcrumbSchema = category ? buildBreadcrumbSchema(breadcrumbs) : null;

  const categorySchema = category
    ? buildCollectionPageSchema({
        name: category.name,
        description: seoContent?.seoDescription ?? category.description,
        path: `/categories/${category.id}`,
      })
    : null;

  const faqSchema = category && seoContent?.faq?.length
    ? buildFaqSchema(seoContent.faq)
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

        <Link href="/categories" className="mb-7 inline-flex items-center gap-2 text-indigo-600 hover:text-indigo-700">
          <ArrowLeft className="w-4 h-4" />
          Back to Categories
        </Link>

        <div className="mb-10 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-5 flex items-center gap-4">
            <div className="text-6xl">{category.icon}</div>
            <div>
              <h1 className="text-4xl font-bold text-slate-900">{category.name}</h1>
              <p className="mt-2 text-lg text-slate-600">{categoryTools.length} tools available</p>
            </div>
          </div>
          <p className="max-w-3xl text-sm leading-6 text-slate-600 sm:text-base">{category.description}</p>
          {seoContent?.intro ? <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600 sm:text-base">{seoContent.intro}</p> : null}
        </div>

        {featuredTools.length > 0 ? (
          <section className="mb-10 rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-2xl font-bold text-slate-900">Featured Tools</h2>
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {featuredTools.map((tool) => (
                <ToolCard key={`featured-${tool.id}`} {...tool} />
              ))}
            </div>
          </section>
        ) : null}

        {remainingCategoryTools.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {remainingCategoryTools.map((tool) => (
              <ToolCard key={tool.id} {...tool} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white py-14 text-center">
            <p className="text-lg text-slate-600">
              {featuredTools.length > 0 ? 'All tools in this category are already listed above.' : 'No tools available in this category yet'}
            </p>
          </div>
        )}

        {relatedCategories.length > 0 ? (
          <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-2xl font-bold text-slate-900">Related Categories</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {relatedCategories.map((item) => (
                <Link
                  key={item.id}
                  href={`/categories/${item.id}`}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-4 transition-colors hover:border-indigo-200 hover:bg-indigo-50"
                >
                  <p className="text-lg font-semibold text-slate-900">{item.name}</p>
                  <p className="mt-1 text-sm text-slate-600">{item.description}</p>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {seoContent?.faq?.length ? (
          <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-2xl font-bold text-slate-900">Category FAQ</h2>
            <div className="mt-4 divide-y divide-slate-200">
              {seoContent.faq.map((item) => (
                <details key={item.question} className="group py-4">
                  <summary className="cursor-pointer list-none text-sm font-semibold text-slate-800 group-open:text-indigo-700">
                    {item.question}
                  </summary>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{item.answer}</p>
                </details>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </main>
  );
}

export function generateStaticParams() {
  return categories.map((category) => ({ id: category.id }));
}
