'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Smartphone, ShieldCheck, Database, Landmark, CheckCircle2, RotateCcw } from 'lucide-react';
import FlowAnimator from '@/components/tools/shared/FlowAnimator';
import type { FlowStep } from '@/components/tools/shared/FlowAnimator';

export default function HowUpiWorks() {
  const [txnStatus, setTxnStatus] = useState<'idle' | 'authorizing' | 'debiting' | 'routing' | 'crediting' | 'success'>('idle');
  const [progress, setProgress] = useState<number>(0);

  const startTransaction = () => {
    setTxnStatus('authorizing');
    setProgress(0);
  };

  useEffect(() => {
    if (txnStatus === 'idle' || txnStatus === 'success') return;

    let timer: NodeJS.Timeout;
    const interval = 50; // update progress every 50ms

    timer = setInterval(() => {
      setProgress((prev) => {
        const next = prev + 2;
        if (next >= 100) {
          clearInterval(timer);
          return 100;
        }
        return next;
      });
    }, interval);

    return () => clearInterval(timer);
  }, [txnStatus]);

  useEffect(() => {
    setTimeout(() => {
      if (progress >= 100) {
        setTxnStatus('success');
      } else if (progress >= 75) {
        setTxnStatus('crediting');
      } else if (progress >= 50) {
        setTxnStatus('routing');
      } else if (progress >= 25) {
        setTxnStatus('debiting');
      }
    }, 0);
  }, [progress]);

  const steps: FlowStep[] = [
    {
      title: 'Sender Initiates & Authorizes',
      description: 'The transaction starts when you input the recipient\'s UPI ID or scan their QR code. You enter your amount and authenticate the payment securely by inputting your 4 or 6 digit UPI MPIN (Mobile PIN).',
      icon: <Smartphone className="h-5 w-5" />,
      visual: (
        <div className="flex flex-col items-center justify-center space-y-4 w-full max-w-xs">
          {/* Smartphone UI */}
          <div className="border-4 border-slate-700 bg-slate-950 rounded-3xl w-full aspect-[9/16] p-4 flex flex-col justify-between shadow-xl relative overflow-hidden">
            {/* Top speaker & camera */}
            <div className="absolute top-2 left-1/2 -translate-x-1/2 h-1.5 w-16 bg-slate-800 rounded-full" />
            
            {/* Header info */}
            <div className="flex justify-between items-center text-[8px] text-slate-500 font-bold pt-2 border-b border-slate-900 pb-2">
              <span>UPI Pay</span>
              <span>19:40</span>
            </div>

            {/* Main transaction UI */}
            <div className="flex-grow flex flex-col justify-center items-center text-center space-y-3">
              <div className="h-10 w-10 bg-indigo-500/10 rounded-full flex items-center justify-center text-indigo-400">
                <Send className="h-5 w-5" />
              </div>
              <div>
                <span className="text-[10px] text-slate-450 block uppercase">Sending To</span>
                <span className="text-xs text-white font-bold font-mono">payee@okhdfcbank</span>
              </div>
              <div className="text-xl font-black text-white font-mono">
                ₹1,500
              </div>
              
              <div className="border border-indigo-900/30 bg-indigo-950/20 p-2 rounded-xl text-center w-full">
                <span className="text-[8px] text-indigo-400 font-bold uppercase block mb-1">Enter UPI PIN</span>
                <div className="flex justify-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-indigo-400" />
                  <span className="h-1.5 w-1.5 rounded-full bg-indigo-400" />
                  <span className="h-1.5 w-1.5 rounded-full bg-indigo-400" />
                  <span className="h-1.5 w-1.5 rounded-full bg-slate-750" />
                  <span className="h-1.5 w-1.5 rounded-full bg-slate-750" />
                  <span className="h-1.5 w-1.5 rounded-full bg-slate-750" />
                </div>
              </div>
            </div>

            {/* Status indicator */}
            <div className="text-[8px] text-slate-600 font-bold text-center border-t border-slate-900 pt-2">
              Secured by UPI Shield
            </div>
          </div>
        </div>
      ),
    },
    {
      title: 'Sender PSP Bank Debit Request',
      description: 'Your mobile payment app (Payment Service Provider or PSP) requests debit clearance from your bank. The bank validates your account balance and locks the specified transfer funds immediately.',
      icon: <Landmark className="h-5 w-5" />,
      visual: (
        <div className="flex flex-col items-center justify-center space-y-4 w-full max-w-sm">
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 w-full relative text-center">
            <Landmark className="h-10 w-10 text-indigo-400 mx-auto mb-2" />
            <span className="text-[10px] font-black text-indigo-400 uppercase tracking-wider block">Sender PSP Bank API</span>
            <div className="my-3 border-y border-slate-900 py-3 space-y-1 text-left font-mono text-[10px] text-slate-350">
              <div>&gt; Connection: Established</div>
              <div>&gt; Auth token: Verified</div>
              <div>&gt; Bal check: ₹18,400 (Sufficient)</div>
              <div className="text-emerald-400">&gt; Status: Debit Approved</div>
            </div>
            <span className="text-[8px] text-slate-550 font-bold">Latency: 450ms</span>
          </div>
        </div>
      ),
    },
    {
      title: 'NPCI Switch Routing',
      description: 'The debit confirmation is pushed to the National Payments Corporation of India (NPCI) central switch. NPCI acts as the interbank clearinghouse, resolving the recipient\'s virtual address and locating the payee\'s receiving bank.',
      icon: <Database className="h-5 w-5" />,
      visual: (
        <div className="flex flex-col items-center justify-center space-y-4 w-full max-w-sm">
          <div className="bg-slate-950 border-2 border-indigo-600 rounded-2xl p-5 w-full relative text-center shadow-lg shadow-indigo-900/10">
            <Database className="h-10 w-10 text-indigo-400 mx-auto mb-2 animate-pulse" />
            <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest block">NPCI Central Switch Router</span>
            
            <div className="mt-4 grid grid-cols-2 gap-2 text-left font-mono text-[9px] text-slate-400 bg-slate-900/50 p-2.5 rounded-lg border border-slate-800">
              <div>VPA Target: payee@okhdfcbank</div>
              <div>Mapped Bank: HDFC Bank Ltd</div>
              <div>Txn Reference: 429188049188</div>
              <div>IMPS Bridge: Activated</div>
            </div>
            
            <div className="absolute inset-0 border border-indigo-500 rounded-2xl animate-ping opacity-10 pointer-events-none" />
          </div>
        </div>
      ),
    },
    {
      title: 'Receiver Bank Credit & Confirmation',
      description: 'NPCI directs a credit request to the recipient\'s bank. The receiver\'s bank completes the ledger credit and fires back an API credit confirmation to NPCI, which notifies both sender and recipient phones instantaneously.',
      icon: <CheckCircle2 className="h-5 w-5" />,
      visual: (
        <div className="flex flex-col items-center justify-center space-y-6 w-full max-w-md">
          {/* Stepper demonstration transaction trigger */}
          <div className="flex flex-col items-center gap-3 w-full bg-slate-50 dark:bg-slate-950/40 p-5 rounded-2xl border border-slate-200 dark:border-slate-850">
            {txnStatus === 'idle' ? (
              <button
                onClick={startTransaction}
                className="flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md shadow-emerald-600/10 transition-all active:scale-95"
              >
                <Send className="h-4 w-4" />
                <span>Simulate Timed UPI Payment</span>
              </button>
            ) : txnStatus === 'success' ? (
              <div className="flex flex-col items-center text-center space-y-3">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: [0, 1.2, 1] }}
                  className="h-12 w-12 bg-emerald-500 rounded-full flex items-center justify-center text-white"
                >
                  <CheckCircle2 className="h-7 w-7 stroke-[3]" />
                </motion.div>
                <div>
                  <span className="text-emerald-600 dark:text-emerald-400 font-black text-sm uppercase tracking-wider block">Payment Successful</span>
                  <span className="text-[10px] text-slate-500 block">Funds cleared in 2.2 seconds!</span>
                </div>
                <button
                  onClick={() => { setTxnStatus('idle'); setProgress(0); }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-[10px] font-bold text-slate-650 hover:bg-slate-100 dark:hover:bg-slate-900"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Restart Simulation</span>
                </button>
              </div>
            ) : (
              <div className="w-full space-y-3">
                <div className="flex justify-between text-xs font-bold">
                  <span className="capitalize text-indigo-600 dark:text-indigo-400">{txnStatus}...</span>
                  <span>{progress}%</span>
                </div>
                <div className="w-full h-2.5 bg-slate-150 dark:bg-slate-800 rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-indigo-600"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                
                {/* Visual routing nodes flow */}
                <div className="grid grid-cols-4 gap-2 pt-2 text-[8px] font-black text-center text-slate-400">
                  <span className={progress >= 25 ? 'text-indigo-600 dark:text-indigo-400' : ''}>Sender</span>
                  <span className={progress >= 50 ? 'text-indigo-600 dark:text-indigo-400' : ''}>Debit Bank</span>
                  <span className={progress >= 75 ? 'text-indigo-600 dark:text-indigo-400' : ''}>NPCI Routing</span>
                  <span className={progress >= 95 ? 'text-indigo-600 dark:text-indigo-400' : ''}>Credit Bank</span>
                </div>
              </div>
            )}
          </div>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="text-center max-w-xl mx-auto space-y-2">
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
          How UPI Works Explainer
        </h1>
        <p className="text-sm text-slate-650 dark:text-slate-405">
          Unified Payments Interface routing animation from sender MPIN verification to final ledger settlement switch.
        </p>
      </div>

      <FlowAnimator toolId="how-upi-works" steps={steps} />

      {/* Semantic list for crawlers */}
      <div className="sr-only">
        <h2>UPI Interbank Settlement Summary</h2>
        <ol>
          {steps.map((s, idx) => (
            <li key={idx}>
              <h3>{s.title}</h3>
              <p>{s.description}</p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
