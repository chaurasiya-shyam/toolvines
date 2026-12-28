type RouteToken = 'jpg' | 'jpeg' | 'png' | 'webp' | 'avif' | 'bmp' | 'tiff' | 'tif';
type ConverterFormat = 'jpeg' | 'png' | 'webp' | 'avif' | 'bmp' | 'tiff';

type AliasConfig = {
  sourceToken: RouteToken;
  targetToken: RouteToken;
  sourceFormat: ConverterFormat;
  targetFormat: ConverterFormat;
};

// One token per format: jpeg-* and tif-* twins 301 to the jpg-* / tiff-* pages at the edge
// (infra/edge/viewer-request.js). jpg-to-jpeg and jpeg-to-jpg stay as real search queries.
const ROUTE_TOKENS: RouteToken[] = ['jpg', 'png', 'webp', 'avif', 'bmp', 'tiff'];
const EXTRA_ALIAS_PAIRS: Array<[RouteToken, RouteToken]> = [
  ['jpg', 'jpeg'],
  ['jpeg', 'jpg'],
];

function normalizeToken(token: RouteToken): ConverterFormat {
  if (token === 'jpg' || token === 'jpeg') {
    return 'jpeg';
  }

  if (token === 'tif' || token === 'tiff') {
    return 'tiff';
  }

  return token;
}

const aliasEntries: Array<[string, AliasConfig]> = [];
for (const sourceToken of ROUTE_TOKENS) {
  for (const targetToken of ROUTE_TOKENS) {
    if (sourceToken === targetToken) {
      continue;
    }

    aliasEntries.push([
      `${sourceToken}-to-${targetToken}`,
      {
        sourceToken,
        targetToken,
        sourceFormat: normalizeToken(sourceToken),
        targetFormat: normalizeToken(targetToken),
      },
    ]);
  }
}

for (const [sourceToken, targetToken] of EXTRA_ALIAS_PAIRS) {
  aliasEntries.push([
    `${sourceToken}-to-${targetToken}`,
    {
      sourceToken,
      targetToken,
      sourceFormat: normalizeToken(sourceToken),
      targetFormat: normalizeToken(targetToken),
    },
  ]);
}

const aliasMap = new Map(aliasEntries);

export const imageConverterAliasSlugs = aliasEntries.map(([slug]) => slug);

export const popularImageConverterAliasSlugs: string[] = [
  'jpg-to-png',
  'png-to-jpg',
  'jpg-to-jpeg',
  'jpeg-to-jpg',
  'jpg-to-webp',
  'webp-to-jpg',
  'png-to-webp',
  'webp-to-png',
  'jpg-to-avif',
  'avif-to-jpg',
  'bmp-to-png',
  'tiff-to-jpg',
];

export function getImageConverterAliasConfig(slug: string): AliasConfig | null {
  return aliasMap.get(slug.toLowerCase()) ?? null;
}
