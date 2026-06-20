'use client';

import React, { useEffect, useState } from 'react';
import Script from 'next/script';

type ClarityProps = {
  projectId: string;
};

export function Clarity({ projectId }: ClarityProps) {
  const [consent, setConsent] = useState<boolean | null>(null);

  useEffect(() => {
    const checkConsent = () => {
      if (typeof window !== 'undefined') {
        const val = localStorage.getItem('tv_cookie_consent');
        setConsent(val === 'accepted');
      }
    };
    checkConsent();
    window.addEventListener('cookie-consent-changed', checkConsent);
    return () => window.removeEventListener('cookie-consent-changed', checkConsent);
  }, []);

  if (consent !== true || !projectId) {
    return null;
  }

  return (
    <Script id="microsoft-clarity" strategy="afterInteractive">
      {`
        (function(c,l,a,r,i,t,y){
            c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
            t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
            y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
        })(window,document,"clarity","script","${projectId}");
      `}
    </Script>
  );
}
