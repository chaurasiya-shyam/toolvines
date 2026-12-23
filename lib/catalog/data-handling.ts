import type { Tool } from '@/lib/catalog/types';

/**
 * What a tool does with the visitor's input. Shown on every tool page, so it must be true.
 * Add a tool here whenever it starts calling a server or an outside service.
 */
export type DataHandlingKind = 'local' | 'network' | 'optional-ai' | 'ai';

export interface DataHandling {
  kind: DataHandlingKind;
  title: string;
  detail: string;
}

const AI_PROVIDER = 'our server and Amazon Bedrock, the AI service we use';

const OPTIONAL_AI: Record<string, string> = {
  'pdf-ocr-tool': `Your PDF is read in your browser. If you click Format with AI, the extracted text is sent to ${AI_PROVIDER}. Scanned pages also need a one-time download of the text recognition engine.`,
  'pdf-to-word': `Your PDF is converted in your browser. If you use AI formatting, the extracted text is sent to ${AI_PROVIDER}.`,
  'case-converter': `Case changes happen in your browser. If you choose Hindi, your text is sent to ${AI_PROVIDER} for translation.`,
  'youtube-tag-generator': `When AI is available, your topic is sent to ${AI_PROVIDER}. Otherwise tags are built in your browser.`,
  'youtube-title-generator': `When AI is available, your topic is sent to ${AI_PROVIDER}. Otherwise titles are built in your browser.`,
  'hashtag-generator': `When AI is available, your topic is sent to ${AI_PROVIDER}. Otherwise hashtags are built in your browser.`,
};

const NETWORK: Record<string, string> = {
  'currency-converter': 'Exchange rates are downloaded from a public rates service. The amounts you type stay in your browser.',
  'business-days-calculator': 'Public holidays for the country you pick are downloaded from a holiday service. Your dates are calculated in your browser.',
  'inflation-calculator': 'Inflation history for the country you pick is downloaded from the World Bank. Your amounts stay in your browser.',
  'cagr-calculator': 'Inflation history is downloaded from the World Bank. Your amounts stay in your browser.',
  'life-timeline-simulator': 'Country statistics are downloaded from public data services. Your details stay in your browser.',
  'api-request-builder': 'When you send a request, your browser sends it straight to the address you enter.',
  'curl-generator': 'If you send a test request, your browser sends it straight to the address you enter.',
  'youtube-thumbnail-downloader': 'Thumbnails are downloaded from YouTube for the video you enter.',
  'image-to-text': 'Your image is read in your browser and is not uploaded. The text recognition engine is downloaded the first time.',
  'image-collage-maker': 'Your images stay in your browser. Fonts are downloaded from Google Fonts.',
  'pdf-signer': 'Your PDF and signature stay in your browser. Signature fonts are downloaded from Google Fonts.',
};

const NETWORK_CATEGORIES = new Set(['space-astronomy-tools', 'earth-simulation-tools']);

export function getDataHandling(tool: Pick<Tool, 'id' | 'categoryId'>): DataHandling {
  if (tool.categoryId === 'ai-tools') {
    return {
      kind: 'ai',
      title: 'This tool uses AI on a server',
      detail: `The text you submit is sent to ${AI_PROVIDER}, to create the answer. Do not enter passwords or confidential information.`,
    };
  }
  if (OPTIONAL_AI[tool.id]) {
    return { kind: 'optional-ai', title: 'Some features use AI on a server', detail: OPTIONAL_AI[tool.id] };
  }
  const network = NETWORK[tool.id];
  if (network || NETWORK_CATEGORIES.has(tool.categoryId)) {
    return {
      kind: 'network',
      title: 'This tool uses the internet',
      detail: network ?? 'It may download public data, such as maps, country statistics or orbit data, from outside services.',
    };
  }
  return {
    kind: 'local',
    title: 'Your input stays on your device',
    detail: 'This tool works in your browser. The files and values you enter are not uploaded to our servers.',
  };
}
