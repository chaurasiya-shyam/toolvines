function handler(event) {
  const request = event.request;
  const response = event.response;
  const headers = response.headers;
  const uri = request.uri || '/';
  const hostHeader = request.headers.host ? request.headers.host.value : '';
  const host = hostHeader.split(':')[0].toLowerCase();

  // Protect staging/preview origins and private /admin or /dashboard routes from search engine indexing
  if (
    host.endsWith('.cloudfront.net') ||
    host.endsWith('.amazonaws.com') ||
    host.includes('dev.toolvines.com') ||
    uri === '/admin' ||
    uri === '/admin.html' ||
    uri.startsWith('/admin/') ||
    uri === '/dashboard' ||
    uri === '/dashboard.html' ||
    uri.startsWith('/dashboard/')
  ) {
    headers['x-robots-tag'] = { value: 'noindex, nofollow' };
  }

  headers['x-content-type-options'] = { value: 'nosniff' };
  headers['referrer-policy'] = { value: 'strict-origin-when-cross-origin' };
  headers['strict-transport-security'] = { value: 'max-age=63072000; includeSubDomains; preload' };
  headers['permissions-policy'] = {
    value: 'camera=(self), microphone=(self), display-capture=(self), geolocation=(self)',
  };

  if (uri.endsWith('.html') || uri === '/') {
    headers['content-signal'] = { value: 'search=yes, ai-input=yes, ai-train=no' };
    headers['link'] = {
      value: '</llms.txt>; rel="alternate"; type="text/markdown", </.well-known/ai-catalog.json>; rel="ai-catalog", </.well-known/agent-card.json>; rel="agent-card", </.well-known/mcp-server-card.json>; rel="mcp-server-card"',
    };
  }

  if (uri.startsWith('/embed/')) {
    headers['x-frame-options'] = { value: 'ALLOWALL' };
  } else {
    headers['x-frame-options'] = { value: 'SAMEORIGIN' };
  }

  return response;
}
