'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Smartphone, ShieldCheck, Database, Landmark, CheckCircle2, RotateCcw, XCircle, AlertTriangle, Delete } from 'lucide-react';
import FlowAnimator from '@/components/tools/shared/FlowAnimator';
import type { FlowStep } from '@/components/tools/shared/FlowAnimator';

type FailMode = 'none' | 'insufficient' | 'timeout';

const FAIL_MODE_LABELS: Record<FailMode, { label: string; style: string }> = {
  none:        { label: 'Success Flow',        style: 'bg-emerald-600 text-white' },
  insufficient:{ label: 'Insufficient Balance',style: 'bg-amber-600 text-white' },
  timeout:     { label: 'NPCI Timeout',         style: 'bg-rose-600 text-white' },
};

export default function HowUpiWorks() {
  const [txnStatus, setTxnStatus] = useState<'idle' | 'authorizing' | 'debiting' | 'routing' | 'crediting' | 'success' | 'failed'>('idle');
  const [progress, setProgress] = useState<number>(0);
  const [failMode, setFailMode] = useState<FailMode>('none');
  const [failReason, setFailReason] = useState<string>('');

  // PIN numpad state
  const [pin, setPin] = useState<string>('');
  const maxPin = 6;

  const handleNumpadPress = (digit: string) => {
    if (pin.length < maxPin) setPin(prev => prev + digit);
  };
  const handleNumpadDelete = () => setPin(prev => prev.slice(0, -1));

  const startTransaction = () => {
    setTxnStatus('authorizing');
    setProgress(0);
    setFailReason('');
  };

  useEffect(() => {
    if (txnStatus === 'idle' || txnStatus === 'success' || txnStatus === 'failed') return;

    let timer: NodeJS.Timeout;
    const interval = 50;

    timer = setInterval(() => {
      setProgress((prev) => {
        const next = prev + 2;

        // Inject failure at specific thresholds
        if (failMode === 'insufficient' && next >= 26) {
          clearInterval(timer);
          setTxnStatus('failed');
          setFailReason('Debit failed: Insufficient Balance. Available ₹200, Required ₹1,500.');
          return 26;
        }
        if (failMode === 'timeout' && next >= 52) {
          clearInterval(timer);
          setTxnStatus('failed');
          setFailReason('NPCI Switch timeout: Network error. Transaction auto-reversed.');
          return 52;
        }

        if (next >= 100) {
          clearInterval(timer);
          return 100;
        }
        return next;
      });
    }, interval);

    return () => clearInterval(timer);
  }, [txnStatus, failMode]);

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
      description: 'The transaction starts when you input the recipient\'s UPI ID or scan their QR code. You enter your amount and authenticate the payment securely by inputting your 4 or 6 digit UPI MPIN (Mobile PIN). Try the numpad below!',
      icon: <Smartphone className="h-5 w-5" />,
      visual: (
        <div className="flex flex-col items-center justify-center space-y-3 w-full max-w-xs">
          {/* Smartphone UI */}
          <div className="border-4 border-slate-700 bg-slate-950 rounded-3xl w-full p-4 flex flex-col justify-between shadow-xl relative overflow-hidden">
            {/* Top speaker */}
            <div className="absolute top-2 left-1/2 -translate-x-1/2 h-1.5 w-16 bg-slate-800 rounded-full" />

            {/* Header */}
            <div className="flex justify-between items-center text-[8px] text-slate-500 font-bold pt-2 border-b border-slate-900 pb-2">
              <span>UPI Pay</span>
              <span>19:40</span>
            </div>

            {/* Transaction info */}
            <div className="flex flex-col items-center text-center space-y-2 py-3">
              <div className="h-8 w-8 bg-indigo-500/10 rounded-full flex items-center justify-center text-indigo-400">
                <Send className="h-4 w-4" />
              </div>
              <div>
                <span className="text-[9px] text-slate-450 block uppercase">Sending To</span>
                <span className="text-[10px] text-white font-bold font-mono">payee@okhdfcbank</span>
              </div>
              <div className="text-lg font-black text-white font-mono">₹1,500</div>

              {/* PIN bubbles */}
              <div className="border border-indigo-900/30 bg-indigo-950/20 p-2 rounded-xl text-center w-full">
                <span className="text-[8px] text-indigo-400 font-bold uppercase block mb-1">Enter UPI MPIN</span>
                <div className="flex justify-center gap-1.5">
                  {Array.from({ length: maxPin }).map((_, i) => (
                    <span
                      key={i}
                      className={`h-2.5 w-2.5 rounded-full transition-all ${
                        i < pin.length ? 'bg-indigo-400 scale-110' : 'bg-slate-700'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Numpad */}
            <div className="grid grid-cols-3 gap-1">
              {['1','2','3','4','5','6','7','8','9','','0','⌫'].map((key, idx) => {
                if (key === '') {
                  return <div key={idx} className="py-1.5" />;
                }
                return (
                  <button
                    key={idx}
                    onClick={() => key === '⌫' ? handleNumpadDelete() : handleNumpadPress(key)}
                    className={`py-1.5 rounded-lg text-xs font-bold transition-all select-none ${
                      key === '⌫'
                        ? 'text-rose-400 hover:bg-rose-900/20 active:scale-95'
                        : 'text-white hover:bg-slate-800 active:scale-95 active:bg-indigo-800'
                    }`}
                    aria-label={key === '⌫' ? 'Delete digit' : `Digit ${key}`}
                  >
                    {key === '⌫' ? <Delete className="h-3.5 w-3.5 mx-auto" /> : key}
                  </button>
                );
              })}
            </div>

            {/* Submit PIN button */}
            {pin.length === maxPin && (
              <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}>
                <button
                  onClick={() => setPin('')}
                  className="mt-2 w-full py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold rounded-xl transition-all active:scale-95"
                >
                  <ShieldCheck className="h-3 w-3 inline mr-1" />
                  PIN Verified ✓
                </button>
              </motion.div>
            )}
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
        <div className="flex flex-col items-center justify-center space-y-5 w-full max-w-md">

          {/* Failure Mode Toggle */}
          <div className="w-full">
            <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5 block">Simulate Transaction Outcome:</span>
            <div className="flex gap-2 flex-wrap">
              {(Object.keys(FAIL_MODE_LABELS) as FailMode[]).map(mode => (
                <button
                  key={mode}
                  onClick={() => { setFailMode(mode); setTxnStatus('idle'); setProgress(0); setFailReason(''); }}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all border ${
                    failMode === mode
                      ? FAIL_MODE_LABELS[mode].style
                      : 'border-slate-700 text-slate-500 hover:text-slate-300'
                  }`}
                >
                  {FAIL_MODE_LABELS[mode].label}
                </button>
              ))}
            </div>
          </div>

          {/* Simulator */}
          <div className="flex flex-col items-center gap-3 w-full bg-slate-50 dark:bg-slate-950/40 p-5 rounded-2xl border border-slate-200 dark:border-slate-850">
            {txnStatus === 'idle' ? (
              <button
                onClick={startTransaction}
                className="flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md shadow-emerald-600/10 transition-all active:scale-95"
              >
                <Send className="h-4 w-4" />
                <span>Simulate UPI Payment</span>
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
            ) : txnStatus === 'failed' ? (
              <AnimatePresence>
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex flex-col items-center text-center space-y-3 w-full"
                >
                  <div className="h-12 w-12 bg-rose-500 rounded-full flex items-center justify-center text-white">
                    <XCircle className="h-7 w-7 stroke-[2.5]" />
                  </div>
                  <div>
                    <span className="text-rose-500 font-black text-sm uppercase tracking-wider block">Transaction Failed</span>
                    <span className="text-[10px] text-slate-500 block mt-1">{failReason}</span>
                  </div>
                  <div className="flex items-center gap-1.5 bg-amber-950/20 border border-amber-900/30 rounded-xl p-2.5 w-full text-[9px] font-mono text-amber-400">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span>Amount is automatically reversed within 2 hours under RBI mandate.</span>
                  </div>
                  <button
                    onClick={() => { setTxnStatus('idle'); setProgress(0); setFailReason(''); }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-800 text-[10px] font-bold text-slate-400 hover:bg-slate-900"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Try Again</span>
                  </button>
                </motion.div>
              </AnimatePresence>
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
