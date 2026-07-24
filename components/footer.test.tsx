import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import React from 'react';
import { Footer } from './footer';

describe('Footer Badges', () => {
  it('should render Product Hunt badge and not render MEDIAPRONET badge', () => {
    const { container } = render(<Footer />);
    
    const productHuntLink = container.querySelector<HTMLAnchorElement>(
      'a[href*="producthunt.com"]'
    );
    expect(productHuntLink).not.toBeNull();

    const mediaProNetLink = container.querySelector<HTMLAnchorElement>(
      'a[href*="mediapronet.com"]'
    );
    expect(mediaProNetLink).toBeNull();
  });
});
