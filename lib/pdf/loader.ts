/** Single PDF.js entry point: the renderer/worker/assets come from the same pinned package. */
type PdfJsModule = typeof import('pdfjs-dist');
type DocumentOptions = Parameters<PdfJsModule['getDocument']>[0];

export const PDF_JS_VERSION = '6.5.438';
const PDF_ASSET_ROOT = `/libs/pdfjs-${PDF_JS_VERSION}/`;
const PDF_ENTRY = PDF_ASSET_ROOT + 'pdf.min.mjs';
let loading: Promise<PdfJsModule> | undefined;

async function importRenderer(): Promise<PdfJsModule> {
  // Served locally by the build; avoid exposing an arbitrary module URL or
  // trusting a mutable global. Modern PDF.js uses ESM, not the old UMD script.
  const renderer = await import(/* webpackIgnore: true */ PDF_ENTRY) as PdfJsModule;
  if (renderer.version !== PDF_JS_VERSION) throw new Error('PDF engine version mismatch. Reload ToolVines.');
  renderer.GlobalWorkerOptions.workerSrc = PDF_ASSET_ROOT + 'pdf.worker.min.mjs';
  return renderer;
}

export async function loadPdfJs() {
  if (typeof window === 'undefined') throw new Error('PDF engine requires a browser.');
  loading ??= importRenderer().catch((error) => {
    loading = undefined;
    throw error;
  });
  const renderer = await loading;
  return {
    OPS: renderer.OPS,
    TextLayer: renderer.TextLayer,
    getDocument(options: {
      data?: ArrayBuffer | Uint8Array;
      url?: string;
      password?: string;
      isEvalSupported?: boolean;
      /** Also hand over font names, which tell bold and italic apart. Uses more memory. */
      fontExtraProperties?: boolean;
    }) {
      // Never let callers turn active features back on or choose external assets.
      if (!options.data && options.url) {
        const url = new URL(options.url, window.location.origin);
        if (url.origin !== window.location.origin) throw new Error('Remote PDF URLs are not supported. Open a local file.');
      }
      return renderer.getDocument({
        data: options.data,
        url: options.url,
        password: options.password,
        fontExtraProperties: options.fontExtraProperties === true,
        withCredentials: false,
        enableXfa: false,
        isEvalSupported: false,
        enableScripting: false,
        cMapUrl: PDF_ASSET_ROOT + 'cmaps/',
        cMapPacked: true,
        standardFontDataUrl: PDF_ASSET_ROOT + 'standard_fonts/',
        wasmUrl: PDF_ASSET_ROOT + 'wasm/',
        iccUrl: PDF_ASSET_ROOT + 'iccs/',
      } as DocumentOptions);
    },
  };
}
