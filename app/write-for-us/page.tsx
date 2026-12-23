import type { Metadata } from 'next';
import { WriteForUs } from '@/components/blog/WriteForUs';

export const metadata: Metadata = {
  title: 'Write for the ToolVines Blog',
  description: 'Send an original article to the ToolVines blog. Our team reviews every article before it is published.',
  alternates: { canonical: '/write-for-us' },
  // Kept out of search: indexed "write for us" pages mostly attract link spam.
  robots: { index: false, follow: true },
};

export default function WriteForUsPage() {
  return (
    <main className="min-h-screen py-10 sm:py-14">
      <div className="mx-auto w-full max-w-3xl space-y-8 px-4 sm:px-6">
        <header className="space-y-3">
          <h1 className="text-3xl font-black tracking-tight text-slate-900 dark:text-slate-100 sm:text-4xl">
            Write for the ToolVines blog
          </h1>
          <p className="leading-relaxed text-slate-600 dark:text-slate-300">
            Share a practical guide with our readers. We review every article before it goes live, and you can follow
            its progress from a private link.
          </p>
          <ul className="list-disc space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-300">
            <li>It must be your own original work, not published anywhere else.</li>
            <li>It should teach the reader something useful. We decline adverts and paid links.</li>
            <li>We may edit articles for clarity and length.</li>
          </ul>
        </header>
        <WriteForUs />
      </div>
    </main>
  );
}
