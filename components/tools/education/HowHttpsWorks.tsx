'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, FileCheck, Key, Lock, ShieldAlert, ShieldCheck, Eye, EyeOff, Info } from 'lucide-react';
import FlowAnimator from '@/components/tools/shared/FlowAnimator';
import type { FlowStep } from '@/components/tools/shared/FlowAnimator';

export default function HowHttpsWorks() {
  const [isEncrypted, setIsEncrypted] = useState<boolean>(true);

  const steps: FlowStep[] = [
    {
      title: 'Client Hello Handshake',
      description: 'The client browser initiates a secure session request by sending a Client Hello packet. This contains the supported TLS versions, cryptographic cipher suites, and a client-generated random string.',
      icon: <Shield className="h-5 w-5" />,
      visual: (
        <div className="flex flex-col items-center justify-center space-y-4 w-full max-w-md">
          <div className="flex items-center gap-6 bg-slate-950 p-6 rounded-2xl border border-slate-800 w-full relative">
            <div className="flex flex-col items-center">
              <div className="h-10 w-10 bg-indigo-500/10 rounded-full border border-indigo-500/30 flex items-center justify-center text-indigo-400">🌐</div>
              <span className="text-[10px] text-slate-500 font-bold mt-1 uppercase">Browser</span>
            </div>
            
            {/* Pulsing request path */}
            <div className="flex-1 h-1 bg-slate-800 relative rounded">
              <motion.div
                animate={{ left: ['0%', '100%'] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
                className="absolute top-1/2 -translate-y-1/2 h-3 w-3 bg-indigo-500 rounded-full shadow-md shadow-indigo-500/30"
              />
            </div>

            <div className="flex flex-col items-center">
              <div className="h-10 w-10 bg-slate-850 rounded-full border border-slate-800 flex items-center justify-center text-slate-500">🏦</div>
              <span className="text-[10px] text-slate-500 font-bold mt-1 uppercase">Server</span>
            </div>
          </div>
          <span className="text-[10px] font-mono text-slate-500">Payload: ClientHello [TLS 1.3, AES_256_GCM]</span>
        </div>
      ),
    },
    {
      title: 'Server Certificate Verification',
      description: 'The server responds with its Server Hello and its public TLS Certificate. The browser inspects the cryptographic signature against pre-installed Root Certificates from trusted Certificate Authorities (CAs) to verify domain ownership.',
      icon: <FileCheck className="h-5 w-5" />,
      visual: (
        <div className="flex flex-col items-center justify-center space-y-4 w-full max-w-md">
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 w-full relative overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3">
              <div className="flex items-center gap-2">
                <FileCheck className="h-5 w-5 text-emerald-400" />
                <span className="text-xs font-bold text-slate-200">SSL/TLS Certificate</span>
              </div>
              <span className="text-[10px] bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded font-black">VALID</span>
            </div>
            
            <div className="space-y-1.5 font-mono text-[10px] text-slate-400">
              <div><span className="text-slate-650">Issued To:</span> example.com</div>
              <div><span className="text-slate-650">Issued By:</span> Digicert Trusted CA G4</div>
              <div><span className="text-slate-650">Validity:</span> Active (AES-256 Signature)</div>
              <div><span className="text-slate-650">Public Key:</span> RSA_2048 [0x9F41E...]</div>
            </div>
          </div>
        </div>
      ),
    },
    {
      title: 'Key Exchange & Agreement',
      description: 'Using asymmetric cryptography, the browser creates a dynamic pre-master secret key. It encrypts this secret with the server\'s public key and transmits it. Only the server holds the private key required to decrypt it.',
      icon: <Key className="h-5 w-5" />,
      visual: (
        <div className="flex flex-col items-center justify-center space-y-6 w-full max-w-md">
          <div className="grid grid-cols-2 gap-4 w-full">
            <div className="border border-slate-800 bg-slate-950 p-4 rounded-xl text-center">
              <span className="text-[9px] font-black text-indigo-400 uppercase tracking-wider block mb-2">Browser Encrypts</span>
              <div className="mx-auto h-8 w-8 rounded bg-indigo-500/15 flex items-center justify-center text-indigo-400 font-mono text-xs">
                Key A
              </div>
              <span className="text-[9px] text-slate-500 block mt-2">Public Key</span>
            </div>

            <div className="border border-slate-800 bg-slate-950 p-4 rounded-xl text-center">
              <span className="text-[9px] font-black text-emerald-400 uppercase tracking-wider block mb-2">Server Decrypts</span>
              <div className="mx-auto h-8 w-8 rounded bg-emerald-500/15 flex items-center justify-center text-emerald-400 font-mono text-xs">
                Key B
              </div>
              <span className="text-[9px] text-slate-500 block mt-2">Private Key</span>
            </div>
          </div>
        </div>
      ),
    },
    {
      title: 'Secure Encrypted Tunnel',
      description: 'With the shared master session key established, the tunnel transitions to rapid symmetric encryption. All subsequent HTTP headers and bodies are encrypted before sending, keeping user data hidden from local network snoopers.',
      icon: <Lock className="h-5 w-5" />,
      visual: (
        <div className="flex flex-col items-center justify-center space-y-6 w-full max-w-md">
          {/* Plaintext vs Crypt Toggle */}
          <div className="flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800/50 w-full">
            <button
              onClick={() => setIsEncrypted(false)}
              className={`flex-1 rounded-lg py-1.5 text-center text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                !isEncrypted ? 'bg-white text-rose-600 shadow-sm dark:bg-slate-900 dark:text-rose-400' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              <span>Without HTTPS</span>
            </button>
            <button
              onClick={() => setIsEncrypted(true)}
              className={`flex-1 rounded-lg py-1.5 text-center text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                isEncrypted ? 'bg-white text-emerald-600 shadow-sm dark:bg-slate-900 dark:text-emerald-400' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>With HTTPS</span>
            </button>
          </div>

          {/* Visualization box */}
          <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-2xl p-5 w-full shadow-sm relative overflow-hidden">
            <div className="flex justify-between items-center mb-3">
              <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Intercepted Network Payload</span>
              {isEncrypted ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                  <EyeOff className="h-3.5 w-3.5" />
                  <span>Secure Cipher</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-600 dark:text-rose-400">
                  <Eye className="h-3.5 w-3.5" />
                  <span>Exposed Data</span>
                </span>
              )}
            </div>

            <AnimatePresence mode="wait">
              {isEncrypted ? (
                <motion.div
                  key="encrypted"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="bg-emerald-950/20 border border-emerald-900/20 rounded-xl p-4 font-mono text-xs text-emerald-500 leading-relaxed break-all"
                >
                  {"{"}
                  <br />
                  &nbsp;&nbsp;username: &quot;admin&quot;,
                  <br />
                  &nbsp;&nbsp;password: &quot;<strong>u92m3gf08hg0qg78e02j3g</strong>&quot; <span className="text-slate-500 text-[10px] italic">(AES-256 encrypted)</span>
                  <br />
                  {"}"}
                </motion.div>
              ) : (
                <motion.div
                  key="unencrypted"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="bg-rose-950/20 border border-rose-900/20 rounded-xl p-4 font-mono text-xs text-rose-500 leading-relaxed"
                >
                  {"{"}
                  <br />
                  &nbsp;&nbsp;username: &quot;admin&quot;,
                  <br />
                  &nbsp;&nbsp;password: &quot;<strong className="underline decoration-wavy">secretpassword123</strong>&quot; <span className="text-rose-650 text-[10px] italic">(plaintext exposed)</span>
                  <br />
                  {"}"}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="text-center max-w-xl mx-auto space-y-2">
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
          How HTTPS Works Explainer
        </h1>
        <p className="text-sm text-slate-650 dark:text-slate-405">
          Follow the SSL/TLS secure handshake process and test how encryption prevents credentials exposure.
        </p>
      </div>

      <FlowAnimator toolId="how-https-works" steps={steps} />

      {/* Semantic structure for crawler indices */}
      <div className="sr-only">
        <h2>HTTPS Encryption Steps Summary</h2>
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
