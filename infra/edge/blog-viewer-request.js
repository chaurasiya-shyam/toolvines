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

function handler(event) {
  const request = event.request;
  const hostHeader = request.headers.host ? request.headers.host.value : 'toolvines.com';
  const host = hostHeader.split(':')[0].toLowerCase();
  let uri = request.uri || '/blog';
  const qs = formatQuery(request.querystring);
  const appendQs = (target) => {
    if (!qs) return target;
    return target.includes('?') ? `${target}&${qs}` : `${target}?${qs}`;
  };

  const isOriginHost =
    host.endsWith('.cloudfront.net') ||
    host.endsWith('.amazonaws.com') ||
    host === 'localhost';

  // Forward original viewer host safely to Lambda (since host header is stripped for Function URLs)
  request.headers['x-tv-viewer-host'] = { value: host };

  if (host === 'www.toolvines.com') {
    return redirectResponse(308, appendQs(`https://toolvines.com${uri}`));
  }

  if (!isOriginHost && host.endsWith('.toolvines.com')) {
    return redirectResponse(301, appendQs(`https://toolvines.com${uri}`));
  }

  if (uri.length > 1 && uri.endsWith('/')) {
    return redirectResponse(301, appendQs(uri.slice(0, -1)));
  }

  if (uri.endsWith('.html')) {
    return redirectResponse(301, appendQs(uri.slice(0, -'.html'.length)));
  }

  return request;
}
