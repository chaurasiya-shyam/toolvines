import cf from 'cloudfront';

const kvsHandle = cf.kvs();

async function kvsGet(key) {
  try {
    return await kvsHandle.get(key);
  } catch (e) {
    return null;
  }
}

function formatQuery(querystring) {
  if (!querystring) return '';
  const parts = [];
  for (const k in querystring) {
    const entry = querystring[k];
    if (!entry) continue;
    if (entry.multiValue && entry.multiValue.length > 0) {
      for (let i = 0; i < entry.multiValue.length; i++) {
        const mv = entry.multiValue[i];
        parts.push(mv.value !== undefined && mv.value !== '' ? `${k}=${mv.value}` : k);
      }
    } else if (entry.value !== undefined && entry.value !== '') {
      parts.push(`${k}=${entry.value}`);
    } else {
      parts.push(k);
    }
  }
  return parts.length > 0 ? parts.join('&') : '';
}

function redirectResponse(statusCode, location) {
  return {
    statusCode: statusCode,
    statusDescription: statusCode === 308 ? 'Permanent Redirect' : 'Moved Permanently',
    headers: {
      location: { value: location },
      'cache-control': { value: 'public, max-age=3600' },
      'access-control-allow-origin': { value: '*' },
      'access-control-allow-methods': { value: 'GET, HEAD, OPTIONS' },
    },
  };
}

// One canonical page per search intent (see docs: SEO consolidation). Each helper returns the
// canonical path for a legacy/duplicate URL, or '' when the URL is already canonical.
var CONVERTER_TOKEN = { jpg: 'jpg', jpeg: 'jpg', png: 'png', webp: 'webp', avif: 'avif', bmp: 'bmp', tiff: 'tiff', tif: 'tiff' };

function canonicalIntentPath(uri) {
  // /compress-jpg-to-50kb, /compress-jpeg-to-50kb -> /compress-jpg-to/50kb ; /compress-png-to-50kb -> /compress-png-to/50kb
  var kb = uri.match(/^\/compress-(jpg|jpeg|png)-to-(\d+)kb$/i);
  if (kb) {
    var fmt = kb[1].toLowerCase() === 'png' ? 'png' : 'jpg';
    return '/compress-' + fmt + '-to/' + kb[2] + 'kb';
  }
  // /image-to/50kb, /image-to-50kb, /compress-image-to-50kb -> /compress-image-to/50kb
  var imageTo = uri.match(/^\/(?:image-to\/|image-to-|compress-image-to-)(\d+kb)$/i);
  if (imageTo) {
    return '/compress-image-to/' + imageTo[1].toLowerCase();
  }
  // Converter twins: jpeg-* -> jpg-*, tif -> tiff (jpg-to-jpeg and jpeg-to-jpg stay: real searches)
  var conv = uri.match(/^\/([a-z]+)-to-([a-z]+)$/i);
  if (conv) {
    var src = conv[1].toLowerCase();
    var dst = conv[2].toLowerCase();
    if (CONVERTER_TOKEN[src] && CONVERTER_TOKEN[dst]) {
      var pair = src + '-to-' + dst;
      if (pair === 'jpg-to-jpeg' || pair === 'jpeg-to-jpg') return '';
      var nSrc = CONVERTER_TOKEN[src];
      var nDst = CONVERTER_TOKEN[dst];
      if (nSrc === src && nDst === dst) return '';
      if (nSrc === nDst) return '/tools/universal-image-converter';
      return '/' + nSrc + '-to-' + nDst;
    }
  }
  return '';
}

function hasFileExtension(uri) {
  const lastSlash = uri.lastIndexOf('/');
  const segment = lastSlash >= 0 ? uri.slice(lastSlash + 1) : uri;
  return segment.includes('.');
}

function isStaticS3PassThrough(uri) {
  if (
    uri.startsWith('/_next/') ||
    uri.startsWith('/libs/') ||
    uri.startsWith('/fonts/') ||
    uri.startsWith('/icons/') ||
    uri.startsWith('/.well-known/') ||
    uri.startsWith('/sitemaps/') ||
    hasFileExtension(uri)
  ) {
    return true;
  }
  return false;
}

async function handler(event) {
  const request = event.request;
  const hostHeader = request.headers.host ? request.headers.host.value : 'toolvines.com';
  const host = hostHeader.split(':')[0].toLowerCase();
  let uri = request.uri || '/';
  const qs = formatQuery(request.querystring);
  const appendQs = (target) => {
    if (!qs) return target;
    return target.includes('?') ? `${target}&${qs}` : `${target}?${qs}`;
  };

  // 1. Canonical www -> apex 308 redirect
  if (host === 'www.toolvines.com') {
    return redirectResponse(308, appendQs(`https://toolvines.com${uri}`));
  }

  // Trailing slash: one URL per page. Pages 301 to the slash-less form; assets are only normalized.
  if (uri.length > 1 && uri.endsWith('/')) {
    uri = uri.slice(0, -1);
    if (!isStaticS3PassThrough(uri)) {
      return redirectResponse(301, appendQs(uri));
    }
  }

  // 2. Skip asset/extension requests cleanly unless static redirect applies
  if (!isStaticS3PassThrough(uri)) {
    // Pattern redirects (mirrored in next.config.mjs redirects())
    const intentTarget = canonicalIntentPath(uri);
    if (intentTarget) {
      return redirectResponse(301, appendQs(intentTarget));
    }

    if (uri === '/studio' || uri.startsWith('/studio/')) {
      return redirectResponse(301, '/tools');
    }

    // Subdomain detection (skip cloudfront.net / amazonaws.com preview origins)
    const isOriginHost =
      host.endsWith('.cloudfront.net') ||
      host.endsWith('.amazonaws.com') ||
      host === 'localhost';

    let subdomain = '';
    if (!isOriginHost && host.endsWith('.toolvines.com')) {
      const subCandidate = host.slice(0, host.length - '.toolvines.com'.length);
      if (subCandidate && subCandidate !== 'www' && subCandidate !== 'dev' && !subCandidate.includes('.')) {
        subdomain = subCandidate;
      }
    }

    if (subdomain) {
      const subTarget = await kvsGet(`sub:${subdomain}`);
      if (subTarget) {
        if (uri === '/' || uri === subTarget) {
          request.uri = `${subTarget}.html`;
          return request;
        }
        return redirectResponse(301, appendQs(`https://toolvines.com${uri}`));
      }
      // Unconfigured tool subdomain fallback -> canonical /tools/<subdomain>
      return redirectResponse(301, appendQs(`https://toolvines.com/tools/${subdomain}`));
    }

    // Root domain requests: enforce canonical subdomain 301s and legacy 301s
    if (!isOriginHost && host === 'toolvines.com') {
      const targetSub = await kvsGet(`subredir:${uri}`);
      if (targetSub) {
        return redirectResponse(301, appendQs(`https://${targetSub}.toolvines.com/`));
      }
    }

    const r301 = await kvsGet(`r301:${uri}`);
    if (r301) {
      return redirectResponse(301, appendQs(r301));
    }
  } else {
    // Also handle legacy sitemap alias redirects if queried directly
    const r301 = await kvsGet(`r301:${uri}`);
    if (r301) {
      return redirectResponse(301, appendQs(r301));
    }
  }

  // 3. Map clean extensionless routes to Next.js static HTML files on S3
  if (uri === '/') {
    request.uri = '/index.html';
  } else if (!isStaticS3PassThrough(uri) && !uri.endsWith('.html')) {
    request.uri = `${uri}.html`;
  }

  return request;
}
