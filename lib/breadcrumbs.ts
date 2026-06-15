import type { Tool } from '@/lib/catalog';
import { getSiteUrl } from '@/lib/site-url';

export type BreadcrumbItem = {
  label: string;
  href?: string;
};

export function buildToolBreadcrumbs(tool: Tool): BreadcrumbItem[] {
  return [
    { label: 'Home', href: '/' },
    { label: 'Categories', href: '/categories' },
    { label: tool.category, href: `/categories/${tool.categoryId}` },
    { label: tool.name },
  ];
}

export function buildCategoryBreadcrumbs(category: { id: string; name: string }): BreadcrumbItem[] {
  return [
    { label: 'Home', href: '/' },
    { label: 'Categories', href: '/categories' },
    { label: category.name },
  ];
}

export function buildBreadcrumbSchema(items: BreadcrumbItem[]) {
  const siteUrl = getSiteUrl();

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.label,
      item: `${siteUrl}${item.href ?? ''}`,
    })),
  };
}
