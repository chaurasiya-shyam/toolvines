import { categories, tools } from '@/lib/catalog';
import { imageConverterAliasSlugs } from '@/lib/catalog/image-converter-aliases';
import { toolIntentAliasSlugs } from '@/lib/catalog/tool-intent-aliases';

/**
 * Sizes used for the legacy `/image-to/[target]` dynamic route.
 * Kept broad so build-time static params cover the most-searched sizes.
 */
export const popularImageTargetKbs = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 150, 200, 250, 300, 500] as const;

/**
 * Sizes statically pre-rendered for the primary `/compress-image-to/[target]` route family.
 * Includes every priority target from Google Search Console data.
 */
export const compressImageTargetKbs = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 150, 200, 250, 300, 500] as const;

export const dedicatedIntentRoutes = [
  '/temperature-converter',
  '/resize-passport-photo',
  '/resize-pan-photo',
  '/resize-ssc-photo',
  '/resize-signature-for-ssc',
  '/compress-signature-to-20kb',
] as const;

export function getPopularIntentRoutes() {
  return [
    ...popularImageTargetKbs.map((value) => `/image-to/${value}kb`),
    ...compressImageTargetKbs.map((value) => `/compress-image-to/${value}kb`),
    ...compressImageTargetKbs.map((value) => `/resize-image-to/${value}kb`),
    ...compressImageTargetKbs.map((value) => `/compress-jpg-to/${value}kb`),
    ...compressImageTargetKbs.map((value) => `/compress-png-to/${value}kb`),
    ...compressImageTargetKbs.map((value) => `/compress-webp-to/${value}kb`),
    ...dedicatedIntentRoutes,
    ...toolIntentAliasSlugs.map((slug) => `/${slug}`),
    ...imageConverterAliasSlugs.map((slug) => `/${slug}`),
  ];
}

export function getCanonicalToolRoutes() {
  return tools.filter((tool) => tool.available !== false && tool.hidden !== true).map((tool) => `/tools/${tool.id}`);
}

export function getCategoryRoutes() {
  return categories.map((category) => `/categories/${category.id}`);
}
