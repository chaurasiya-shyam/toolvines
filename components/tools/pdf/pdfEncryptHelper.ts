/**
 * PDF Password Protection — Industrial QPDF WebAssembly Engine
 *
 * Key design decisions:
 * 1. Uses 256-bit AES encryption (qpdf key-length=256) — avoids the RC4 weak-crypto
 *    rejection entirely. No --allow-weak-crypto flag needed.
 * 2. Re-creates the QPDF Module instance per-call because Emscripten's callMain
 *    calls process.exit() internally, which terminates the WASM runtime state.
 *    Attempting to reuse a terminated instance corrupts FS reads.
 * 3. Reads output BEFORE any cleanup so the buffer is still valid.
 * 4. Handles both sync and ASYNCIFY (Promise-returning) callMain builds.
 */

const QPDF_JS_URL   = '/libs/qpdf/qpdf.js';
const QPDF_WASM_URL = '/libs/qpdf/qpdf.wasm';

/** Emscripten factory cached after first script load. */
let qpdfFactory: ((opts: any) => Promise<any>) | null = null;

async function loadQpdfFactory(): Promise<(opts: any) => Promise<any>> {
  if (qpdfFactory) return qpdfFactory;

  if (typeof window === 'undefined') {
    throw new Error('QPDF WASM is browser-only.');
  }

  // Inject the JS wrapper script once
  await new Promise<void>((resolve, reject) => {
    const scriptId = 'qpdf-wasm-script';
    if (document.getElementById(scriptId)) { resolve(); return; }
    const script = document.createElement('script');
    script.id = scriptId;
    script.src = QPDF_JS_URL;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load QPDF WASM from CDN.'));
    document.head.appendChild(script);
  });

  const factory = (window as any).Module;
  if (typeof factory !== 'function') {
    throw new Error('QPDF factory not found on window.Module after script load.');
  }

  // Detach from window so it doesn't clash with other Emscripten modules
  (window as any).Module = undefined;

  qpdfFactory = factory;
  return factory;
}

/**
 * Create a fresh QPDF WASM instance for a single operation.
 * Must be fresh each time because callMain terminates the Emscripten runtime.
 */
async function createQpdfInstance(): Promise<any> {
  const factory = await loadQpdfFactory();
  return factory({
    noInitialRun: true,
    locateFile: (path: string) =>
      path.endsWith('.wasm') ? QPDF_WASM_URL : path,
  });
}

/**
 * Run a QPDF command and return the output file bytes.
 * Handles both synchronous callMain and ASYNCIFY Promise-returning callMain.
 * Treats ExitStatus(0) as successful execution.
 */
async function runQpdf(
  args: string[],
  inputPath: string,
  outputPath: string,
  inputBytes: Uint8Array,
): Promise<Uint8Array> {
  const qpdf = await createQpdfInstance();

  qpdf.FS.writeFile(inputPath, inputBytes);

  // Suppress QPDF console errors (they're expected for invalid passwords)
  const originalConsoleError = console.error;
  console.error = (...args: any[]) => {
    // Only suppress QPDF-related errors
    const message = args.join(' ');
    if (message.includes('this.program:') || message.includes('qpdf') || message.includes('invalid password')) {
      return; // Suppress
    }
    originalConsoleError(...args);
  };

  let exitOk = false;
  try {
    const ret = qpdf.callMain(args);
    // ASYNCIFY build: callMain returns a Promise
    if (ret && typeof (ret as any).then === 'function') {
      try {
        await ret;
        exitOk = true;
      } catch (e: any) {
        if (e?.name === 'ExitStatus' && e?.status === 0) {
          exitOk = true;
        } else {
          throw e;
        }
      }
    } else {
      // Synchronous build: callMain returned normally
      exitOk = true;
    }
  } catch (e: any) {
    // Emscripten throws ExitStatus when main() calls exit()
    // status 0 = clean exit (success)
    if (e?.name === 'ExitStatus' && e?.status === 0) {
      exitOk = true;
    } else {
      throw new Error(
        `QPDF processing failed (status ${e?.status ?? 'unknown'}): ${e?.message ?? 'Unknown error'}`,
      );
    }
  } finally {
    // Restore console.error
    console.error = originalConsoleError;
  }

  if (!exitOk) {
    throw new Error('QPDF exited with an unexpected status.');
  }

  // Read output into a fresh JS-owned Uint8Array BEFORE any FS cleanup.
  // raw from Emscripten MEMFS is a view into WASM heap — must copy it out.
  let resultBytes: Uint8Array;
  try {
    const raw = qpdf.FS.readFile(outputPath) as Uint8Array;
    // Create a new ArrayBuffer to ensure proper type compatibility
    const buffer = new ArrayBuffer(raw.length);
    resultBytes = new Uint8Array(buffer);
    resultBytes.set(raw);
  } catch {
    throw new Error('QPDF produced no output file. The operation may have failed silently.');
  }

  // Cleanup virtual filesystem
  try { qpdf.FS.unlink(inputPath); } catch {}
  try { qpdf.FS.unlink(outputPath); } catch {}

  return resultBytes;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Fast synchronous check — looks for /Encrypt in the PDF trailer area.
 * Does not require QPDF to be loaded.
 */
export function isEncryptedSync(pdfBytes: Uint8Array): boolean {
  const tail = pdfBytes.slice(Math.max(0, pdfBytes.length - 4096));
  const text = new TextDecoder('latin1').decode(tail);
  return /\/Encrypt[\s\r\n]+\d+/.test(text);
}

/**
 * Encrypt a PDF with AES-256 password protection.
 * 256-bit key = AES-256, supported by all modern PDF viewers (PDF 1.7+).
 * Does NOT require --allow-weak-crypto.
 */
export async function encryptPDF(
  pdfBytes: Uint8Array,
  userPassword: string,
  ownerPassword?: string,
): Promise<Uint8Array> {
  const ownerPwd = ownerPassword || userPassword;

  // qpdf --encrypt <user> <owner> 256 -- /input.pdf /output.pdf
  const args = ['--encrypt', userPassword, ownerPwd, '256', '--', '/input.pdf', '/output.pdf'];

  const result = await runQpdf(args, '/input.pdf', '/output.pdf', pdfBytes);

  return result;
}

/**
 * Remove password protection from an encrypted PDF.
 * Supports RC4-40, RC4-128, AES-128, AES-256.
 */
export async function decryptPDF(
  pdfBytes: Uint8Array,
  password: string,
): Promise<Uint8Array> {
  const args = ['--decrypt', `--password=${password}`, '/input.pdf', '/output.pdf'];

  let result: Uint8Array;
  try {
    result = await runQpdf(args, '/input.pdf', '/output.pdf', pdfBytes);
  } catch {
    throw new Error(
      'Incorrect password or unsupported PDF encryption. Please check your password and try again.',
    );
  }

  return result;
}

/** Packs a PDF as tightly as possible without changing anything you can see. */
export async function packPDF(pdfBytes: Uint8Array): Promise<Uint8Array> {
  return runQpdf(
    ['--object-streams=generate', '--recompress-flate', '--compression-level=9', '--remove-unreferenced-resources=auto', '/input.pdf', '/output.pdf'],
    '/input.pdf',
    '/output.pdf',
    pdfBytes,
  );
}
