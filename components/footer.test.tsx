import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import React from 'react';
import { Footer } from './footer';

describe('Footer Component', () => {
  it('should render clean footer without external directory badges', () => {
    const { container } = render(<Footer />);
    
    const productHuntLink = container.querySelector<HTMLAnchorElement>(
      'a[href*="producthunt.com"]'
    );
    expect(productHuntLink).toBeNull();

    const mediaProNetLink = container.querySelector<HTMLAnchorElement>(
      'a[href*="mediapronet.com"]'
    );
    expect(mediaProNetLink).toBeNull();
  });
});
