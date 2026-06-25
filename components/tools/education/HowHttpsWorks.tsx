'use client';

import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, FileCheck, Key, Lock, ShieldAlert, ShieldCheck, Eye, EyeOff, AlertTriangle } from 'lucide-react';
import FlowAnimator from '@/components/tools/shared/FlowAnimator';
import type { FlowStep } from '@/components/tools/shared/FlowAnimator';

type CertStatus = 'valid' | 'expired' | 'mismatch' | 'self-signed';

const CERT_CONFIGS: Record<CertStatus, {
  label: string; badge: string; badgeStyle: string; lockColor: string;
  issuer: string; validity: string; warning: string | null;
}> = {
  valid: {
    label: 'Valid Certificate',
    badge: 'VALID',
    badgeStyle: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400',
    lockColor: 'text-emerald-400',
    issuer: 'DigiCert Trusted CA G4',
    validity: 'Active (AES-256 Signature)',
    warning: null,
  },
  expired: {
    label: 'Expired Certificate',
    badge: 'EXPIRED',
    badgeStyle: 'bg-amber-500/10 border-amber-500/20 text-amber-400',
    lockColor: 'text-amber-400',
    issuer: 'DigiCert Trusted CA G4',
    validity: '⚠ Expired on Jan 15, 2024',
    warning: 'Your connection may not be private. Attackers might be trying to steal your information.',
  },
  mismatch: {
    label: 'Domain Mismatch',
    badge: 'INVALID',
    badgeStyle: 'bg-rose-500/10 border-rose-500/20 text-rose-400',
    lockColor: 'text-rose-400',
    issuer: 'DigiCert Trusted CA G4',
    validity: 'Active — Wrong domain',
    warning: 'The certificate is for "different-site.com" — Not for the domain you are visiting.',
  },
  'self-signed': {
    label: 'Self-Signed Cert',
    badge: 'UNTRUSTED',
    badgeStyle: 'bg-rose-500/10 border-rose-500/20 text-rose-400',
    lockColor: 'text-rose-400',
    issuer: '⚠ Self-Signed (Not a CA)',
    validity: 'Active — No CA verification',
    warning: 'This certificate was not issued by a trusted Certificate Authority. Anyone could have issued it.',
  },
};

/** Simple visual cipher — rotate each letter by 13 positions (ROT-style) for demonstration */
function simulateEncrypt(text: string): string {
  return text.split('').map(c => {
    const code = c.charCodeAt(0);
    if (code >= 65 && code <= 90) return String.fromCharCode(((code - 65 + 13) % 26) + 65);
    if (code >= 97 && code <= 122) return String.fromCharCode(((code - 97 + 13) % 26) + 97);
    return c === ' ' ? '█' : String.fromCharCode(code + 3);
  }).join('');
}

export default function HowHttpsWorks() {
  const [isEncrypted, setIsEncrypted] = useState<boolean>(true);
  const [certStatus, setCertStatus] = useState<CertStatus>('valid');
  const [userText, setUserText] = useState('my_password_123');

  const certConfig = CERT_CONFIGS[certStatus];
  const encryptedDisplay = useMemo(() => simulateEncrypt(userText), [userText]);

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
          <span className="text-[10px] font-mono text-slate-500">Payload: ClientHello [TLS 1.3, AES_256_GCM, ECDHE_RSA]</span>
        </div>
      ),
    },
    {
      title: 'Server Certificate Verification',
      description: 'The server responds with its Server Hello and its public TLS Certificate. The browser inspects the cryptographic signature against pre-installed Root Certificates from trusted Certificate Authorities (CAs) to verify domain ownership.',
      icon: <FileCheck className="h-5 w-5" />,
      visual: (
        <div className="flex flex-col items-center justify-center space-y-4 w-full max-w-md">
          {/* Certificate status selector */}
          <div className="flex flex-wrap justify-center gap-1.5 w-full">
            {(Object.keys(CERT_CONFIGS) as CertStatus[]).map(status => (
              <button
                key={status}
                onClick={() => setCertStatus(status)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-all ${
                  certStatus === status
                    ? CERT_CONFIGS[status].badgeStyle
                    : 'border-slate-800 text-slate-500 hover:text-slate-300'
                }`}
              >
                {CERT_CONFIGS[status].label}
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={certStatus}
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.2 }}
              className="w-full"
            >
              {/* Browser lock icon */}
              <div className={`flex items-center gap-2 mb-2 px-3 py-2 bg-slate-950 border rounded-xl ${certConfig.warning ? 'border-rose-500/30' : 'border-slate-800'}`}>
                <Lock className={`h-4 w-4 ${certConfig.lockColor}`} />
                <span className={`text-[10px] font-mono ${certConfig.warning ? 'text-rose-400' : 'text-emerald-400'}`}>
                  {certConfig.warning ? 'Not Secure' : 'Connection is Secure'}
                </span>
              </div>

              {/* Cert card */}
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 w-full relative overflow-hidden">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3">
                  <div className="flex items-center gap-2">
                    <FileCheck className={`h-5 w-5 ${certConfig.lockColor}`} />
                    <span className="text-xs font-bold text-slate-200">SSL/TLS Certificate</span>
                  </div>
                  <span className={`text-[10px] bg-transparent border px-2 py-0.5 rounded font-black ${certConfig.badgeStyle}`}>
                    {certConfig.badge}
                  </span>
                </div>

                <div className="space-y-1.5 font-mono text-[10px] text-slate-400">
                  <div><span className="text-slate-650">Issued To:</span> example.com</div>
                  <div><span className="text-slate-650">Issued By:</span> {certConfig.issuer}</div>
                  <div><span className="text-slate-650">Validity:</span> {certConfig.validity}</div>
                  <div><span className="text-slate-650">Public Key:</span> RSA_2048 [0x9F41E...]</div>
                </div>

                {certConfig.warning && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-3 flex items-start gap-2 bg-rose-950/20 border border-rose-500/20 rounded-xl p-3 text-[10px] text-rose-400 font-mono"
                  >
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                    <span>{certConfig.warning}</span>
                  </motion.div>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      ),
    },
    {
      title: 'Key Exchange & Agreement',
      description: "Using asymmetric cryptography, the browser creates a dynamic pre-master secret key. It encrypts this secret with the server's public key and transmits it. Only the server holds the private key required to decrypt it.",
      icon: <Key className="h-5 w-5" />,
      visual: (
        <div className="flex flex-col items-center justify-center space-y-6 w-full max-w-md">
          <div className="grid grid-cols-2 gap-4 w-full">
            {/* Public Key — Browser encrypts */}
            <div className="border border-slate-800 bg-slate-950 p-4 rounded-xl text-center flex flex-col items-center gap-2">
              <span className="text-[9px] font-black text-indigo-400 uppercase tracking-wider">Browser Encrypts</span>
              {/* Open lock SVG */}
              <svg viewBox="0 0 32 32" className="h-10 w-10 text-indigo-400" fill="none" stroke="currentColor" strokeWidth={2}>
                <rect x="6" y="14" width="20" height="14" rx="3" className="fill-indigo-500/10" />
                <path d="M11 14V10a5 5 0 0 1 10 0" strokeLinecap="round" strokeDasharray="4 2" />
                <circle cx="16" cy="21" r="2" className="fill-indigo-400" />
              </svg>
              <span className="text-[9px] text-slate-500 font-mono">Public Key</span>
              <span className="text-[8px] text-indigo-400/70 font-mono">RSA_2048 — shared openly</span>
            </div>

            {/* Private Key — Server decrypts */}
            <div className="border border-emerald-800/40 bg-slate-950 p-4 rounded-xl text-center flex flex-col items-center gap-2">
              <span className="text-[9px] font-black text-emerald-400 uppercase tracking-wider">Server Decrypts</span>
              {/* Closed lock SVG */}
              <svg viewBox="0 0 32 32" className="h-10 w-10 text-emerald-400" fill="none" stroke="currentColor" strokeWidth={2}>
                <rect x="6" y="14" width="20" height="14" rx="3" className="fill-emerald-500/10" />
                <path d="M11 14V10a5 5 0 0 1 10 0V14" strokeLinecap="round" />
                <circle cx="16" cy="21" r="2" className="fill-emerald-400" />
              </svg>
              <span className="text-[9px] text-slate-500 font-mono">Private Key</span>
              <span className="text-[8px] text-emerald-400/70 font-mono">Kept secret — server only</span>
            </div>
          </div>
          <div className="text-[10px] text-center text-slate-500 font-mono bg-slate-950 border border-slate-800 rounded-xl p-2.5 w-full">
            Pre-master secret encrypted with Public Key → sent to server → decrypted with Private Key → shared session key derived
          </div>
        </div>
      ),
    },
    {
      title: 'Secure Encrypted Tunnel',
      description: 'With the shared master session key established, the tunnel transitions to rapid symmetric encryption. All subsequent HTTP headers and bodies are encrypted before sending, keeping user data hidden from local network snoopers.',
      icon: <Lock className="h-5 w-5" />,
      visual: (
        <div className="flex flex-col items-center justify-center space-y-4 w-full max-w-md">
          {/* HTTPS Toggle */}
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

          {/* Custom text sandbox */}
          <div className="w-full">
            <div className="flex justify-between text-[10px] font-mono text-slate-500 mb-1">
              <span>Type a secret to see it encrypted:</span>
            </div>
            <input
              type="text"
              value={userText}
              onChange={e => setUserText(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              placeholder="Type any message..."
              aria-label="Message to encrypt"
            />
          </div>

          {/* Visualization box */}
          <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-2xl p-5 w-full shadow-sm relative overflow-hidden">
            <div className="flex justify-between items-center mb-3">
              <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Intercepted Network Payload</span>
              {isEncrypted ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                  <EyeOff className="h-3.5 w-3.5" />
                  <span>AES-256 Cipher</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-600 dark:text-rose-400">
                  <Eye className="h-3.5 w-3.5" />
                  <span>Exposed Plaintext</span>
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
                  {`{ password: "`}<strong>{encryptedDisplay}</strong>{`" `}<span className="text-slate-500 text-[10px] italic">(AES-256 encrypted)</span>{` }`}
                </motion.div>
              ) : (
                <motion.div
                  key="unencrypted"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="bg-rose-950/20 border border-rose-900/20 rounded-xl p-4 font-mono text-xs text-rose-500 leading-relaxed"
                >
                  {`{ password: "`}<strong className="underline decoration-wavy">{userText}</strong>{`" `}<span className="text-rose-650 text-[10px] italic">(plaintext exposed)</span>{` }`}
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
