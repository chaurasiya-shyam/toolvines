'use client';

import { useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { CARD, Fact } from '@/components/maps/PlacePicker';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { Slider } from '@/components/tools/shared/Controls';
import { EXPLAINERS } from './explainers';

const rupees = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

/** One picture, one short sentence at a time. All steps are also listed below for reading and printing. */
export default function HowItWorks({ id }: { id: string }) {
  const { actors, steps, remember } = EXPLAINERS[id];
  const [index, setIndex] = useState(0);
  const step = steps[index];
  const at = (i: number) => ((i + 0.5) / actors.length) * 100;
  const left = Math.min(at(step.from), at(step.to));
  const span = Math.abs(at(step.from) - at(step.to));
  const back = step.to < step.from;

  return (
    <div className="grid min-w-0 gap-4">
      <section className={CARD} aria-label={`Step ${index + 1} of ${steps.length}`}>
        <div className="relative mx-auto max-w-3xl pt-2">
          <div className="grid" style={{ gridTemplateColumns: `repeat(${actors.length}, minmax(0, 1fr))` }}>
            {actors.map(({ icon: Icon, name }, i) => {
              const on = i === step.from || i === step.to;
              return (
                <div key={name} className="flex min-w-0 flex-col items-center gap-2 px-0.5 text-center">
                  <span className={`grid h-12 w-12 place-items-center rounded-2xl border-2 transition-colors sm:h-16 sm:w-16 ${on ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-200' : 'border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-700 dark:bg-slate-800'}`}><Icon className="h-6 w-6 sm:h-8 sm:w-8" /></span>
                  <span className={`text-xs leading-tight sm:text-sm ${on ? 'font-semibold text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400'}`}>{name}</span>
                </div>
              );
            })}
          </div>
          <div className="relative mt-4 h-4" aria-hidden>
            {span > 0 ? (
              <div className="absolute top-1/2 h-0.5 -translate-y-1/2 bg-indigo-200 dark:bg-indigo-800" style={{ left: `${left}%`, width: `${span}%` }}>
                <span key={index} className={`tv-travel absolute top-1/2 h-3.5 w-3.5 rounded-full bg-indigo-600 ${back ? 'tv-travel-back' : ''}`} />
              </div>
            ) : null}
          </div>
          <p className="mx-auto mt-2 w-fit max-w-full rounded-xl bg-slate-900 px-4 py-2 text-center text-sm font-medium text-white dark:bg-slate-100 dark:text-slate-900">{step.says}</p>
        </div>
        <div className="mx-auto mt-5 max-w-2xl text-center" aria-live="polite">
          <h3 className="text-xl font-bold text-slate-900 dark:text-white">{index + 1}. {step.title}</h3>
          <p className="mt-2 text-base leading-relaxed text-slate-700 dark:text-slate-200 sm:min-h-[5.2rem]">{step.text}</p>
        </div>
        <div className="mx-auto mt-4 flex max-w-2xl items-center justify-between gap-3">
          <ActionBtn variant="secondary" disabled={index === 0} onClick={() => setIndex(index - 1)} icon={<ArrowLeft className="h-4 w-4" />}>Back</ActionBtn>
          <span className="text-sm tabular-nums text-slate-500 dark:text-slate-400">{index + 1} of {steps.length}</span>
          <ActionBtn onClick={() => setIndex((index + 1) % steps.length)} className="flex-row-reverse" icon={<ArrowRight className="h-4 w-4" />}>{index === steps.length - 1 ? 'Start again' : 'Next'}</ActionBtn>
        </div>
      </section>

      {id === 'how-banks-create-money' ? <MoneyRounds /> : null}

      <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section className={CARD}>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">All steps</h3>
          <ol className="mt-2 grid gap-1">
            {steps.map((s, i) => (
              <li key={s.title}>
                <button type="button" aria-current={i === index ? 'step' : undefined} onClick={() => setIndex(i)} className={`w-full rounded-lg p-2.5 text-left text-sm ${i === index ? 'bg-indigo-50 dark:bg-indigo-950/40' : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'}`}>
                  <span className="font-semibold text-slate-900 dark:text-white">{i + 1}. {s.title}.</span>{' '}
                  <span className="text-slate-600 dark:text-slate-300">{s.text}</span>
                </button>
              </li>
            ))}
          </ol>
        </section>
        <section className={CARD}>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">Good to know</h3>
          <ul className="mt-2 grid list-disc gap-2 pl-5 text-sm leading-relaxed text-slate-700 dark:text-slate-200">{remember.map((line) => <li key={line}>{line}</li>)}</ul>
        </section>
      </div>
    </div>
  );
}

function MoneyRounds() {
  const [deposit, setDeposit] = useState(10_000);
  const [kept, setKept] = useState(10);
  const rounds = Array.from({ length: 8 }, (_, i) => deposit * (1 - kept / 100) ** i);
  return (
    <section className={CARD}>
      <h3 className="text-base font-semibold text-slate-900 dark:text-white">Try the numbers</h3>
      <div className="mt-2 grid gap-x-8 md:grid-cols-2">
        <Slider label="First deposit" min={1000} max={100000} step={1000} value={deposit} onChange={setDeposit} />
        <Slider label="Banks keep" min={2} max={50} step={1} value={kept} onChange={setKept} display={`${kept}%`} />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Fact label="First deposit" value={rupees(deposit)} />
        <Fact label="Most it can grow to" value={rupees(deposit / (kept / 100))} />
        <Fact label="First loan" value={rupees(deposit * (1 - kept / 100))} />
      </div>
      <ul className="mt-4 grid gap-1.5" aria-label="Deposit in each round">
        {rounds.map((amount, i) => (
          <li key={i} className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-200">
            <span className="w-16 shrink-0">Round {i + 1}</span>
            <span className="h-3 rounded-full bg-indigo-600" style={{ width: `${(amount / deposit) * 55}%` }} />
            <span className="tabular-nums">{rupees(amount)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
