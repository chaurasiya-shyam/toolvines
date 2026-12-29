import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import process from 'node:process';

const PORT = 3210;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const MAX_RUNTIME_MS = 120000;
const require = createRequire(import.meta.url);
const nextBinPath = require.resolve('next/dist/bin/next');

function assert(condition: unknown, message: string) {
  if (!condition) {
    throw new Error(message);
  }
}

async function waitForServer(url: string, attempts = 50) {
  for (let index = 0; index < attempts; index += 1) {
    try {
      const response = await fetch(url);
      if (response.ok || response.status === 404) {
        return;
      }
    } catch {
      // keep retrying until the server is ready
    }

    await new Promise((resolve) => setTimeout(resolve, 200));
  }

  throw new Error('Timed out waiting for the production server to start.');
}

function extractCanonical(html: string) {
  const links = html.match(/<link[^>]+>/gi);
  if (!links) return null;
  
  for (const link of links) {
    if (/rel=["']canonical["']/i.test(link)) {
      const hrefMatch = link.match(/href=["']([^"']+)["']/i);
      if (hrefMatch) {
        return hrefMatch[1];
      }
    }
  }
  return null;
}

function canonicalEndsWith(html: string, path: string) {
  const canonical = extractCanonical(html);
  return Boolean(canonical && canonical.endsWith(path));
}

function extractTitle(html: string) {
  return html.match(/<title>([^<]+)<\/title>/i)?.[1] ?? null;
}

function hasMetaRobotsNoindex(html: string) {
  const metas = html.match(/<meta[^>]+>/gi);
  if (!metas) return false;
  for (const meta of metas) {
    if (/name=["']robots["']/i.test(meta) && /content=["'][^"']*noindex[^"']*["']/i.test(meta)) {
      return true;
    }
  }
  return false;
}

function hasNotFoundBody(html: string) {
  return html.includes('This page could not be found') || html.includes('<h1>404</h1>') || html.includes('>404<');
}

function hasSchemaType(html: string, schemaType: string) {
  const normalized = html.replace(/\s+/g, ' ');
  return normalized.includes(`\"@type\":\"${schemaType}\"`) || normalized.includes(`"@type":"${schemaType}"`);
}

function countSectionLinks(html: string, heading: string) {
  const normalized = html.replace(/\s+/g, ' ');
  const sectionMatch = normalized.match(new RegExp(`<h2[^>]*>${heading}<\\/h2>(.*?)<\\/section>`, 'i'));
  if (!sectionMatch || !sectionMatch[1]) {
    return 0;
  }

  const links = [...sectionMatch[1].matchAll(/href="\/tools\/([^"]+)"/g)].map((match) => match[1]);
  return new Set(links).size;
}

async function fetchHtml(path: string) {
  const response = await fetch(`${BASE_URL}${path}`);
  const html = await response.text();
  return { response, html };
}

function filterIgnorableServerStderr(stderr: string) {
  const ignorablePatterns = [/NoFallbackError/i, /ignore-listed frames/i];

  return stderr
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0)
    .filter((line) => !ignorablePatterns.some((pattern) => pattern.test(line)))
    .join('\n');
}

async function stopServer(server: ReturnType<typeof spawn>) {
  if (server.killed || server.exitCode !== null) {
    return;
  }

  server.kill('SIGTERM');

  await new Promise<void>((resolve) => {
    const timeout = setTimeout(() => {
      if (!server.killed && server.exitCode === null) {
        server.kill('SIGKILL');
      }
      resolve();
    }, 2000);

    server.once('exit', () => {
      clearTimeout(timeout);
      resolve();
    });
  });
}

async function main() {
  const server = spawn(process.execPath, [nextBinPath, 'start', '--port', String(PORT)], {
    cwd: process.cwd(),
    // Ignore stdout to avoid pipe backpressure stalls in CI runners.
    stdio: ['ignore', 'ignore', 'pipe'],
  });

  let capturedStdErr = '';
  let shouldSurfaceServerStdErr = false;
  const startedAt = Date.now();
  const timeoutHandle = setTimeout(() => {
    shouldSurfaceServerStdErr = true;
    if (!server.killed && server.exitCode === null) {
      server.kill('SIGKILL');
    }
  }, MAX_RUNTIME_MS);

  timeoutHandle.unref();

  server.stderr.on('data', (chunk) => {
    capturedStdErr += chunk.toString();
  });

  try {
    await waitForServer(`${BASE_URL}/tools/image-resizer`);

    const toolPage = await fetchHtml('/tools/image-resizer');
    assert(toolPage.response.status === 200, 'Tool page should return 200.');
    assert(!hasMetaRobotsNoindex(toolPage.html), 'Production tool page must not have a noindex robots meta tag.');
    const toolCanonical = extractCanonical(toolPage.html);
    assert(
      Boolean(toolCanonical && (toolCanonical.endsWith('/tools/image-resizer') || toolCanonical.includes('image-resizer.toolvines.com'))),
      'Tool page canonical tag mismatch.'
    );
    assert(extractTitle(toolPage.html)?.includes('Image Resizer'), 'Tool page title mismatch.');
    assert(hasSchemaType(toolPage.html, 'FAQPage'), 'Tool page should render FAQ schema.');
    assert(hasSchemaType(toolPage.html, 'BreadcrumbList'), 'Tool page should render breadcrumb schema.');
    assert(hasSchemaType(toolPage.html, 'SoftwareApplication'), 'Tool page should render SoftwareApplication schema.');
    assert(countSectionLinks(toolPage.html, 'Related Tools') <= 6, 'Related Tools section should stay bounded.');
    assert(countSectionLinks(toolPage.html, 'Same Category Tools') <= 6, 'Same Category Tools section should stay bounded.');

    const categoryPage = await fetchHtml('/categories/image-tools');
    assert(categoryPage.response.status === 200, 'Category page should return 200.');
    const categoryCanonical = extractCanonical(categoryPage.html);
    assert(
      Boolean(categoryCanonical && (categoryCanonical.endsWith('/categories/image-tools') || categoryCanonical.includes('image.toolvines.com'))),
      'Category page canonical tag mismatch.'
    );
    assert(hasSchemaType(categoryPage.html, 'CollectionPage'), 'Category page should render CollectionPage schema.');
    assert(hasSchemaType(categoryPage.html, 'FAQPage'), 'Category page should render FAQ schema.');
    assert(hasSchemaType(categoryPage.html, 'BreadcrumbList'), 'Category page should render breadcrumb schema.');

    const intentPage = await fetchHtml('/compress-image-to/50kb');
    assert(intentPage.response.status === 200, 'Intent page should return 200.');
    assert(canonicalEndsWith(intentPage.html, '/compress-image-to/50kb'), 'Intent page canonical tag mismatch.');

    // Legacy duplicate URLs permanently redirect to their one canonical page.
    for (const [legacy, canonical] of [
      ['/image-to/50kb', '/compress-image-to/50kb'],
      ['/compress-jpg-to-50kb', '/compress-jpg-to/50kb'],
      ['/compress-jpeg-to-20kb', '/compress-jpg-to/20kb'],
      ['/unlock-pdf', '/tools/pdf-unlocker'],
    ] as const) {
      const res = await fetch(`${BASE_URL}${legacy}`, { redirect: 'manual' });
      const location = res.headers.get('location') || '';
      assert(
        (res.status === 301 || res.status === 308) && location.endsWith(canonical),
        `${legacy} should permanently redirect to ${canonical} (got ${res.status} ${location}).`,
      );
    }

    const missingToolPage = await fetchHtml('/tools/__missing-tool__');
    assert(
      missingToolPage.response.status === 404 || hasNotFoundBody(missingToolPage.html) || hasMetaRobotsNoindex(missingToolPage.html),
      'Missing tool page should render as a not found or noindex page.',
    );

    const invalidImageTargetPage = await fetchHtml('/compress-image-to/0kb');
    assert(
      invalidImageTargetPage.response.status === 404 || hasNotFoundBody(invalidImageTargetPage.html) || hasMetaRobotsNoindex(invalidImageTargetPage.html),
      'Invalid image target page should render as a not found or noindex page.',
    );

    const missingCategoryPage = await fetchHtml('/categories/__missing-category__');
    assert(
      missingCategoryPage.response.status === 404 || hasNotFoundBody(missingCategoryPage.html) || hasMetaRobotsNoindex(missingCategoryPage.html),
      'Missing category page should render as a not found or noindex page.',
    );

    assert(Date.now() - startedAt < MAX_RUNTIME_MS, `SEO render smoke exceeded ${MAX_RUNTIME_MS}ms timeout.`);

    console.log('Rendered SEO smoke checks passed.');
    console.log(`- base URL: ${BASE_URL}`);
  } catch (error) {
    shouldSurfaceServerStdErr = true;
    throw error;
  } finally {
    clearTimeout(timeoutHandle);
    await stopServer(server);

    const filteredStdErr = filterIgnorableServerStderr(capturedStdErr).trim();
    if (filteredStdErr && shouldSurfaceServerStdErr) {
      process.stderr.write(`${filteredStdErr}\n`);
    }
  }
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`seo-render-smoke failed: ${message}`);
  process.exitCode = 1;
});
