import { categories, getToolsByCategory } from '@/lib/mock-data';
import { ToolCard } from '@/components/tool-card';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import type { Metadata } from 'next';
import { getSiteUrl } from '@/lib/site-url';

const SITE_URL = getSiteUrl();

interface CategoryPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { id } = await params;
  const category = categories.find((item) => item.id === id);

  if (!category) {
    return {
      title: 'Category Not Found',
      description: 'The requested category page is unavailable on ToolVines.',
    };
  }

  const title = category.name;
  const description = category.description;
  const canonical = `/categories/${category.id}`;

  return {
    title,
    description,
    alternates: {
      canonical,
    },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: 'ToolVines',
      type: 'website',
      images: [
        {
          url: '/og-image.png',
          width: 1200,
          height: 630,
          alt: `${category.name} tools on ToolVines`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['/og-image.png'],
    },
  };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { id } = await params;
  const category = categories.find(c => c.id === id);
  const categoryTools = getToolsByCategory(id);

  const breadcrumbSchema = category
    ? {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: `${SITE_URL}/`,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Categories',
            item: `${SITE_URL}/categories`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: category.name,
            item: `${SITE_URL}/categories/${category.id}`,
          },
        ],
      }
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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <nav className="mb-5 text-sm text-slate-500" aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-2">
            <li><Link href="/" className="hover:text-indigo-600">Home</Link></li>
            <li>/</li>
            <li><Link href="/categories" className="hover:text-indigo-600">Categories</Link></li>
            <li>/</li>
            <li className="text-slate-700">{category.name}</li>
          </ol>
        </nav>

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
        </div>

        {categoryTools.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {categoryTools.map((tool) => (
              <ToolCard key={tool.id} {...tool} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white py-14 text-center">
            <p className="text-lg text-slate-600">No tools available in this category yet</p>
          </div>
        )}
      </div>
    </main>
  );
}

export function generateStaticParams() {
  return categories.map((category) => ({ id: category.id }));
}
