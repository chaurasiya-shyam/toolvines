import { buildIntentRouteMetadata, getAbsoluteUrl } from '@/lib/seo/metadata';

export type IntentLandingTemplate = {
  id: string;
  route: `/${string}`;
  canonicalToolId: string;
  title: string;
  description: string;
  intent: 'convert' | 'compress' | 'resize' | 'merge' | 'extract' | 'format' | 'other';
  robots?: {
    index?: boolean;
    follow?: boolean;
  };
};

export type IntentLandingResolved = IntentLandingTemplate & {
  canonicalPath: string;
  canonicalUrl: string;
};

function findDuplicates(values: string[]) {
  const counts = new Map<string, number>();
  values.forEach((value) => counts.set(value, (counts.get(value) ?? 0) + 1));
  return Array.from(counts.entries()).filter(([, count]) => count > 1).map(([value]) => value);
}

export function validateIntentTemplates(templates: IntentLandingTemplate[]) {
  const duplicateIds = findDuplicates(templates.map((template) => template.id));
  const duplicateRoutes = findDuplicates(templates.map((template) => template.route));

  if (duplicateIds.length > 0) {
    throw new Error(`Duplicate intent template ids detected: ${duplicateIds.join(', ')}`);
  }

  if (duplicateRoutes.length > 0) {
    throw new Error(`Duplicate intent template routes detected: ${duplicateRoutes.join(', ')}`);
  }
}

export function resolveIntentTemplate(template: IntentLandingTemplate): IntentLandingResolved {
  const canonicalPath = `/tools/${template.canonicalToolId}`;

  return {
    ...template,
    canonicalPath,
    canonicalUrl: getAbsoluteUrl(canonicalPath),
  };
}

export function getIntentMetadata(template: IntentLandingTemplate) {
  const resolved = resolveIntentTemplate(template);

  return buildIntentRouteMetadata({
    title: template.title,
    description: template.description,
    routePath: template.route,
    canonicalPath: resolved.canonicalPath,
  });
}
