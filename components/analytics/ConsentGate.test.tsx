import { act, render, screen } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { SkipToMainLink } from '@/components/ui/SkipToMainLink';
import { CookieConsent } from '@/components/ui/CookieConsent';
import { readConsent, saveConsent } from '@/lib/consent';
import { ConsentGate } from './ConsentGate';

const route = vi.hoisted(() => ({ path: '/' }));
vi.mock('next/navigation', () => ({ usePathname: () => route.path }));
beforeEach(() => { localStorage.clear(); route.path = '/'; });

function page() {
  return render(
    <>
      <ConsentGate>analytics loaded</ConsentGate>
      <CookieConsent />
    </>,
  );
}

it('loads analytics only after Accept', () => {
  page();
  expect(screen.queryByText('analytics loaded')).toBeNull();
  act(() => screen.getByRole('button', { name: 'Accept' }).click());
  expect(screen.getByText('analytics loaded')).toBeInTheDocument();
  expect(screen.queryByRole('region', { name: 'Cookie choices' })).toBeNull();
});

it('stays off after Reject and does not ask again', () => {
  const view = page();
  act(() => screen.getByRole('button', { name: 'Reject' }).click());
  view.unmount();
  page();
  expect(screen.queryByText('analytics loaded')).toBeNull();
  expect(screen.queryByRole('region', { name: 'Cookie choices' })).toBeNull();
});

it('respects a saved choice for ads only', () => {
  saveConsent({ analytics: false, ads: true });
  page();
  expect(screen.queryByText('analytics loaded')).toBeNull();
});

it('uses Hindi consent and keyboard navigation labels without activating analytics on private routes', () => {
  route.path = '/hi';
  page();
  render(<SkipToMainLink />);
  expect(screen.getByRole('link', { name: 'मुख्य सामग्री पर जाएं' })).toHaveAttribute('href', '#main-content');
  expect(screen.getByRole('region', { name: 'कुकी विकल्प' })).toBeInTheDocument();
  act(() => screen.getByRole('button', { name: 'अस्वीकार करें' }).click());
  expect(readConsent()).toEqual({ analytics: false, ads: false });
  expect(screen.queryByText('analytics loaded')).toBeNull();
});
