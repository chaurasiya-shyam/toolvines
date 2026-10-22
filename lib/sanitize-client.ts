import DOMPurify from 'dompurify';

/**
 * Sanitizes arbitrary HTML to prevent XSS vulnerabilities,
 * attribute breakouts, and malicious script execution.
 */
export function sanitizeHtml(html: string): string {
  if (!html) return '';
  if (typeof window === 'undefined') {
    return html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  }
  return DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
    ADD_ATTR: ['target', 'rel'],
  });
}

