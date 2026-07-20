import type { Metadata } from 'next';
import { getSiteUrl } from '@/lib/site-url';

const SITE_URL = getSiteUrl();

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description:
    'Read the ToolVines Privacy Policy to understand how privacy-first processing, analytics, cookies, and data protection are handled.',
  alternates: {
    canonical: '/privacy',
  },
  openGraph: {
    title: 'Privacy Policy | ToolVines',
    description:
      'Learn how ToolVines protects your privacy with on-device workflows and limited data collection.',
    url: '/privacy',
    siteName: 'ToolVines',
    type: 'article',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'ToolVines Privacy Policy',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Privacy Policy | ToolVines',
    description:
      'Learn how ToolVines protects your privacy with on-device workflows and limited data collection.',
    images: ['/og-image.png'],
  },
};

const updatedOn = 'June 21, 2026';

export default function PrivacyPage() {
  return (
    <main className="min-h-[70vh] bg-linear-to-b from-slate-50 via-white to-cyan-50 py-14">
      <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8">
        <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <header className="border-b border-slate-200 pb-6">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-600">Legal</p>
            <h1 className="mt-2 text-3xl font-bold text-slate-900 sm:text-4xl">Privacy Policy</h1>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              This policy explains how ToolVines, owned and operated by NeelStack Solutions Private Limited, handles personal information when you use our online tools and website.
            </p>
            <p className="mt-2 text-xs font-medium text-slate-500">Last updated: {updatedOn}</p>
          </header>

          <div className="mt-8 space-y-8 text-sm leading-7 text-slate-700">
            <section>
              <h2 className="text-lg font-semibold text-slate-900">1. Introduction</h2>
              <p className="mt-2">
                ToolVines is a browser-first productivity platform developed and operated by NeelStack Solutions Private Limited. We provide high-utility online tools for images, PDFs, documents, calculators, and developer workflows. We are committed to privacy by design and minimal data collection while providing reliable services.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">2. Information We Collect &amp; Store</h2>
              <p className="mt-2">We collect limited information required to operate and improve the website, including:</p>
              <ul className="mt-2 list-disc space-y-1 pl-6">
                <li>Basic analytics events (page views, referrers, device/browser type, and approximate region).</li>
                <li>Technical logs for performance, uptime monitoring, and error diagnostics.</li>
                <li>Information you explicitly share through email support requests.</li>
              </ul>
              <p className="mt-2">
                <strong>Browser-Local Storage:</strong> We use browser-based storage mechanisms (such as `localStorage` and `sessionStorage`) to cache API responses and retain user preferences locally on your device. This cached data includes public data (like currency exchange rates, country stats, holiday databases, and solar calculation parameters) to optimize performance and respect external API rate limits. No personal identifiers are stored in this cache.
              </p>
              <p className="mt-2">We do not require account creation for normal tool usage.</p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">3. Browser-Based Processing</h2>
              <p className="mt-2">
                Most ToolVines tools process files directly in your browser. This means your files (such as PDFs, images, or document uploads) do not leave your device during processing, which reduces privacy risk and improves user control.
              </p>
              <p className="mt-2">
                If a tool workflow ever requires server-side processing in the future, we will update this policy and clearly disclose processing behavior in the interface.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">4. Cookies, Analytics &amp; Tracking</h2>
              <p className="mt-2">
                ToolVines uses essential cookies and privacy-conscious analytics to understand product performance, detect errors, and improve usability. These analytics tools are only loaded after you provide consent through our cookie banner:
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-6">
                <li><strong>Google Analytics (GA4):</strong> Helps us measure traffic and user engagement patterns.</li>
                <li><strong>Microsoft Clarity:</strong> Helps us analyze user behavior and identify UI friction through session recordings and heatmaps.</li>
                <li><strong>Vercel Analytics:</strong> Measures web vitals, speed performance, and page view statistics.</li>
              </ul>
              <p className="mt-2">
                You can manage cookies and revoke your consent at any time via your browser settings or by clearing your cookies.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">5. Third-Party APIs &amp; Data Disclosures</h2>
              <p className="mt-2">
                To deliver real-time data, some of our tools make direct API requests to external, third-party services. When you interact with these tools, the following third-party APIs may process minimal technical details:
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-6">
                <li><strong>ipapi.co (Geolocation API):</strong> Used to detect your approximate location (country, region) based on your IP address to pre-fill regional preferences (e.g., currency, timezone, country parameters). Your IP is shared temporarily to fulfill this request.</li>
                <li><strong>open.er-api.com (Exchange Rate API):</strong> Used to fetch current exchange rates for our Currency Converter.</li>
                <li><strong>restcountries.com:</strong> Sourced for country list information and regional statistics.</li>
                <li><strong>api.worldbank.org:</strong> Fetched to provide country developmental indicators and average life expectancies.</li>
                <li><strong>openholidaysapi.org:</strong> Sourced for public and business holiday dates globally.</li>
                <li><strong>fdo.rocketlaunch.live:</strong> Sourced for live rocket launch scheduling data.</li>
                <li><strong>wheretheiss.at:</strong> Sourced for real-time ISS tracking telemetry.</li>
                <li><strong>NASA Open APIs:</strong> Sourced for the Astronomy Picture of the Day (APOD) imagery.</li>
                <li><strong>uselessfacts.jsph.pl:</strong> Sourced for fun trivia widgets.</li>
              </ul>
              <p className="mt-2">
                These third-party providers process requested data under their own respective privacy policies.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">6. Data Security</h2>
              <p className="mt-2">
                We apply reasonable technical and organizational safeguards to protect service data, including transport encryption,
                operational monitoring, and dependency maintenance.
              </p>
              <p className="mt-2">
                No internet service can guarantee absolute security, but we continually improve controls to reduce risks.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">7. User Rights</h2>
              <p className="mt-2">
                Depending on your location, you may have rights related to access, correction, deletion, or objection to certain data
                processing. You may also request clarification about what data categories are handled by ToolVines.
              </p>
              <p className="mt-2">To exercise applicable rights, contact us using the email below.</p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">8. Contact Information</h2>
              <p className="mt-2">For privacy questions, requests, or concerns, contact:</p>
              <a
                href="mailto:contact@toolvines.com"
                className="mt-2 inline-flex min-h-11 items-center font-semibold text-indigo-700 underline decoration-indigo-300 decoration-2 underline-offset-4 hover:text-indigo-800"
              >
                contact@toolvines.com
              </a>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">9. Changes To This Policy</h2>
              <p className="mt-2">
                We may update this Privacy Policy as products, laws, or operational practices evolve. Material updates will be reflected by
                changing the &quot;Last updated&quot; date on this page.
              </p>
            </section>
          </div>
        </article>
      </div>
    </main>
  );
}
