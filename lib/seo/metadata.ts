import type { Metadata } from 'next';
import { getToolsByCategory } from '@/lib/catalog';
import type { Category, Tool } from '@/lib/catalog';
import { getSiteUrl } from '@/lib/site-url';

const SITE_NAME = 'ToolVines';

function toAbsoluteUrl(path: string) {
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  return `${getSiteUrl()}${path}`;
}

type BaseMetadataInput = {
  title: string;
  description: string;
  canonicalPath: string;
  ogAlt: string;
  openGraphPath?: string;
  keywords?: string[];
  robots?: Metadata['robots'];
};

export function buildPageMetadata({ title, description, canonicalPath, ogAlt, openGraphPath, keywords, robots }: BaseMetadataInput): Metadata {
  const absoluteOgUrl = toAbsoluteUrl(`/api/og?title=${encodeURIComponent(title)}`);

  return {
    title,
    description,
    keywords,
    robots,
    alternates: {
      canonical: canonicalPath,
      languages: {
        'en-US': canonicalPath,
        'en-IN': canonicalPath,
        'x-default': canonicalPath,
      },
    },
    openGraph: {
      title,
      description,
      url: toAbsoluteUrl(openGraphPath ?? canonicalPath),
      siteName: SITE_NAME,
      type: 'website',
      images: [
        {
          url: absoluteOgUrl,
          width: 1200,
          height: 630,
          alt: ogAlt,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [absoluteOgUrl],
    },
  };
}

export function getSubdomainUrl(subdomain: string): string {
  const siteUrl = getSiteUrl();
  try {
    const url = new URL(siteUrl);
    return `${url.protocol}//${subdomain}.${url.host}`;
  } catch {
    return `https://${subdomain}.toolvines.com`;
  }
}

export function buildToolMetadata(tool: Tool): Metadata {
  // Tools with a subdomainSlug get their canonical URL set to the subdomain.
  // This tells Google that bmi-calculator.toolvines.com is the authoritative URL.
  const canonicalPath = tool.subdomainSlug
    ? getSubdomainUrl(tool.subdomainSlug)
    : `/tools/${tool.id}`;

  return buildPageMetadata({
    title: tool.name,
    description: tool.description,
    canonicalPath,
    ogAlt: `${tool.name} on ${SITE_NAME}`,
    keywords: tool.keywords,
  });
}

export function buildCategoryMetadata(category: Category, description: string): Metadata {
  const categoryTools = getToolsByCategory(category.id);
  const keywords = Array.from(
    new Set(categoryTools.flatMap((t) => t.keywords || []))
  );

  const canonicalPath = category.subdomain
    ? getSubdomainUrl(category.subdomain)
    : `/categories/${category.id}`;

  return buildPageMetadata({
    title: category.name,
    description,
    canonicalPath,
    ogAlt: `${category.name} tools on ${SITE_NAME}`,
    keywords,
  });
}

export function buildListingMetadata(input: { title: string; description: string; canonicalPath: string; ogAlt: string; robots?: Metadata['robots']; keywords?: string[] }): Metadata {
  return buildPageMetadata(input);
}

export function buildIntentRouteMetadata(input: { title: string; description: string; routePath: string; canonicalPath?: string; keywords?: string[] }): Metadata {
  return buildPageMetadata({
    title: input.title,
    description: input.description,
    canonicalPath: input.canonicalPath ?? input.routePath,
    openGraphPath: input.routePath,
    ogAlt: `${input.title} | ${SITE_NAME}`,
    keywords: input.keywords,
  });
}

export function buildNotFoundMetadata(title: string, description: string): Metadata {
  return {
    title,
    description,
    robots: {
      index: false,
      follow: false,
    },
    alternates: {
      canonical: null,
    },
  };
}

export function getAbsoluteUrl(path: string) {
  return toAbsoluteUrl(path);
}
