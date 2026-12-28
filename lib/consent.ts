/**
 * Cookie choices. Google Analytics and Clarity load only after opt-in. Ads can load
 * only after explicit opt-in, and never load in Europe until Google's
 * certified consent message is switched on.
 *
 * The blog is served as plain HTML without React, so buildBlogConsentHtml() repeats
 * these rules in a script. Change both together.
 */
export const CONSENT_KEY = 'tv_consent_v1';
export const CONSENT_EVENT = 'cookie-consent-changed';
export const OPEN_CONSENT_EVENT = 'cookie-consent-open';

export interface Consent {
  analytics: boolean;
  ads: boolean;
}

export const NO_CONSENT: Consent = { analytics: false, ads: false };

export function parseConsent(raw: string | null | undefined): Consent | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<Consent> | null;
    if (!value || typeof value !== 'object') return null;
    return { analytics: value.analytics === true, ads: value.ads === true };
  } catch {
    return null;
  }
}

/** Time zones used in the EEA, UK and Switzerland. Errs towards asking for consent. */
export function isConsentRegion(timeZone: string | null | undefined): boolean {
  if (!timeZone) return true;
  return (
    /^Europe\/(?!Moscow|Istanbul|Minsk|Samara|Volgograd|Saratov|Ulyanovsk|Astrakhan|Kirov)/.test(timeZone) ||
    /^(Atlantic\/(Reykjavik|Canary|Madeira|Azores|Faroe)|Arctic\/Longyearbyen|Asia\/(Nicosia|Famagusta)|Africa\/Ceuta|GB|Eire|Portugal|Poland|Iceland|CET|EET|WET|MET)$/.test(timeZone)
  );
}

export type AdMode = 'none' | 'non-personalized' | 'personalized';

export function getAdMode(consent: Consent | null, timeZone: string | undefined, googleCmpEnabled: boolean): AdMode {
  if (!consent?.ads) return 'none';
  // Explicit ToolVines consent is necessary, not sufficient for regions requiring a CMP.
  if (isConsentRegion(timeZone) && !googleCmpEnabled) return 'none';
  return 'personalized';
}

export function isGoogleCmpEnabled(): boolean {
  return process.env.NEXT_PUBLIC_GOOGLE_CMP_ENABLED === 'true';
}

export function getTimeZone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
}

export function readConsent(): Consent | null {
  try {
    return parseConsent(window.localStorage.getItem(CONSENT_KEY));
  } catch {
    return null;
  }
}

const ANALYTICS_COOKIE = /^(_ga|_gid|_gat|_clck|_clsk)/;

function deleteAnalyticsCookies() {
  const host = window.location.hostname;
  const root = host.split('.').slice(-2).join('.');
  for (const part of document.cookie.split(';')) {
    const name = part.split('=')[0].trim();
    if (!ANALYTICS_COOKIE.test(name)) continue;
    for (const domain of ['', `; domain=${host}`, `; domain=.${root}`]) {
      document.cookie = `${name}=; path=/; max-age=0${domain}`;
    }
  }
}

export function saveConsent(next: Consent): void {
  const previous = readConsent();
  try {
    window.localStorage.setItem(CONSENT_KEY, JSON.stringify(next));
  } catch {
    // Storage is blocked. Nothing optional loads, and the banner returns next visit.
  }
  window.dispatchEvent(new Event(CONSENT_EVENT));

  const withdrawn = (previous?.analytics && !next.analytics) || (previous?.ads && !next.ads);
  if (previous?.analytics && !next.analytics) deleteAnalyticsCookies();
  // Scripts that already ran cannot be unloaded any other way.
  if (withdrawn) window.location.reload();
}

/** Embeds a value in an inline script without letting it close the script tag. */
function js(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

export function buildBlogConsentHtml(options: { gaId: string; clarityId: string; adsClientId: string }): string {
  const button =
    'min-height:44px;flex:1;padding:0 16px;border-radius:12px;border:1px solid #4338ca;background:#fff;color:#3730a3;font-weight:700;font-size:14px;cursor:pointer';
  return `<section id="tv-consent" role="region" aria-label="Cookie choices" hidden style="position:fixed;left:12px;right:12px;bottom:12px;z-index:60;max-width:480px;margin:0 auto;padding:16px;border-radius:16px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;box-shadow:0 12px 32px rgba(15,23,42,.18)">
    <p style="font-size:14px;line-height:1.5;margin:0 0 12px">May we use analytics cookies to improve ToolVines, and cookies for personalised ads? The site works either way. <a href="/cookie-policy" style="color:#4338ca;text-decoration:underline">Cookie policy</a></p>
    <div style="display:flex;gap:8px"><button type="button" data-tv-consent="0" style="${button}">Reject</button><button type="button" data-tv-consent="1" style="${button}">Accept</button></div>
  </section>
  <script>
    (function () {
      var KEY = ${js(CONSENT_KEY)}, GA = ${js(options.gaId)}, CLARITY = ${js(options.clarityId)}, ADS = ${js(options.adsClientId)}, CMP = ${js(isGoogleCmpEnabled())};
      function read() { try { var v = JSON.parse(localStorage.getItem(KEY)); return v && typeof v === 'object' ? v : null; } catch (e) { return null; } }
      function load(src, cross) { var s = document.createElement('script'); s.async = true; s.src = src; if (cross) s.crossOrigin = 'anonymous'; document.head.appendChild(s); }
      function analytics() {
        if (GA) {
          window.dataLayer = window.dataLayer || [];
          window.gtag = function () { window.dataLayer.push(arguments); };
          window.gtag('js', new Date()); window.gtag('config', GA);
          load('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA));
        }
        if (CLARITY) {
          window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
          load('https://www.clarity.ms/tag/' + CLARITY);
        }
      }
      var consentRegion = (${isConsentRegion.toString()});
      var zone; try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) {}
      var choice = read(), europe = consentRegion(zone);
      function ads() {
        if (!ADS || (europe && !CMP)) return;
        window.adsbygoogle = window.adsbygoogle || [];
        load('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(ADS), true);
        var units = document.querySelectorAll('[data-tv-ad-unit]');
        for (var i = 0; i < units.length; i++) {
          units[i].hidden = false;
          window.adsbygoogle.push({});
        }
      }
      if (choice && choice.ads === true) ads();
      if (choice && choice.analytics === true) analytics();
      if (!choice) {
        var box = document.getElementById('tv-consent');
        box.hidden = false;
        box.addEventListener('click', function (event) {
          var value = event.target.getAttribute && event.target.getAttribute('data-tv-consent');
          if (value === null) return;
          var yes = value === '1';
          try { localStorage.setItem(KEY, JSON.stringify({ analytics: yes, ads: yes })); } catch (e) {}
          box.hidden = true;
          if (yes && read() && read().ads === true) { analytics(); ads(); }
        });
      }
    })();
  </script>`;
}
