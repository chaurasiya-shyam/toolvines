import Link from 'next/link';
import { ArrowRight, FileDown, FileUp, MonitorCog } from 'lucide-react';

const STEPS = [
  { icon: FileUp, title: 'You choose a file', text: 'The page opens it straight from your phone or computer.' },
  { icon: MonitorCog, title: 'Your browser does the work', text: 'Merging, resizing and converting run on your own device.' },
  { icon: FileDown, title: 'You save the result', text: 'No watermark, no account, and no copy left with us.' },
];

interface FileJourneySectionProps {
  localCount: number;
  onlineCount: number;
}

/** Explains, in plain words, where a file goes. The counts come from the catalogue. */
export function FileJourneySection({ localCount, onlineCount }: FileJourneySectionProps) {
  return (
    <section
      aria-labelledby="file-journey-title"
      className="border-b border-slate-100 bg-slate-50/70 px-4 py-14 dark:border-slate-800/80 dark:bg-slate-900/40 sm:px-6 lg:px-8"
    >
      <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-2 lg:items-center">
        <div className="space-y-5">
          <h2 id="file-journey-title" className="text-3xl font-black leading-tight tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            Where does your file go? Nowhere.
          </h2>
          <p className="text-base leading-relaxed text-slate-600 dark:text-slate-400">
            {localCount} ToolVines tools, including every PDF merge, split and image resize, work entirely inside your
            browser. The other {onlineCount} use the internet for live data or AI, and each of those says so on its page.
          </p>
          <Link href="/tools" className="tv-btn-primary inline-flex h-12 items-center gap-2 px-7 text-sm font-bold">
            See all tools
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <ol className="space-y-3">
          {STEPS.map((step, index) => (
            <li
              key={step.title}
              className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400">
                <step.icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {index + 1}. {step.title}
                </h3>
                <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
