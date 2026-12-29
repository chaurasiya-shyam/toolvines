'use client';

/* eslint-disable react-hooks/set-state-in-effect, react-hooks/preserve-manual-memoization */

import { md5Bytes, md5Utf8 } from '@/lib/developer/md5';
import { useMemo, useState, useEffect } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import {
  Download,
  Trash2,
  Plus,
  CheckCircle,
  AlertCircle,
  Upload,
  ShieldAlert,
  FileText,
  X,
  Loader2,
  RefreshCw,
  Eye,
  EyeOff,
  Sparkles,
} from 'lucide-react';
import { encryptAES, decryptAES } from '@/lib/aes';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { triggerDownload } from '@/lib/tool-utils';
import {
  aesGcmDecrypt,
  aesGcmEncrypt,
  bytesToBase64,
  bytesToFormattedDigest,
  decodeAndVerifyJwtAsync,
  decodeBase64Utf8,
  digestWebCrypto,
  encodeBase64Utf8,
  evaluatePasswordStrength,
  generateIdBatch,
  generateSecurePassword,
  hexToBytes,
  signHmacWebCrypto,
  signJwtHsAsync,
  utf8StringToLatin1Bytes,
  type DigestFormat,
  type HmacAlg,
  type JwtVerificationReport,
  type UuidCaseFormat,
  type UuidKind,
} from '@/lib/developer/security-crypto';

type SecurityTab =
  | 'base64-encoder-decoder'
  | 'hash-generator'
  | 'sha256-generator'
  | 'md5-generator'
  | 'uuid-generator'
  | 'password-generator'
  | 'password-strength-checker'
  | 'jwt-decoder'
  | 'jwt-generator'
  | 'url-parser'
  | 'aes-encryption-decryption'
  | 'hmac-generator';

// Synchronous SHA-256 implementation in pure JS
function sha256(ascii: string): string {
  function rightRotate(value: number, amount: number) {
    return (value >>> amount) | (value << (32 - amount));
  }
  
  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  const lengthProperty = 'length';
  let result = '';
  const words: number[] = [];
  const asciiLength = ascii[lengthProperty];
  
  const h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const k = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];

  let isString = typeof ascii === 'string';
  let str = isString ? ascii : '';
  
  const wordsLength = ((str[lengthProperty] + 8) >> 6) + 1;
  const wordsArr = new Array(wordsLength * 16).fill(0);
  
  for (let i = 0; i < str[lengthProperty]; i++) {
    wordsArr[i >> 2] |= str.charCodeAt(i) << (24 - (i % 4) * 8);
  }
  wordsArr[str[lengthProperty] >> 2] |= 0x80 << (24 - (str[lengthProperty] % 4) * 8);
  wordsArr[wordsArr.length - 1] = str[lengthProperty] * 8;

  for (let i = 0; i < wordsArr.length; i += 16) {
    const w = new Array(64).fill(0);
    for (let t = 0; t < 16; t++) {
      w[t] = wordsArr[i + t];
    }
    for (let t = 16; t < 64; t++) {
      const s0 = rightRotate(w[t - 15], 7) ^ rightRotate(w[t - 15], 18) ^ (w[t - 15] >>> 3);
      const s1 = rightRotate(w[t - 2], 17) ^ rightRotate(w[t - 2], 19) ^ (w[t - 2] >>> 10);
      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0;
    }
    
    let [a, b, c, d, e, f, g, hl] = h;
    for (let t = 0; t < 64; t++) {
      const s1 = rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (hl + s1 + ch + k[t] + w[t]) | 0;
      const s0 = rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (s0 + maj) | 0;
      hl = g;
      g = f;
      f = e;
      e = (d + temp1) | 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) | 0;
    }
    h[0] = (h[0] + a) | 0;
    h[1] = (h[1] + b) | 0;
    h[2] = (h[2] + c) | 0;
    h[3] = (h[3] + d) | 0;
    h[4] = (h[4] + e) | 0;
    h[5] = (h[5] + f) | 0;
    h[6] = (h[6] + g) | 0;
    h[7] = (h[7] + hl) | 0;
  }

  for (let i = 0; i < 8; i++) {
    let word = h[i];
    if (word < 0) word += maxWord;
    let hex = word.toString(16);
    result += ('00000000' + hex).slice(-8);
  }
  return result;
}

// Pure JS MD5 implementation
function sha256Utf8(str: string): string {
  return sha256(utf8StringToLatin1Bytes(str));
}

function hmacMd5Formatted(keyStr: string, messageStr: string, format: DigestFormat): string {
  const enc = new TextEncoder();
  let keyBytes = enc.encode(keyStr);
  if (keyBytes.length > 64) {
    let kBin = '';
    for (let i = 0; i < keyBytes.length; i++) kBin += String.fromCharCode(keyBytes[i]);
    keyBytes = hexToBytes(md5Bytes(kBin));
  }
  const padded = new Uint8Array(64);
  padded.set(keyBytes);
  const ipad = new Uint8Array(64);
  const opad = new Uint8Array(64);
  for (let i = 0; i < 64; i++) {
    ipad[i] = padded[i] ^ 0x36;
    opad[i] = padded[i] ^ 0x5c;
  }
  const msgBytes = enc.encode(messageStr);
  let innerStr = '';
  for (let i = 0; i < 64; i++) innerStr += String.fromCharCode(ipad[i]);
  for (let i = 0; i < msgBytes.length; i++) innerStr += String.fromCharCode(msgBytes[i]);
  const innerBytes = hexToBytes(md5Bytes(innerStr));

  let outerStr = '';
  for (let i = 0; i < 64; i++) outerStr += String.fromCharCode(opad[i]);
  for (let i = 0; i < innerBytes.length; i++) outerStr += String.fromCharCode(innerBytes[i]);
  return bytesToFormattedDigest(hexToBytes(md5Bytes(outerStr)), format);
}

/** Hex may be written in capitals; Base64 may not. */
function sameDigest(value: string, expected: string, format: DigestFormat): boolean {
  if (!value) return false;
  return format === 'hex' || format === 'HEX' ? value.toLowerCase() === expected.toLowerCase() : value === expected;
}

function formatClaimTimestamp(val: unknown): string | null {
  if (typeof val !== 'number' || !Number.isFinite(val)) return null;
  const d = new Date(val * 1000);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.toLocaleString('en-US')} (${d.toISOString()})`;
}

export default function EncodingSecurityEngine({ tool }: ToolRendererProps) {
  const [activeTab, setActiveTab] = useState<SecurityTab>(() => {
    if (!tool?.id) return 'base64-encoder-decoder';
    return tool.id as SecurityTab;
  });

  // Sync activeTab if tool prop changes
  const [prevToolId, setPrevToolId] = useState(tool?.id);
  if (tool?.id && tool.id !== prevToolId) {
    setPrevToolId(tool.id);
    setActiveTab(tool.id as SecurityTab);
  }

  // UUID / ULID / NanoID states
  const [uuidGenerateCount, setUuidGenerateCount] = useState(0);
  const [uuidBulkCount, setUuidBulkCount] = useState(5);
  const [uuidKind, setUuidKind] = useState<UuidKind>('v4');
  const [uuidFormat, setUuidFormat] = useState<UuidCaseFormat>('lower');
  const [uuidList, setUuidList] = useState<string[]>(() =>
    generateIdBatch({ kind: 'v4', count: 5, format: 'lower' })
  );

  // Hash & Checksum states
  const [fileHashMode, setFileHashMode] = useState(false);
  const [hashFormat, setHashFormat] = useState<DigestFormat>('hex');
  const [expectedHash, setExpectedHash] = useState('');
  const [multiHashes, setMultiHashes] = useState<{ sha1: string; sha256: string; sha384: string; sha512: string; md5: string }>({
    sha1: '',
    sha256: '',
    sha384: '',
    sha512: '',
    md5: '',
  });

  // Password reveal & generator options
  const [showPassword, setShowPassword] = useState(false);
  const [passLength, setPassLength] = useState<number>(16);
  const [passUpper, setPassUpper] = useState<boolean>(true);
  const [passLower, setPassLower] = useState<boolean>(true);
  const [passDigits, setPassDigits] = useState<boolean>(true);
  const [passSymbols, setPassSymbols] = useState<boolean>(true);
  const [passExcludeAmbiguous, setPassExcludeAmbiguous] = useState<boolean>(true);
  const [passNonce, setPassNonce] = useState<number>(0);

  // AES states
  const [aesMode, setAesMode] = useState<'encrypt' | 'decrypt'>('encrypt');
  const [aesKey, setAesKey] = useState('');
  const [aesIv, setAesIv] = useState('initialvector123');
  const [aesBits, setAesBits] = useState<128 | 192 | 256>(128);
  const [aesBlockMode, setAesBlockMode] = useState<'GCM-PBKDF2' | 'CBC' | 'ECB'>('GCM-PBKDF2');
  const [aesCipherFormat, setAesCipherFormat] = useState<'base64' | 'hex'>('base64');
  const [aesGcmResult, setAesGcmResult] = useState<string>('');

  // HMAC states
  const [hmacKey, setHmacKey] = useState('secret-sign-key');
  const [hmacAlgo, setHmacAlgo] = useState<HmacAlg>('SHA-256');
  const [hmacFormat, setHmacFormat] = useState<DigestFormat>('hex');
  const [hmacExpected, setHmacExpected] = useState('');
  const [hmacAsyncResult, setHmacAsyncResult] = useState('');

  // JWT states
  const [jwtAlg, setJwtAlg] = useState<'HS256' | 'HS384' | 'HS512'>('HS256');
  const [jwtHeader, setJwtHeader] = useState<string>('{\n  "alg": "HS256",\n  "typ": "JWT"\n}');
  const [jwtPayload, setJwtPayload] = useState<string>('{\n  "sub": "1234567890",\n  "name": "Ada Lovelace",\n  "role": "developer"\n}');
  const [jwtSecret, setJwtSecret] = useState<string>('your-256-bit-secret');
  const [jwtGeneratedOutput, setJwtGeneratedOutput] = useState<string>('');
  const [jwtVerifySecret, setJwtVerifySecret] = useState<string>('');
  const [jwtReport, setJwtReport] = useState<JwtVerificationReport | null>(null);

  const jwtUsesPublicKey = /^(RS|PS|ES)/.test(String(jwtReport?.header?.alg ?? ''));

  const defaultExamples = useMemo<Record<SecurityTab, string>>(
    () => ({
      'base64-encoder-decoder': 'Hello World! UTF-8 ready',
      'hash-generator': 'Hello World!',
      'sha256-generator': 'Hello World!',
      'md5-generator': 'Hello World!',
      'uuid-generator': '',
      'password-generator': '',
      'password-strength-checker': 'P@$$w0rd123!',
      'jwt-decoder':
        'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c',
      'jwt-generator': '',
      'url-parser': 'https://user:pass@sub.example.com:8080/p/a/t/h?utm_source=dev&page=2#section-1',
      'aes-encryption-decryption': 'This is a secret message to encrypt with AES.',
      'hmac-generator': 'Message payload for HMAC signing.',
    }),
    []
  );

  const [inputText, setInputText] = useState<string>('');

  // Checksum File Options
  const [checksumFile, setChecksumFile] = useState<File | null>(null);
  const [checksumFileSha1, setChecksumFileSha1] = useState<string>('');
  const [checksumFileSha256, setChecksumFileSha256] = useState<string>('');
  const [checksumFileSha512, setChecksumFileSha512] = useState<string>('');
  const [checksumFileMd5, setChecksumFileMd5] = useState<string>('');
  const [isCalculatingChecksum, setIsCalculatingChecksum] = useState<boolean>(false);

  useEffect(() => {
    setChecksumFile(null);
    setFileHashMode(false);
  }, [activeTab]);

  // Base64 options
  const [base64Mode, setBase64Mode] = useState<'encode' | 'decode'>('encode');
  const [base64UrlSafe, setBase64UrlSafe] = useState<boolean>(false);

  // Regenerate IDs when controls change
  useEffect(() => {
    setUuidList(
      generateIdBatch({
        kind: uuidKind,
        count: uuidBulkCount,
        format: uuidFormat,
      })
    );
  }, [uuidGenerateCount, uuidBulkCount, uuidKind, uuidFormat]);

  const uuidOutput = useMemo(() => uuidList.join('\n'), [uuidList]);

  // Password generation
  const passwordResult = useMemo(() => {
    void passNonce;
    return generateSecurePassword({
      length: passLength,
      upper: passUpper,
      lower: passLower,
      digits: passDigits,
      symbols: passSymbols,
      excludeAmbiguous: passExcludeAmbiguous,
    });
  }, [passLength, passUpper, passLower, passDigits, passSymbols, passExcludeAmbiguous, passNonce]);

  const passwordOutput = passwordResult.error ? passwordResult.error : passwordResult.password;

  // Password strength analyzer
  const passwordStrength = useMemo(() => evaluatePasswordStrength(inputText), [inputText]);

  // Hash text async Web Crypto computation (SHA-1, SHA-384, SHA-512) + synchronous UTF-8 SHA-256 & MD5
  useEffect(() => {
    if (
      activeTab !== 'hash-generator' &&
      activeTab !== 'sha256-generator' &&
      activeTab !== 'md5-generator'
    ) {
      return;
    }
    if (!inputText) {
      setMultiHashes({ sha1: '', sha256: '', sha384: '', sha512: '', md5: '' });
      return;
    }

    const bytes = new TextEncoder().encode(inputText);
    const md5Hex = md5Utf8(inputText);
    const sha256Hex = sha256Utf8(inputText);
    const formattedMd5 = bytesToFormattedDigest(hexToBytes(md5Hex), hashFormat);
    const formattedSha256 = bytesToFormattedDigest(hexToBytes(sha256Hex), hashFormat);

    setMultiHashes((prev) => ({
      ...prev,
      md5: formattedMd5,
      sha256: formattedSha256,
    }));

    let cancelled = false;
    Promise.all([
      digestWebCrypto('SHA-1', bytes),
      digestWebCrypto('SHA-256', bytes),
      digestWebCrypto('SHA-384', bytes),
      digestWebCrypto('SHA-512', bytes),
    ])
      .then(([s1, s256, s384, s512]) => {
        if (cancelled) return;
        setMultiHashes({
          md5: formattedMd5,
          sha1: bytesToFormattedDigest(s1, hashFormat),
          sha256: bytesToFormattedDigest(s256, hashFormat),
          sha384: bytesToFormattedDigest(s384, hashFormat),
          sha512: bytesToFormattedDigest(s512, hashFormat),
        });
      })
      .catch(() => {
        // Fallback already set for sha256 & md5
      });

    return () => {
      cancelled = true;
    };
  }, [activeTab, inputText, hashFormat]);

  // File checksum computation
  useEffect(() => {
    if (!checksumFile) {
      setChecksumFileSha1('');
      setChecksumFileSha256('');
      setChecksumFileSha512('');
      setChecksumFileMd5('');
      return;
    }

    let cancelled = false;
    setIsCalculatingChecksum(true);

    const readBuf =
      typeof checksumFile.arrayBuffer === 'function'
        ? checksumFile.arrayBuffer()
        : new Response(checksumFile).arrayBuffer();

    readBuf
      .then(async (buffer) => {
        if (cancelled) return;
        const u8 = new Uint8Array(buffer);
        const [s1, s256, s512] = await Promise.all([
          digestWebCrypto('SHA-1', u8),
          digestWebCrypto('SHA-256', u8),
          digestWebCrypto('SHA-512', u8),
        ]);
        let bin = '';
        for (let i = 0; i < u8.length; i++) {
          bin += String.fromCharCode(u8[i]);
        }
        const m5 = md5Bytes(bin);

        if (cancelled) return;
        setChecksumFileSha1(bytesToFormattedDigest(s1, hashFormat));
        setChecksumFileSha256(bytesToFormattedDigest(s256, hashFormat));
        setChecksumFileSha512(bytesToFormattedDigest(s512, hashFormat));
        setChecksumFileMd5(bytesToFormattedDigest(hexToBytes(m5), hashFormat));
        setIsCalculatingChecksum(false);
      })
      .catch(() => {
        if (cancelled) return;
        setChecksumFileSha256('Error reading file');
        setChecksumFileMd5('Error reading file');
        setIsCalculatingChecksum(false);
      });

    return () => {
      cancelled = true;
    };
  }, [checksumFile, hashFormat]);

  const base64Output = useMemo(() => {
    if (!inputText) return '';
    if (base64Mode === 'encode') {
      try {
        return encodeBase64Utf8(inputText, base64UrlSafe);
      } catch {
        return 'Base64 encoding failed for the given input.';
      }
    }
    try {
      return decodeBase64Utf8(inputText);
    } catch {
      return 'This is not valid Base64. Check that you copied all of it.';
    }
  }, [inputText, base64Mode, base64UrlSafe]);

  // JWT Decoder async verification
  useEffect(() => {
    if (activeTab !== 'jwt-decoder') return;
    if (!inputText.trim()) {
      setJwtReport(null);
      return;
    }
    let cancelled = false;
    decodeAndVerifyJwtAsync(inputText, jwtVerifySecret).then((report) => {
      if (!cancelled) setJwtReport(report);
    });
    return () => {
      cancelled = true;
    };
  }, [activeTab, inputText, jwtVerifySecret]);

  // JWT Generator real Web Crypto HMAC signing
  useEffect(() => {
    if (activeTab !== 'jwt-generator') return;
    let cancelled = false;
    signJwtHsAsync(jwtHeader, jwtPayload, jwtSecret, jwtAlg).then((res) => {
      if (cancelled) return;
      setJwtGeneratedOutput(res.ok ? res.token : res.error);
    });
    return () => {
      cancelled = true;
    };
  }, [activeTab, jwtHeader, jwtPayload, jwtSecret, jwtAlg]);

  // AES GCM async encryption/decryption
  useEffect(() => {
    if (activeTab !== 'aes-encryption-decryption' || aesBlockMode !== 'GCM-PBKDF2') return;
    if (!inputText.trim()) {
      setAesGcmResult('');
      return;
    }
    if (!aesKey) {
      setAesGcmResult('Type a password first.');
      return;
    }
    let cancelled = false;
    const run = async () => {
      try {
        const res =
          aesMode === 'encrypt'
            ? await aesGcmEncrypt(inputText, aesKey)
            : await aesGcmDecrypt(inputText.trim(), aesKey);
        if (!cancelled) setAesGcmResult(res);
      } catch (e) {
        if (!cancelled) {
          setAesGcmResult(
            `AES-GCM operation failed: ${e instanceof Error ? e.message : 'Check passphrase or ciphertext.'}`
          );
        }
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [activeTab, aesBlockMode, aesMode, inputText, aesKey]);

  const aesSyncOutput = useMemo(() => {
    if (aesBlockMode === 'GCM-PBKDF2' || !inputText.trim()) return '';
    if (!aesKey) return 'Type a key first.';
    try {
      const keyEncoder = new TextEncoder();
      const rawKeyBytes = keyEncoder.encode(aesKey);
      const targetBytes = aesBits / 8;
      const keyBytes = new Uint8Array(targetBytes);
      keyBytes.set(rawKeyBytes.subarray(0, targetBytes));

      let ivBytes: Uint8Array | null = null;
      if (aesBlockMode === 'CBC') {
        const rawIvBytes = keyEncoder.encode(aesIv);
        ivBytes = new Uint8Array(16);
        ivBytes.set(rawIvBytes.subarray(0, 16));
      }

      if (aesMode === 'encrypt') {
        const dataBytes = keyEncoder.encode(inputText);
        const encrypted = encryptAES(dataBytes, keyBytes, ivBytes, aesBlockMode);
        if (aesCipherFormat === 'hex') {
          return bytesToFormattedDigest(encrypted, 'hex');
        }
        return bytesToBase64(encrypted, false);
      }

      const trimmed = inputText.trim();
      const dataBytes =
        aesCipherFormat === 'hex'
          ? hexToBytes(trimmed.replace(/\s+/g, ''))
          : Uint8Array.from(atob(trimmed.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
      const decrypted = decryptAES(dataBytes, keyBytes, ivBytes, aesBlockMode);
      return new TextDecoder().decode(decrypted);
    } catch (e) {
      return `AES operation failed: ${e instanceof Error ? e.message : 'Invalid input or key/IV format.'}`;
    }
  }, [inputText, aesMode, aesKey, aesIv, aesBits, aesBlockMode, aesCipherFormat]);

  const aesOutput = aesBlockMode === 'GCM-PBKDF2' ? aesGcmResult : aesSyncOutput;

  // HMAC async Web Crypto + sync MD5
  useEffect(() => {
    if (activeTab !== 'hmac-generator') return;
    if (!inputText) {
      setHmacAsyncResult('');
      return;
    }
    if (hmacAlgo === 'MD5') {
      setHmacAsyncResult(hmacMd5Formatted(hmacKey, inputText, hmacFormat));
      return;
    }
    let cancelled = false;
    signHmacWebCrypto(hmacAlgo, hmacKey, inputText)
      .then((sig) => {
        if (!cancelled) setHmacAsyncResult(bytesToFormattedDigest(sig, hmacFormat));
      })
      .catch(() => {
        if (!cancelled) setHmacAsyncResult('HMAC calculation failed.');
      });
    return () => {
      cancelled = true;
    };
  }, [activeTab, inputText, hmacKey, hmacAlgo, hmacFormat]);

  const hmacOutput = useMemo(() => {
    if (!inputText) return '';
    if (hmacAlgo === 'MD5') return hmacMd5Formatted(hmacKey, inputText, hmacFormat);
    return hmacAsyncResult;
  }, [inputText, hmacAlgo, hmacKey, hmacFormat, hmacAsyncResult]);

  const jwtDecodeResult = useMemo(() => {
    if (!inputText.trim() || !jwtReport) return '';
    if (!jwtReport.validLayout) return jwtReport.error || 'Invalid JWT token layout.';
    return JSON.stringify(
      {
        header: jwtReport.header,
        payload: jwtReport.payload,
        signatureStatus: jwtReport.signatureStatus,
        expiryStatus: jwtReport.expiryStatus,
      },
      null,
      2
    );
  }, [inputText, jwtReport]);

  const rawJwtColorView = useMemo(() => {
    if (!inputText.trim()) return null;
    const segments = inputText.trim().split('.');
    if (segments.length !== 3) return null;
    return (
      <div className="font-mono text-xs break-all leading-normal bg-slate-50 border border-slate-100 rounded-xl p-3 select-all dark:bg-slate-950/40 dark:border-slate-800">
        <span className="text-rose-600 font-bold dark:text-rose-400">{segments[0]}</span>
        <span className="text-slate-400">.</span>
        <span className="text-indigo-600 font-bold dark:text-indigo-400">{segments[1]}</span>
        <span className="text-slate-400">.</span>
        <span className="text-emerald-600 font-bold dark:text-emerald-400">{segments[2]}</span>
      </div>
    );
  }, [inputText]);

  const urlParsedStructure = useMemo(() => {
    if (!inputText.trim()) return null;
    try {
      const u = new URL(inputText);
      const params: { key: string; val: string; index: number }[] = [];
      let idx = 0;
      u.searchParams.forEach((val, key) => {
        params.push({
          key: key,
          val: val,
          index: idx++,
        });
      });
      return {
        protocol: u.protocol,
        username: u.username,
        password: u.password,
        hostname: u.hostname,
        port: u.port,
        pathname: u.pathname,
        hash: u.hash,
        params,
      };
    } catch {
      return null;
    }
  }, [inputText]);

  const parsedUrlOutput = useMemo(() => {
    if (!inputText.trim()) return '';
    if (!urlParsedStructure) {
      return 'This is not a full URL. Start it with https://';
    }
    return JSON.stringify(urlParsedStructure, null, 2);
  }, [inputText, urlParsedStructure]);

  const handleUrlParamChange = (index: number, field: 'key' | 'val', value: string) => {
    try {
      const u = new URL(inputText);
      const tempParams: [string, string][] = [];
      let i = 0;
      u.searchParams.forEach((v, k) => {
        tempParams.push([
          i === index && field === 'key' ? value : k,
          i === index && field === 'val' ? value : v,
        ]);
        i++;
      });
      const searchParams = new URLSearchParams();
      tempParams.forEach(([k, v]) => searchParams.append(k, v));
      u.search = searchParams.toString();
      setInputText(u.toString());
    } catch {
      // ignore invalid URL edits
    }
  };

  const handleUrlParamDelete = (index: number) => {
    try {
      const u = new URL(inputText);
      const tempParams: [string, string][] = [];
      let i = 0;
      u.searchParams.forEach((v, k) => {
        if (i !== index) tempParams.push([k, v]);
        i++;
      });
      const searchParams = new URLSearchParams();
      tempParams.forEach(([k, v]) => searchParams.append(k, v));
      u.search = searchParams.toString();
      setInputText(u.toString());
    } catch {
      // ignore
    }
  };

  const handleUrlParamAdd = () => {
    try {
      const u = new URL(inputText);
      u.searchParams.append('param', 'value');
      setInputText(u.toString());
    } catch {
      // ignore
    }
  };

  const handleUrlComponentChange = (
    field: 'protocol' | 'username' | 'password' | 'hostname' | 'port' | 'pathname' | 'hash',
    val: string
  ) => {
    try {
      const u = new URL(inputText);
      u[field] = val;
      setInputText(u.toString());
    } catch {
      // ignore partial invalid segments
    }
  };

  const outputText = useMemo(() => {
    switch (activeTab) {
      case 'base64-encoder-decoder':
        return base64Output;
      case 'hash-generator': {
        if (!inputText) return '';
        const sha256Formatted = multiHashes.sha256 || bytesToFormattedDigest(hexToBytes(sha256Utf8(inputText)), hashFormat);
        const md5Formatted = multiHashes.md5 || bytesToFormattedDigest(hexToBytes(md5Utf8(inputText)), hashFormat);
        return [
          `MD5:     ${md5Formatted}`,
          multiHashes.sha1 ? `SHA-1:   ${multiHashes.sha1}` : null,
          `SHA-256: ${sha256Formatted}`,
          multiHashes.sha384 ? `SHA-384: ${multiHashes.sha384}` : null,
          multiHashes.sha512 ? `SHA-512: ${multiHashes.sha512}` : null,
        ]
          .filter(Boolean)
          .join('\n');
      }
      case 'sha256-generator':
        if (!inputText) return '';
        return multiHashes.sha256 || bytesToFormattedDigest(hexToBytes(sha256Utf8(inputText)), hashFormat);
      case 'md5-generator':
        if (!inputText) return '';
        return multiHashes.md5 || bytesToFormattedDigest(hexToBytes(md5Utf8(inputText)), hashFormat);
      case 'uuid-generator':
        return uuidOutput;
      case 'password-generator':
        return passwordOutput;
      case 'password-strength-checker':
        return `Strength: ${passwordStrength.label} (${passwordStrength.score}/100)\nEffective Entropy: ~${passwordStrength.effectiveBits} bits\nCrack Estimate: ${passwordStrength.crackEstimate}`;
      case 'jwt-decoder':
        return jwtDecodeResult;
      case 'jwt-generator':
        return jwtGeneratedOutput;
      case 'url-parser':
        return parsedUrlOutput;
      case 'aes-encryption-decryption':
        return aesOutput;
      case 'hmac-generator':
        return hmacOutput;
      default:
        return '';
    }
  }, [
    activeTab,
    inputText,
    base64Output,
    multiHashes,
    hashFormat,
    uuidOutput,
    passwordOutput,
    passwordStrength,
    jwtDecodeResult,
    jwtGeneratedOutput,
    parsedUrlOutput,
    aesOutput,
    hmacOutput,
  ]);

  const handleDownload = (formatOverride?: 'txt' | 'csv' | 'json' | 'jwt') => {
    if (!outputText) return;
    let ext: string = formatOverride || 'txt';
    let mime = 'text/plain;charset=utf-8';
    let content = outputText;

    if (!formatOverride) {
      if (activeTab === 'jwt-decoder' || activeTab === 'url-parser') {
        ext = 'json';
        mime = 'application/json;charset=utf-8';
      } else if (activeTab === 'jwt-generator') {
        ext = 'jwt.txt';
      }
    } else if (formatOverride === 'csv' && activeTab === 'uuid-generator') {
      mime = 'text/csv;charset=utf-8';
      content = ['index,value', ...uuidList.map((u, idx) => `${idx + 1},${u}`)].join('\n');
    } else if (formatOverride === 'json' && activeTab === 'uuid-generator') {
      mime = 'application/json;charset=utf-8';
      content = JSON.stringify(uuidList, null, 2);
    } else if (formatOverride === 'json') {
      mime = 'application/json;charset=utf-8';
    }

    triggerDownload(new Blob([content], { type: mime }), `${activeTab}.${ext}`);
  };

  const hashMatchState = useMemo(() => {
    const exp = expectedHash.trim();
    if (!exp) return null;
    if (checksumFile) {
      if (isCalculatingChecksum) return null;
      return [checksumFileMd5, checksumFileSha1, checksumFileSha256, checksumFileSha512].some((c) => sameDigest(c, exp, hashFormat)) ? 'match' : 'mismatch';
    }
    if (!inputText) return null;
    const candidates = [multiHashes.md5, multiHashes.sha1, multiHashes.sha256, multiHashes.sha384, multiHashes.sha512]
      .filter(Boolean);
    if (activeTab === 'sha256-generator') {
      const target = multiHashes.sha256 || sha256Utf8(inputText);
      return sameDigest(target, exp, hashFormat) ? 'match' : 'mismatch';
    }
    if (activeTab === 'md5-generator') {
      const target = multiHashes.md5 || md5Utf8(inputText);
      return sameDigest(target, exp, hashFormat) ? 'match' : 'mismatch';
    }
    return candidates.some((c) => sameDigest(c, exp, hashFormat)) ? 'match' : 'mismatch';
  }, [expectedHash, inputText, multiHashes, activeTab, hashFormat, checksumFile, isCalculatingChecksum, checksumFileMd5, checksumFileSha1, checksumFileSha256, checksumFileSha512]);

  const hmacMatchState = useMemo(() => {
    const exp = hmacExpected.trim();
    if (!exp || !hmacOutput) return null;
    return sameDigest(hmacOutput, exp, hmacFormat) ? 'match' : 'mismatch';
  }, [hmacExpected, hmacOutput, hmacFormat]);

  const injectJwtClaim = (type: 'iat' | 'exp1h' | 'exp24h') => {
    try {
      const parsed = JSON.parse(jwtPayload || '{}') as Record<string, unknown>;
      const now = Math.floor(Date.now() / 1000);
      if (type === 'iat') parsed.iat = now;
      else if (type === 'exp1h') parsed.exp = now + 3600;
      else if (type === 'exp24h') parsed.exp = now + 86400;
      setJwtPayload(JSON.stringify(parsed, null, 2));
    } catch {
      // ignore if user has invalid JSON currently
    }
  };

  const generateRandomAesSecret = (field: 'key' | 'iv') => {
    const len = field === 'iv' ? 16 : aesBits / 8;
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
    const bytes = new Uint8Array(len);
    globalThis.crypto.getRandomValues(bytes);
    const val = Array.from(bytes, (b) => chars[b % chars.length]).join('');
    if (field === 'key') setAesKey(val);
    else setAesIv(val);
  };

  return (
    <div className="space-y-6">
      {/* UUID / ULID / NanoID Controls Bar */}
      {activeTab === 'uuid-generator' && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-400" htmlFor="uuid-kind-select">
              Type
            </label>
            <select
              id="uuid-kind-select"
              value={uuidKind}
              onChange={(e) => setUuidKind(e.target.value as UuidKind)}
              className="tv-input w-40 py-1 text-xs"
            >
              <option value="v4">UUID v4 (Random)</option>
              <option value="v7">UUID v7 (sorts by time)</option>
              <option value="ulid">ULID (26 characters)</option>
              <option value="nanoid">NanoID (21 characters)</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-400" htmlFor="uuid-case-select">
              Style
            </label>
            <select
              id="uuid-case-select"
              value={uuidFormat}
              onChange={(e) => setUuidFormat(e.target.value as UuidCaseFormat)}
              className="tv-input w-36 py-1 text-xs"
              disabled={uuidKind === 'nanoid'}
            >
              <option value="lower">Lowercase</option>
              <option value="upper">Uppercase</option>
              <option value="compact">No Hyphens</option>
              <option value="urn">URN (urn:uuid:)</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-400" htmlFor="uuid-bulk">
              Count
            </label>
            <select
              id="uuid-bulk"
              value={uuidBulkCount}
              onChange={(e) => setUuidBulkCount(Number(e.target.value))}
              className="tv-input w-20 py-1 text-xs"
            >
              {[1, 5, 10, 20, 50, 100, 500].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={() => setUuidGenerateCount((c) => c + 1)}
            className="flex items-center gap-2 py-2 px-5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Generate ID{uuidBulkCount > 1 ? 's' : ''}
          </button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Inputs Panel (full-width omitted only if uuid uses output; keep 4/8 or 6/6) */}
        <div className="min-w-0 lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="space-y-4">
            {/* Standard Text / File Inputs */}
            {activeTab !== 'password-generator' &&
              activeTab !== 'jwt-generator' &&
              activeTab !== 'uuid-generator' && (
                <div className="space-y-4">
                  {(activeTab === 'hash-generator' ||
                    activeTab === 'sha256-generator' ||
                    activeTab === 'md5-generator') && (
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2 dark:border-slate-800">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setFileHashMode(false);
                            setChecksumFile(null);
                          }}
                          className={`text-xs font-bold px-3 py-1.5 rounded-lg border transition cursor-pointer ${
                            !fileHashMode
                              ? 'border-indigo-500 bg-indigo-50 text-indigo-700 shadow-xs dark:bg-indigo-950/40 dark:text-indigo-300'
                              : 'border-slate-200 bg-white text-slate-500 hover:text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                          }`}
                        >
                          Text
                        </button>
                        <button
                          type="button"
                          onClick={() => setFileHashMode(true)}
                          className={`text-xs font-bold px-3 py-1.5 rounded-lg border transition cursor-pointer ${
                            fileHashMode
                              ? 'border-indigo-500 bg-indigo-50 text-indigo-700 shadow-xs dark:bg-indigo-950/40 dark:text-indigo-300'
                              : 'border-slate-200 bg-white text-slate-500 hover:text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                          }`}
                        >
                          File
                        </button>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <label htmlFor="hash-output-format" className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          Format
                        </label>
                        <select
                          id="hash-output-format"
                          value={hashFormat}
                          onChange={(e) => setHashFormat(e.target.value as DigestFormat)}
                          className="tv-input py-1 px-2 text-xs w-28"
                        >
                          <option value="hex">hex (lower)</option>
                          <option value="HEX">HEX (UPPER)</option>
                          <option value="base64">Base64</option>
                          <option value="base64url">Base64URL</option>
                        </select>
                      </div>
                    </div>
                  )}

                  {!fileHashMode ? (
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="tv-label font-bold mb-0" htmlFor="source-text-input">
                          {activeTab === 'jwt-decoder'
                            ? 'Paste your JWT'
                            : activeTab === 'url-parser'
                              ? 'Paste a URL'
                              : activeTab === 'password-strength-checker'
                                ? 'Type a password to test'
                                : 'Your text'}
                        </label>
                        <div className="flex items-center gap-2">
                          {defaultExamples[activeTab] && (
                            <button
                              type="button"
                              onClick={() => setInputText(defaultExamples[activeTab])}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                            >
                              Try an example
                            </button>
                          )}
                          {inputText && (
                            <button
                              type="button"
                              onClick={() => setInputText('')}
                              className="text-xs font-semibold text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition cursor-pointer"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                      </div>
                      <textarea
                        id="source-text-input"
                        rows={activeTab === 'password-strength-checker' ? 3 : 6}
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        className="tv-textarea font-mono text-xs"
                        placeholder="Paste or type here"
                      />
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <label htmlFor="checksum-file-upload" className="tv-label font-bold">
                        Choose a file
                      </label>
                      <div className="border-2 border-dashed border-slate-200 rounded-xl p-6 text-center hover:bg-slate-50 transition relative dark:border-slate-800 dark:hover:bg-slate-800">
                        <input
                          id="checksum-file-upload"
                          type="file"
                          onChange={(e) => {
                            if (e.target.files && e.target.files.length > 0) {
                              setChecksumFile(e.target.files[0]);
                            }
                          }}
                          className="absolute inset-0 opacity-0 cursor-pointer"
                        />
                        <Upload className="h-8 w-8 text-slate-400 mx-auto mb-2" />
                        <p className="text-xs font-bold text-slate-700 dark:text-slate-300">Drop a file here or tap to choose</p>
                        <p className="text-[10px] text-slate-400">
                          The file is read on your device and never uploaded
                        </p>
                      </div>

                      {checksumFile && (
                        <div className="flex items-center gap-3 border border-slate-100 p-3 rounded-xl bg-slate-50/50 dark:border-slate-800 dark:bg-slate-950/40">
                          <FileText className="h-7 w-7 text-indigo-500 shrink-0" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-bold text-slate-700 dark:text-slate-300">{checksumFile.name}</p>
                            <p className="text-[10px] text-slate-400 font-mono">
                              {(checksumFile.size / 1024).toFixed(1)} KB
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setChecksumFile(null)}
                            className="text-slate-400 hover:text-slate-600 cursor-pointer"
                            aria-label="Remove file"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {(activeTab === 'hash-generator' ||
                    activeTab === 'sha256-generator' ||
                    activeTab === 'md5-generator') && (
                    <div>
                      <label className="tv-label" htmlFor="expected-hash-input">
                        Compare with a known hash (optional)
                      </label>
                      <input
                        id="expected-hash-input"
                        type="text"
                        value={expectedHash}
                        onChange={(e) => setExpectedHash(e.target.value)}
                        className="tv-input font-mono text-xs"
                        placeholder="Paste the hash from the download page"
                      />
                    </div>
                  )}

                  {activeTab === 'jwt-decoder' && (
                    <div>
                      <label className="tv-label" htmlFor="jwt-verify-secret-input">
                        Check the signature (optional)
                      </label>
                      {jwtUsesPublicKey ? (
                        <textarea
                          id="jwt-verify-secret-input"
                          rows={5}
                          value={jwtVerifySecret}
                          onChange={(e) => setJwtVerifySecret(e.target.value)}
                          className="tv-textarea font-mono text-xs"
                          placeholder={'-----BEGIN PUBLIC KEY-----\n…or paste a JWK / JWKS'}
                        />
                      ) : (
                        <PasswordInput
                          id="jwt-verify-secret-input"
                          value={jwtVerifySecret}
                          onChange={(e) => setJwtVerifySecret(e.target.value)}
                          className="tv-input font-mono text-xs"
                          placeholder="The shared secret"
                        />
                      )}
                    </div>
                  )}
                </div>
              )}

            {/* UUID Info Panel inside Left Box */}
            {activeTab === 'uuid-generator' && (
              <div className="space-y-3 text-xs text-slate-600 dark:text-slate-400">
                <p className="leading-relaxed">
                  Made on your device with the browser&apos;s secure random generator. Not sure which one? Use v7 for database keys and v4 for everything else.
                </p>
                <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 space-y-1.5 text-[11px] dark:bg-slate-950/40 dark:border-slate-800">
                  <p>
                    <strong>UUID v4:</strong> Fully random, 122 bits (RFC 9562).
                  </p>
                  <p>
                    <strong>UUID v7:</strong> Starts with the time, so new rows stay in order in a database (RFC 9562).
                  </p>
                  <p>
                    <strong>ULID:</strong> 26 letters and digits that sort by time.
                  </p>
                  <p>
                    <strong>NanoID:</strong> 21 characters, short and safe to use in links.
                  </p>
                </div>
              </div>
            )}

            {/* Base64 toggle */}
            {activeTab === 'base64-encoder-decoder' && (
              <div className="space-y-3">
                <div>
                  <label className="tv-label" htmlFor="base64-mode-select">
                    What to do
                  </label>
                  <select
                    id="base64-mode-select"
                    value={base64Mode}
                    onChange={(e) => setBase64Mode(e.target.value as 'encode' | 'decode')}
                    className="tv-input"
                  >
                    <option value="encode">Text to Base64</option>
                    <option value="decode">Base64 to text</option>
                  </select>
                </div>
                {base64Mode === 'encode' && (
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer dark:text-slate-400">
                    <input
                      type="checkbox"
                      checked={base64UrlSafe}
                      onChange={(e) => setBase64UrlSafe(e.target.checked)}
                      className="accent-indigo-600"
                    />
                    Safe for links (- and _, no = at the end)
                  </label>
                )}
              </div>
            )}

            {/* AES controls */}
            {activeTab === 'aes-encryption-decryption' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="tv-label" htmlFor="aes-direction-select">
                      What to do
                    </label>
                    <select
                      id="aes-direction-select"
                      value={aesMode}
                      onChange={(e) => setAesMode(e.target.value as 'encrypt' | 'decrypt')}
                      className="tv-input"
                    >
                      <option value="encrypt">Encrypt</option>
                      <option value="decrypt">Decrypt</option>
                    </select>
                  </div>
                  <div>
                    <label className="tv-label" htmlFor="aes-block-mode-select">
                      Method
                    </label>
                    <select
                      id="aes-block-mode-select"
                      value={aesBlockMode}
                      onChange={(e) =>
                        setAesBlockMode(e.target.value as 'GCM-PBKDF2' | 'CBC' | 'ECB')
                      }
                      className="tv-input"
                    >
                      <option value="GCM-PBKDF2">AES-256-GCM (recommended)</option>
                      <option value="CBC">AES-CBC</option>
                      <option value="ECB">AES-ECB (old, not secure)</option>
                    </select>
                  </div>
                </div>

                {aesBlockMode !== 'GCM-PBKDF2' && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="tv-label" htmlFor="aes-bits-select">
                        Key Size
                      </label>
                      <select
                        id="aes-bits-select"
                        value={aesBits}
                        onChange={(e) => setAesBits(Number(e.target.value) as 128 | 192 | 256)}
                        className="tv-input"
                      >
                        <option value={128}>128-bit (AES-128)</option>
                        <option value={192}>192-bit (AES-192)</option>
                        <option value={256}>256-bit (AES-256)</option>
                      </select>
                    </div>
                    <div>
                      <label className="tv-label" htmlFor="aes-format-select">
                        Encrypted text as
                      </label>
                      <select
                        id="aes-format-select"
                        value={aesCipherFormat}
                        onChange={(e) => setAesCipherFormat(e.target.value as 'base64' | 'hex')}
                        className="tv-input"
                      >
                        <option value="base64">Base64</option>
                        <option value="hex">Hex</option>
                      </select>
                    </div>
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="tv-label mb-0" htmlFor="aes-key-input">
                      {aesBlockMode === 'GCM-PBKDF2' ? 'Password' : `Key (${aesBits / 8} characters)`}
                    </label>
                    <button
                      type="button"
                      onClick={() => generateRandomAesSecret('key')}
                      className="text-[11px] font-semibold text-indigo-600 hover:underline cursor-pointer dark:text-indigo-400"
                    >
                      Make a random one
                    </button>
                  </div>
                  <PasswordInput
                    id="aes-key-input"
                    value={aesKey}
                    onChange={(e) => setAesKey(e.target.value)}
                    className="tv-input font-mono"
                    placeholder="Type your secret"
                  />
                </div>

                {aesBlockMode === 'CBC' && (
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="tv-label mb-0" htmlFor="aes-iv-input">
                        IV (16 characters)
                      </label>
                      <button
                        type="button"
                        onClick={() => generateRandomAesSecret('iv')}
                        className="text-[11px] font-semibold text-indigo-600 hover:underline cursor-pointer dark:text-indigo-400"
                      >
                        Make a random one
                      </button>
                    </div>
                    <input
                      id="aes-iv-input"
                      type="text"
                      value={aesIv}
                      onChange={(e) => setAesIv(e.target.value)}
                      className="tv-input font-mono"
                      placeholder="16-character IV"
                    />
                  </div>
                )}
              </div>
            )}

            {/* HMAC controls */}
            {activeTab === 'hmac-generator' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="tv-label" htmlFor="hmac-algo-select">
                      Algorithm
                    </label>
                    <select
                      id="hmac-algo-select"
                      value={hmacAlgo}
                      onChange={(e) => setHmacAlgo(e.target.value as HmacAlg)}
                      className="tv-input"
                    >
                      <option value="SHA-256">HMAC-SHA256</option>
                      <option value="SHA-512">HMAC-SHA512</option>
                      <option value="SHA-384">HMAC-SHA384</option>
                      <option value="SHA-1">HMAC-SHA1</option>
                      <option value="MD5">HMAC-MD5 (Legacy)</option>
                    </select>
                  </div>
                  <div>
                    <label className="tv-label" htmlFor="hmac-format-select">
                      Show result as
                    </label>
                    <select
                      id="hmac-format-select"
                      value={hmacFormat}
                      onChange={(e) => setHmacFormat(e.target.value as DigestFormat)}
                      className="tv-input"
                    >
                      <option value="hex">hex (lower)</option>
                      <option value="HEX">HEX (UPPER)</option>
                      <option value="base64">Base64</option>
                      <option value="base64url">Base64URL</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="tv-label" htmlFor="hmac-key-input">
                    Secret key
                  </label>
                  <PasswordInput
                    id="hmac-key-input"
                    value={hmacKey}
                    onChange={(e) => setHmacKey(e.target.value)}
                    className="tv-input font-mono"
                    placeholder="Type your secret"
                  />
                </div>
                <div>
                  <label className="tv-label" htmlFor="hmac-verify-input">
                    Compare with a known signature (optional)
                  </label>
                  <input
                    id="hmac-verify-input"
                    type="text"
                    value={hmacExpected}
                    onChange={(e) => setHmacExpected(e.target.value)}
                    className="tv-input font-mono text-xs"
                    placeholder="Paste the signature you received"
                  />
                </div>
              </div>
            )}

            {/* Password Generator controls */}
            {activeTab === 'password-generator' && (
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1 dark:text-slate-400">
                    <label htmlFor="password-length-input">Length</label>
                    <span className="font-bold text-indigo-600 dark:text-indigo-400">{passLength} characters</span>
                  </div>
                  <input
                    id="password-length-input"
                    type="range"
                    min="6"
                    max="64"
                    value={passLength}
                    onChange={(e) => setPassLength(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs font-semibold">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={passUpper}
                      onChange={(e) => setPassUpper(e.target.checked)}
                      className="accent-indigo-600"
                    />
                    Uppercase (A-Z)
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={passLower}
                      onChange={(e) => setPassLower(e.target.checked)}
                      className="accent-indigo-600"
                    />
                    Lowercase (a-z)
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={passDigits}
                      onChange={(e) => setPassDigits(e.target.checked)}
                      className="accent-indigo-600"
                    />
                    Numbers (0-9)
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={passSymbols}
                      onChange={(e) => setPassSymbols(e.target.checked)}
                      className="accent-indigo-600"
                    />
                    Symbols (!@#$%)
                  </label>
                </div>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer pt-1 dark:text-slate-400">
                  <input
                    type="checkbox"
                    checked={passExcludeAmbiguous}
                    onChange={(e) => setPassExcludeAmbiguous(e.target.checked)}
                    className="accent-indigo-600"
                  />
                  Leave out characters that look alike (O, 0, I, l, 1, |)
                </label>
                <button
                  type="button"
                  onClick={() => setPassNonce((n) => n + 1)}
                  className="w-full flex items-center justify-center gap-2 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> New password
                </button>
                <p className="text-[10px] text-slate-400 text-center">
                  Made on your device. Strength: {passwordResult.entropyBits} bits.
                </p>
              </div>
            )}

            {/* JWT Generator inputs */}
            {activeTab === 'jwt-generator' && (
              <div className="space-y-4">
                <div className="flex items-start gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs text-indigo-800 leading-relaxed dark:border-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-300">
                  <Sparkles className="h-3.5 w-3.5 shrink-0 mt-0.5 text-indigo-600 dark:text-indigo-400" />
                  <span>
                    Signed on your device; nothing is sent. Still, use a test secret here, not a live one.
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="tv-label" htmlFor="jwt-alg-select">
                      Algorithm
                    </label>
                    <select
                      id="jwt-alg-select"
                      value={jwtAlg}
                      onChange={(e) => {
                        const nextAlg = e.target.value as 'HS256' | 'HS384' | 'HS512';
                        setJwtAlg(nextAlg);
                        setJwtHeader(`{\n  "alg": "${nextAlg}",\n  "typ": "JWT"\n}`);
                      }}
                      className="tv-input"
                    >
                      <option value="HS256">HS256 (HMAC-SHA256)</option>
                      <option value="HS384">HS384 (HMAC-SHA384)</option>
                      <option value="HS512">HS512 (HMAC-SHA512)</option>
                    </select>
                  </div>
                  <div>
                    <label className="tv-label" htmlFor="jwt-secret-input">
                      Secret
                    </label>
                    <PasswordInput
                      id="jwt-secret-input"
                      value={jwtSecret}
                      onChange={(e) => setJwtSecret(e.target.value)}
                      className="tv-input font-mono text-xs"
                      placeholder="your-256-bit-secret"
                    />
                  </div>
                </div>
                <div>
                  <label className="tv-label" htmlFor="jwt-header-input">
                    Header
                  </label>
                  <textarea
                    id="jwt-header-input"
                    rows={3}
                    value={jwtHeader}
                    onChange={(e) => setJwtHeader(e.target.value)}
                    className="tv-textarea font-mono text-xs"
                  />
                </div>
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                    <label className="tv-label mb-0" htmlFor="jwt-payload-input">
                      Payload
                    </label>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => injectJwtClaim('iat')}
                        className="rounded border border-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800"
                      >
                        +iat now
                      </button>
                      <button
                        type="button"
                        onClick={() => injectJwtClaim('exp1h')}
                        className="rounded border border-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800"
                      >
                        +exp 1h
                      </button>
                      <button
                        type="button"
                        onClick={() => injectJwtClaim('exp24h')}
                        className="rounded border border-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800"
                      >
                        +exp 24h
                      </button>
                    </div>
                  </div>
                  <textarea
                    id="jwt-payload-input"
                    rows={5}
                    value={jwtPayload}
                    onChange={(e) => setJwtPayload(e.target.value)}
                    className="tv-textarea font-mono text-xs"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Output Panel */}
        <div className="min-w-0 lg:col-span-6 space-y-6">
          <div className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4 sm:p-5 shadow-xs h-full flex flex-col justify-between dark:border-indigo-900 dark:bg-indigo-950/40">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest block font-sans">
                  Result
                </span>
                {hashMatchState && (
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      hashMatchState === 'match'
                        ? 'bg-emerald-100 text-emerald-700 dark:text-emerald-300 dark:bg-emerald-950/40'
                        : 'bg-rose-100 text-rose-700 dark:text-rose-300 dark:bg-rose-950/40'
                    }`}
                  >
                    {hashMatchState === 'match' ? 'It matches' : 'It does not match'}
                  </span>
                )}
                {hmacMatchState && (
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      hmacMatchState === 'match'
                        ? 'bg-emerald-100 text-emerald-700 dark:text-emerald-300 dark:bg-emerald-950/40'
                        : 'bg-rose-100 text-rose-700 dark:text-rose-300 dark:bg-rose-950/40'
                    }`}
                  >
                    {hmacMatchState === 'match' ? 'It matches' : 'It does not match'}
                  </span>
                )}
              </div>

              {isCalculatingChecksum ? (
                <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-xs text-slate-500 mt-3 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-400">
                  <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2 text-indigo-600 dark:text-indigo-400" />
                  Reading your file…
                </div>
              ) : checksumFile ? (
                <div className="relative mt-3 space-y-3">
                  {[
                    { title: 'SHA-256', val: checksumFileSha256 },
                    { title: 'SHA-512', val: checksumFileSha512 },
                    { title: 'SHA-1', val: checksumFileSha1 },
                    { title: 'MD5', val: checksumFileMd5 },
                  ].map((item) => (
                    <div key={item.title} className="bg-white p-3.5 rounded-xl border border-slate-200 dark:bg-slate-900 dark:border-slate-800">
                      <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                        {item.title}
                      </span>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs break-all text-slate-800 font-bold select-all dark:text-slate-200">
                          {item.val || 'Calculating...'}
                        </span>
                        {item.val && <CopyBtn value={item.val} />}
                      </div>
                    </div>
                  ))}
                </div>
              ) : activeTab === 'jwt-decoder' && jwtReport?.validLayout ? (
                <div className="relative mt-3 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">
                      Decoded token
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleDownload('json')}
                        className="py-1 px-2.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-[10px] font-bold shadow-xs transition flex items-center gap-1 cursor-pointer dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-300 dark:border-slate-800"
                      >
                        <Download className="h-3 w-3 text-slate-500 dark:text-slate-400" />
                        JSON
                      </button>
                      <CopyBtn value={jwtDecodeResult} />
                    </div>
                  </div>
                  {rawJwtColorView}
                  <div className="bg-rose-50/40 border border-rose-100 p-4 rounded-xl space-y-2 dark:bg-rose-950/40 dark:border-rose-900">
                    <span className="text-[10px] font-bold text-rose-700 uppercase tracking-wide dark:text-rose-300">
                      Header
                    </span>
                    <pre className="font-mono text-xs text-rose-800 whitespace-pre-wrap dark:text-rose-300">
                      {JSON.stringify(jwtReport.header, null, 2)}
                    </pre>
                  </div>
                  <div className="bg-indigo-50/40 border border-indigo-100 p-4 rounded-xl space-y-2 dark:bg-indigo-950/40 dark:border-indigo-900">
                    <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-wide dark:text-indigo-300">
                      Payload
                    </span>
                    <pre className="font-mono text-xs text-indigo-800 whitespace-pre-wrap dark:text-indigo-300">
                      {JSON.stringify(jwtReport.payload, null, 2)}
                    </pre>
                    {(formatClaimTimestamp(jwtReport.payload?.iat) ||
                      formatClaimTimestamp(jwtReport.payload?.nbf) ||
                      formatClaimTimestamp(jwtReport.payload?.exp)) && (
                      <div className="border-t border-indigo-100 pt-2 text-[10px] text-indigo-700 space-y-0.5 font-mono dark:border-indigo-900 dark:text-indigo-300">
                        {formatClaimTimestamp(jwtReport.payload?.iat) && (
                          <p>iat: {formatClaimTimestamp(jwtReport.payload?.iat)}</p>
                        )}
                        {formatClaimTimestamp(jwtReport.payload?.nbf) && (
                          <p>nbf: {formatClaimTimestamp(jwtReport.payload?.nbf)}</p>
                        )}
                        {formatClaimTimestamp(jwtReport.payload?.exp) && (
                          <p>exp: {formatClaimTimestamp(jwtReport.payload?.exp)}</p>
                        )}
                      </div>
                    )}
                  </div>
                  <div
                    className={`border p-3 rounded-xl flex items-start gap-2 text-[11px] font-semibold ${
                      jwtReport.signatureStatus === 'verified'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-900 dark:text-emerald-300'
                        : jwtReport.signatureStatus === 'invalid'
                          ? 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/40 dark:border-rose-900 dark:text-rose-300'
                          : 'bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-950/40 dark:border-amber-900 dark:text-amber-200'
                    }`}
                  >
                    {jwtReport.signatureStatus === 'verified' ? (
                      <CheckCircle className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                    ) : jwtReport.signatureStatus === 'invalid' ? (
                      <ShieldAlert className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-1">
                      <p>{jwtReport.signatureDetail}</p>
                      {jwtReport.expiryDetail && <p className="text-[10px] opacity-90">{jwtReport.expiryDetail}</p>}
                    </div>
                  </div>
                </div>
              ) : activeTab === 'url-parser' && urlParsedStructure ? (
                <div className="relative mt-3 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Change any part and the URL above updates</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleDownload('json')}
                        className="py-1 px-2.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-[10px] font-bold shadow-xs transition flex items-center gap-1 cursor-pointer dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-300 dark:border-slate-800"
                      >
                        <Download className="h-3 w-3 text-slate-500 dark:text-slate-400" />
                        JSON
                      </button>
                      <CopyBtn value={parsedUrlOutput} />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label htmlFor="url-protocol-input" className="text-[10px] font-bold text-slate-400 uppercase block mb-0.5">
                        Protocol
                      </label>
                      <input
                        id="url-protocol-input"
                        type="text"
                        value={urlParsedStructure.protocol}
                        onChange={(e) => handleUrlComponentChange('protocol', e.target.value)}
                        className="tv-input font-mono text-xs"
                      />
                    </div>
                    <div>
                      <label htmlFor="url-hostname-input" className="text-[10px] font-bold text-slate-400 uppercase block mb-0.5">
                        Hostname
                      </label>
                      <input
                        id="url-hostname-input"
                        type="text"
                        value={urlParsedStructure.hostname}
                        onChange={(e) => handleUrlComponentChange('hostname', e.target.value)}
                        className="tv-input font-mono text-xs"
                      />
                    </div>
                    <div>
                      <label htmlFor="url-port-input" className="text-[10px] font-bold text-slate-400 uppercase block mb-0.5">
                        Port
                      </label>
                      <input
                        id="url-port-input"
                        type="text"
                        value={urlParsedStructure.port}
                        onChange={(e) => handleUrlComponentChange('port', e.target.value)}
                        className="tv-input font-mono text-xs"
                        placeholder="default"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label htmlFor="url-username-input" className="text-[10px] font-bold text-slate-400 uppercase block mb-0.5">
                        Username
                      </label>
                      <input
                        id="url-username-input"
                        type="text"
                        value={urlParsedStructure.username}
                        onChange={(e) => handleUrlComponentChange('username', e.target.value)}
                        className="tv-input font-mono text-xs"
                        placeholder="(none)"
                      />
                    </div>
                    <div>
                      <label htmlFor="url-hash-input" className="text-[10px] font-bold text-slate-400 uppercase block mb-0.5">
                        Fragment (#)
                      </label>
                      <input
                        id="url-hash-input"
                        type="text"
                        value={urlParsedStructure.hash}
                        onChange={(e) => handleUrlComponentChange('hash', e.target.value)}
                        className="tv-input font-mono text-xs"
                        placeholder="#section"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="url-pathname-input" className="text-[10px] font-bold text-slate-400 uppercase block mb-0.5">
                      Pathname
                    </label>
                    <input
                      id="url-pathname-input"
                      type="text"
                      value={urlParsedStructure.pathname}
                      onChange={(e) => handleUrlComponentChange('pathname', e.target.value)}
                      className="tv-input font-mono text-xs"
                    />
                  </div>

                  {/* Query Parameters Visual Grid */}
                  <div className="border border-slate-200 rounded-xl bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block dark:text-slate-400">
                        Query parameters
                      </span>
                      <button
                        type="button"
                        onClick={handleUrlParamAdd}
                        className="py-1 px-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[10px] font-bold transition flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="h-3 w-3" /> Add Param
                      </button>
                    </div>

                    {urlParsedStructure.params.length === 0 ? (
                      <p className="text-[11px] text-slate-400 text-center py-2">This URL has no query parameters.</p>
                    ) : (
                      <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                        {urlParsedStructure.params.map((p, idx) => (
                          <div key={idx} className="flex gap-1.5 items-center">
                            <input
                              type="text"
                              aria-label={`Query param ${idx + 1} key`}
                              value={p.key}
                              onChange={(e) => handleUrlParamChange(p.index, 'key', e.target.value)}
                              className="w-1/3 tv-input py-1 px-2 font-mono text-xs"
                              placeholder="key"
                            />
                            <span className="text-slate-400 text-xs font-bold">=</span>
                            <input
                              type="text"
                              aria-label={`Query param ${idx + 1} value`}
                              value={p.val}
                              onChange={(e) => handleUrlParamChange(p.index, 'val', e.target.value)}
                              className="flex-1 tv-input py-1 px-2 font-mono text-xs"
                              placeholder="value"
                            />
                            <button
                              type="button"
                              onClick={() => handleUrlParamDelete(p.index)}
                              className="p-1.5 border border-red-200 text-red-500 hover:bg-red-50 rounded-lg transition cursor-pointer flex items-center justify-center shrink-0 dark:border-red-900 dark:hover:bg-red-950/60"
                              title="Delete Parameter"
                              aria-label="Delete Parameter"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : outputText ? (
                <div className="relative mt-3 rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-center justify-end border-b border-slate-100 bg-slate-50 px-4 py-2 dark:border-slate-800 dark:bg-slate-950/40">
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      {activeTab === 'password-strength-checker' && (
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          className="py-1 px-2.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-[10px] font-bold shadow-xs transition flex items-center gap-1 cursor-pointer dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-300 dark:border-slate-800"
                        >
                          {showPassword ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                          {showPassword ? 'Hide' : 'Show'}
                        </button>
                      )}
                      {activeTab === 'uuid-generator' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleDownload('csv')}
                            className="py-1 px-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-[10px] font-bold shadow-xs transition cursor-pointer dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-300 dark:border-slate-800"
                          >
                            CSV
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownload('json')}
                            className="py-1 px-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-[10px] font-bold shadow-xs transition cursor-pointer dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-300 dark:border-slate-800"
                          >
                            JSON
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDownload()}
                        className="py-1 px-2.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-[10px] font-bold shadow-xs transition flex items-center gap-1 cursor-pointer dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-300 dark:border-slate-800"
                      >
                        <Download className="h-3 w-3 text-slate-500 dark:text-slate-400" />
                        Download
                      </button>
                      <CopyBtn value={outputText} />
                    </div>
                  </div>

                  {/* Password Strength — pattern + entropy visual panel */}
                  {activeTab === 'password-strength-checker' ? (
                    <div className="p-4 space-y-3">
                      <div className="font-mono text-sm break-all">
                        {showPassword ? inputText : '•'.repeat(Math.min(inputText.length, 40))}
                      </div>
                      <div>
                        <div className="flex justify-between text-xs font-bold mb-1">
                          <span
                            className={
                              passwordStrength.score >= 75
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : passwordStrength.score >= 50
                                  ? 'text-amber-600 dark:text-amber-400'
                                  : 'text-rose-600 dark:text-rose-400'
                            }
                          >
                            {passwordStrength.label}
                          </span>
                          <span className="text-slate-500 dark:text-slate-400">{passwordStrength.score}/100</span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 overflow-hidden dark:bg-slate-800">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              passwordStrength.score >= 75
                                ? 'bg-emerald-500'
                                : passwordStrength.score >= 50
                                  ? 'bg-amber-400'
                                  : 'bg-rose-500'
                            }`}
                            style={{ width: `${passwordStrength.score}%` }}
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-1 text-[10px]">
                        {[
                          { label: '8+ characters', pass: passwordStrength.checks.len8 },
                          { label: '12+ characters', pass: passwordStrength.checks.len12 },
                          { label: 'Uppercase (A-Z)', pass: passwordStrength.checks.upper },
                          { label: 'Lowercase (a-z)', pass: passwordStrength.checks.lower },
                          { label: 'Numbers (0-9)', pass: passwordStrength.checks.digits },
                          { label: 'Symbols (!@#$)', pass: passwordStrength.checks.symbols },
                        ].map(({ label, pass }) => (
                          <div
                            key={label}
                            className={`flex items-center gap-1 font-semibold ${
                              pass ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'
                            }`}
                          >
                            {pass ? <CheckCircle className="h-3 w-3" /> : <AlertCircle className="h-3 w-3" />}
                            {label}
                          </div>
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-3 text-[10px] font-semibold text-slate-600 border-t border-slate-100 pt-2 dark:text-slate-400 dark:border-slate-800">
                        <span>About {passwordStrength.effectiveBits} bits of strength</span>
                        <span>Time to guess it: {passwordStrength.crackEstimate}</span>
                      </div>
                      {passwordStrength.warnings.length > 0 && (
                        <ul className="rounded-lg bg-amber-50 border border-amber-200 p-2.5 space-y-1 text-[11px] text-amber-800 dark:bg-amber-950/40 dark:border-amber-900 dark:text-amber-200">
                          {passwordStrength.warnings.map((w) => (
                            <li key={w}>• {w}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ) : (
                    <pre className="max-h-[500px] overflow-auto p-4 font-mono text-xs md:text-sm text-slate-800 whitespace-pre-wrap break-words bg-slate-50/50 dark:text-slate-200 dark:bg-slate-950/40">
                      <code>{outputText}</code>
                    </pre>
                  )}
                </div>
              ) : (
                <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-xs text-slate-400 mt-3 dark:bg-slate-900 dark:border-slate-800">
                  Your result shows here.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
