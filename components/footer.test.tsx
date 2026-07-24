import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import React from 'react';
import { Footer } from './footer';

describe('Footer MEDIAPRONET Badge', () => {
  it('should render the MEDIAPRONET badge with correct href, target, rel, and img attributes', () => {
    const { container } = render(<Footer />);
    
    const badgeLink = container.querySelector<HTMLAnchorElement>(
      'a[href="https://mediapronet.com/?utm_source=toolvines.com&utm_medium=badge"]'
    );
    expect(badgeLink).not.toBeNull();
    expect(badgeLink?.getAttribute('target')).toBe('_blank');
    expect(badgeLink?.getAttribute('rel')).toBe('nofollow noopener noreferrer');

    const badgeImg = badgeLink?.querySelector<HTMLImageElement>('img');
    expect(badgeImg).not.toBeNull();
    expect(badgeImg?.getAttribute('src')).toBe('https://mediapronet.com/api/badge?style=classic');
    expect(badgeImg?.getAttribute('alt')).toBe('Curated by MEDIAPRONET');
    expect(badgeImg?.getAttribute('height')).toBe('54');
  });
});
