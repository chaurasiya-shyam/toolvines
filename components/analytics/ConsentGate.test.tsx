import { act, render, screen } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { CookieConsent } from '@/components/ui/CookieConsent';
import { saveConsent } from '@/lib/consent';
import { ConsentGate } from './ConsentGate';

vi.mock('next/navigation', () => ({ usePathname: () => '/' }));
beforeEach(() => localStorage.clear());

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
