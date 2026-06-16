import { categories, tools } from '@/lib/catalog';
import { imageConverterAliasSlugs } from '@/lib/catalog/image-converter-aliases';
import { toolIntentAliasSlugs } from '@/lib/catalog/tool-intent-aliases';

export const popularImageTargetKbs = [20, 30, 50, 100, 200] as const;

export const dedicatedIntentRoutes = [
  '/temperature-converter',
  '/resize-passport-photo',
  '/resize-pan-photo',
  '/resize-ssc-photo',
  '/resize-signature-for-ssc',
  '/compress-signature-to-20kb',
  '/compress-jpg-to-20kb',
  '/compress-jpg-to-50kb',
  '/compress-jpg-to-100kb',
  '/compress-jpg-to-200kb',
] as const;

export function getPopularIntentRoutes() {
  return [
    ...popularImageTargetKbs.map((value) => `/image-to/${value}kb`),
    ...dedicatedIntentRoutes,
    ...imageConverterAliasSlugs.map((slug) => `/${slug}`),
    ...toolIntentAliasSlugs.map((slug) => `/${slug}`),
  ];
}

export function getCanonicalToolRoutes() {
  return tools.filter((tool) => tool.available !== false && tool.hidden !== true).map((tool) => `/tools/${tool.id}`);
}

export function getCategoryRoutes() {
  return categories.map((category) => `/categories/${category.id}`);
}
