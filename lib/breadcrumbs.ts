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

export function buildBreadcrumbSchema(items: BreadcrumbItem[], canonicalUrl?: string) {
  const siteUrl = getSiteUrl();

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => {
      let itemUrl = '';
      if (item.href) {
        itemUrl = `${siteUrl}${item.href}`;
      } else if (index === items.length - 1 && canonicalUrl) {
        itemUrl = `${siteUrl}${canonicalUrl}`;
      } else {
        itemUrl = `${siteUrl}`;
      }

      return {
        '@type': 'ListItem',
        position: index + 1,
        name: item.label,
        item: itemUrl,
      };
    }),
  };
}
