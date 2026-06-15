import { notFound, permanentRedirect } from 'next/navigation';
import { isToolAccessible } from '@/lib/catalog/availability';
import { getToolById, tools } from '@/lib/catalog';

interface TopLevelToolPageProps {
  params: Promise<{ toolId: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

export const dynamicParams = false;

function toQueryString(searchParams?: Record<string, string | string[] | undefined>) {
  if (!searchParams) {
    return '';
  }

  const nextQuery = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) {
    if (!value) {
      continue;
    }

    if (Array.isArray(value)) {
      value.forEach((entry) => nextQuery.append(key, entry));
      continue;
    }

    nextQuery.append(key, value);
  }

  const queryString = nextQuery.toString();
  return queryString ? `?${queryString}` : '';
}

export default async function TopLevelToolPage({ params, searchParams }: TopLevelToolPageProps) {
  const { toolId } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const tool = getToolById(toolId);

  if (!isToolAccessible(tool)) {
    notFound();
  }

  permanentRedirect(`/tools/${tool.id}${toQueryString(resolvedSearchParams)}`);
}

export function generateStaticParams() {
  return tools.filter((tool) => tool.available !== false && tool.hidden !== true).map((tool) => ({ toolId: tool.id }));
}
