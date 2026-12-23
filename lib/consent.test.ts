import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildBlogConsentHtml, CONSENT_KEY, getAdMode, isConsentRegion, parseConsent, readConsent, saveConsent } from './consent';

afterEach(() => {
  localStorage.clear();
  document.head.innerHTML = '';
  document.body.innerHTML = '';
  delete (window as any).adsbygoogle;
  vi.restoreAllMocks();
});

describe('consent rules', () => {
  it('treats missing or damaged values as no choice', () => {
    for (const raw of [null, '', 'accepted', '{', '1', 'null']) expect(parseConsent(raw)).toBeNull();
    expect(parseConsent('{"analytics":true}')).toEqual({ analytics: true, ads: false });
  });

  it('recognises European time zones and is careful when unknown', () => {
    for (const zone of ['Europe/Berlin', 'Europe/London', 'Atlantic/Reykjavik', undefined]) expect(isConsentRegion(zone)).toBe(true);
    for (const zone of ['Asia/Kolkata', 'America/New_York', 'Europe/Moscow']) expect(isConsentRegion(zone)).toBe(false);
  });

  it('never personalises ads without consent, and shows none in Europe without the Google message', () => {
    expect(getAdMode(null, 'Asia/Kolkata', false)).toBe('non-personalized');
    expect(getAdMode({ analytics: true, ads: false }, 'Asia/Kolkata', false)).toBe('non-personalized');
    expect(getAdMode({ analytics: false, ads: true }, 'Asia/Kolkata', false)).toBe('personalized');
    expect(getAdMode({ analytics: true, ads: true }, 'Europe/Paris', false)).toBe('none');
    expect(getAdMode(null, 'Europe/Paris', true)).toBe('personalized');
  });

  it('saves and reads a choice', () => {
    saveConsent({ analytics: true, ads: false });
    expect(readConsent()).toEqual({ analytics: true, ads: false });
  });
});

describe('blog consent script', () => {
  function run(zone: string, stored?: object) {
    if (stored) localStorage.setItem(CONSENT_KEY, JSON.stringify(stored));
    vi.spyOn(Intl, 'DateTimeFormat').mockImplementation((() => ({ resolvedOptions: () => ({ timeZone: zone }) })) as any);
    const html = buildBlogConsentHtml({ gaId: 'G-TEST', clarityId: 'abc', adsClientId: 'ca-pub-1234567890' });
    document.body.innerHTML = html;
    const code = document.body.querySelector('script')!.textContent!;
    new Function(code)();
    return () => [...document.head.querySelectorAll('script')].map((s) => new URL(s.src).hostname);
  }
  const banner = () => document.getElementById('tv-consent')!;

  it('loads no analytics before a choice, then loads it on accept', () => {
    const hosts = run('Asia/Kolkata');
    expect(hosts()).toEqual(['pagead2.googlesyndication.com']);
    expect((window as any).adsbygoogle.requestNonPersonalizedAds).toBe(1);
    expect(banner().hidden).toBe(false);
    banner().querySelector<HTMLButtonElement>('[data-tv-consent="1"]')!.click();
    expect(hosts()).toContain('www.googletagmanager.com');
    expect(hosts()).toContain('www.clarity.ms');
    expect(readConsent()).toEqual({ analytics: true, ads: true });
    expect(banner().hidden).toBe(true);
  });

  it('remembers a rejection', () => {
    const hosts = run('Asia/Kolkata');
    banner().querySelector<HTMLButtonElement>('[data-tv-consent="0"]')!.click();
    expect(hosts()).toEqual(['pagead2.googlesyndication.com']);
    expect(readConsent()).toEqual({ analytics: false, ads: false });
  });

  it('loads nothing in Europe before a choice', () => {
    expect(run('Europe/Berlin')()).toEqual([]);
  });

  it('does not ask again after a choice', () => {
    run('Asia/Kolkata', { analytics: false, ads: false });
    expect(banner().hidden).toBe(true);
  });
});
