'use client';

/* eslint-disable react-hooks/set-state-in-effect, react-hooks/preserve-manual-memoization */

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
function md5(string: string): string {
  function md5cycle(x: any, k: any) {
    let a = x[0], b = x[1], c = x[2], d = x[3];

    a = ff(a, b, c, d, k[0], 7, -680876936);
    d = ff(d, a, b, c, k[1], 12, -389564586);
    c = ff(c, d, a, b, k[2], 17,  606105819);
    b = ff(b, c, d, a, k[3], 22, -1044525330);
    a = ff(a, b, c, d, k[4], 7, -176418897);
    d = ff(d, a, b, c, k[5], 12,  1200080426);
    c = ff(c, d, a, b, k[6], 17, -1473231341);
    b = ff(b, c, d, a, k[7], 22, -45705983);
    a = ff(a, b, c, d, k[8], 7,  1770035416);
    d = ff(d, a, b, c, k[9], 12, -1958414417);
    c = ff(c, d, a, b, k[10], 17, -42063);
    b = ff(b, c, d, a, k[11], 22, -1990404162);
    a = ff(a, b, c, d, k[12], 7,  1804603682);
    d = ff(d, a, b, c, k[13], 12, -40341101);
    c = ff(c, d, a, b, k[14], 17, -1502002290);
    b = ff(b, c, d, a, k[15], 22,  1236535329);

    a = gg(a, b, c, d, k[1], 5, -165796510);
    d = gg(d, a, b, c, k[6], 9, -1069501632);
    c = gg(c, d, a, b, k[11], 14,  643717713);
    b = gg(b, c, d, a, k[0], 20, -373897302);
    a = gg(a, b, c, d, k[5], 5, -701558691);
    d = gg(d, a, b, c, k[10], 9,  38016083);
    c = gg(c, d, a, b, k[15], 14, -660478335);
    b = gg(b, c, d, a, k[4], 20, -405537848);
    a = gg(a, b, c, d, k[9], 5,  568446438);
    d = gg(d, a, b, c, k[14], 9, -1019803690);
    c = gg(c, d, a, b, k[3], 14, -187363961);
    b = gg(b, c, d, a, k[8], 20,  1163531501);
    a = gg(a, b, c, d, k[13], 5, -1444681467);
    d = gg(d, a, b, c, k[2], 9, -51403784);
    c = gg(c, d, a, b, k[7], 14,  1735328473);
    b = gg(b, c, d, a, k[12], 20, -1926607734);

    a = hh(a, b, c, d, k[5], 4, -378558);
    d = hh(d, a, b, c, k[8], 11, -2022574463);
    c = hh(c, d, a, b, k[11], 16,  1839030562);
    b = hh(b, c, d, a, k[14], 23, -35309556);
    a = hh(a, b, c, d, k[1], 4, -1530992060);
    d = hh(d, a, b, c, k[4], 11,  1272893353);
    c = hh(c, d, a, b, k[7], 16, -155497632);
    b = hh(b, c, d, a, k[10], 23, -1094730640);
    a = hh(a, b, c, d, k[13], 4,  681279174);
    d = hh(d, a, b, c, k[0], 11, -358537222);
    c = hh(c, d, a, b, k[3], 16, -722521979);
    b = hh(b, c, d, a, k[6], 23,  76029189);
    a = hh(a, b, c, d, k[9], 4, -640364487);
    d = hh(d, a, b, c, k[12], 11, -421815835);
    c = hh(c, d, a, b, k[15], 16,  530742520);
    b = hh(b, c, d, a, k[2], 23, -995338651);

    a = ii(a, b, c, d, k[0], 6, -198630844);
    d = ii(d, a, b, c, k[7], 10,  1126891415);
    c = ii(c, d, a, b, k[14], 15, -1416354905);
    b = ii(b, c, d, a, k[5], 21, -57434055);
    a = ii(a, b, c, d, k[12], 6,  1700485571);
    d = ii(d, a, b, c, k[3], 10, -1894986606);
    c = ii(c, d, a, b, k[10], 15, -1051523);
    b = ii(b, c, d, a, k[1], 21, -2054922799);
    a = ii(a, b, c, d, k[8], 6,  1873313359);
    d = ii(d, a, b, c, k[15], 10, -30611744);
    c = ii(c, d, a, b, k[6], 15, -1560198380);
    b = ii(b, c, d, a, k[13], 21,  1309151649);
    a = ii(a, b, c, d, k[4], 6, -145523070);
    d = ii(d, a, b, c, k[11], 10, -1120210379);
    c = ii(c, d, a, b, k[2], 15,  718787259);
    b = ii(b, c, d, a, k[9], 21, -343485551);

    x[0] = add32(a, x[0]);
    x[1] = add32(b, x[1]);
    x[2] = add32(c, x[2]);
    x[3] = add32(d, x[3]);
  }

  function cmn(q: any, a: any, b: any, x: any, s: any, t: any) {
    return add32(a1(add32(add32(a, q), add32(x, t)), s), b);
  }
  function ff(a: any, b: any, c: any, d: any, x: any, s: any, t: any) {
    return cmn((b & c) | (~b & d), a, b, x, s, t);
  }
  function gg(a: any, b: any, c: any, d: any, x: any, s: any, t: any) {
    return cmn((b & d) | (c & ~d), a, b, x, s, t);
  }
  function hh(a: any, b: any, c: any, d: any, x: any, s: any, t: any) {
    return cmn(b ^ c ^ d, a, b, x, s, t);
  }
  function ii(a: any, b: any, c: any, d: any, x: any, s: any, t: any) {
    return cmn(c ^ (b | ~d), a, b, x, s, t);
  }
  function add32(a: any, b: any) {
    return (a + b) & 0xFFFFFFFF;
  }
  function a1(a: any, b: any) {
    return (a << b) | (a >>> (32 - b));
  }

  const txt = string;
  const n = txt.length;
  const state = [1732584193, -271733879, -1732584194, 271733878];
  let i;
  const words: number[] = [];
  for (i=0; i<n; i++) {
    words[i>>2] |= txt.charCodeAt(i) << ((i%4)*8);
  }
  words[n>>2] |= 0x80 << ((n%4)*8);
  const wlen = ((n+8)>>6)+1;
  const w = new Array(wlen*16).fill(0);
  for (i=0; i<words.length; i++) w[i] = words[i];
  w[wlen*16-8] = n*8;

  for (i = 0; i < w.length; i += 16) {
    md5cycle(state, w.slice(i, i + 16));
  }

  const hex_chr = '0123456789abcdef'.split('');
  let ret = '';
  for (i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      ret += hex_chr[(state[i] >> (j * 8 + 4)) & 0x0F] + hex_chr[(state[i] >> (j * 8)) & 0x0F];
    }
  }
  return ret;
}

function sha256Utf8(str: string): string {
  return sha256(utf8StringToLatin1Bytes(str));
}

function md5Utf8(str: string): string {
  return md5(utf8StringToLatin1Bytes(str));
}

function hmacMd5Formatted(keyStr: string, messageStr: string, format: DigestFormat): string {
  const enc = new TextEncoder();
  let keyBytes = enc.encode(keyStr);
  if (keyBytes.length > 64) {
    let kBin = '';
    for (let i = 0; i < keyBytes.length; i++) kBin += String.fromCharCode(keyBytes[i]);
    keyBytes = hexToBytes(md5(kBin));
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
  const innerBytes = hexToBytes(md5(innerStr));

  let outerStr = '';
  for (let i = 0; i < 64; i++) outerStr += String.fromCharCode(opad[i]);
  for (let i = 0; i < innerBytes.length; i++) outerStr += String.fromCharCode(innerBytes[i]);
  return bytesToFormattedDigest(hexToBytes(md5(outerStr)), format);
}

function formatClaimTimestamp(val: unknown): string | null {
  if (typeof val !== 'number' || !Number.isFinite(val)) return null;
  const d = new Date(val * 1000);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.toLocaleString()} (${d.toISOString()})`;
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
  const [aesKey, setAesKey] = useState('secretkey1234567');
  const [aesIv, setAesIv] = useState('initialvector123');
  const [aesBits, setAesBits] = useState<128 | 192 | 256>(128);
  const [aesBlockMode, setAesBlockMode] = useState<'GCM-PBKDF2' | 'CBC' | 'ECB'>('CBC');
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

  const defaultExamples = useMemo<Record<SecurityTab, string>>(
    () => ({
      'base64-encoder-decoder': 'Hello World! 🚀 UTF-8 ready',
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
  const [urlDecodeValues, setUrlDecodeValues] = useState<boolean>(false);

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
        const m5 = md5(bin);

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
      return 'Invalid base64 layout: Verify characters are valid Base64 / Base64URL.';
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
      setJwtGeneratedOutput(res.ok ? res.token : `Invalid JSON syntax: ${res.error}`);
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
      <div className="font-mono text-xs break-all leading-normal bg-slate-50 border border-slate-100 rounded-xl p-3 select-all">
        <span className="text-rose-600 font-bold">{segments[0]}</span>
        <span className="text-slate-400">.</span>
        <span className="text-indigo-600 font-bold">{segments[1]}</span>
        <span className="text-slate-400">.</span>
        <span className="text-emerald-600 font-bold">{segments[2]}</span>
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
          key: urlDecodeValues ? decodeURIComponent(key) : key,
          val: urlDecodeValues ? decodeURIComponent(val) : val,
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
  }, [inputText, urlDecodeValues]);

  const parsedUrlOutput = useMemo(() => {
    if (!inputText.trim()) return '';
    if (!urlParsedStructure) {
      return 'Invalid URL layout: Include a valid scheme prefix (e.g., https://example.com/path).';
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
    if (!exp || !inputText) return null;
    const candidates = [multiHashes.md5, multiHashes.sha1, multiHashes.sha256, multiHashes.sha384, multiHashes.sha512]
      .filter(Boolean)
      .map((c) => c.toLowerCase());
    if (activeTab === 'sha256-generator') {
      const target = (multiHashes.sha256 || sha256Utf8(inputText)).toLowerCase();
      return target === exp.toLowerCase() ? 'match' : 'mismatch';
    }
    if (activeTab === 'md5-generator') {
      const target = (multiHashes.md5 || md5Utf8(inputText)).toLowerCase();
      return target === exp.toLowerCase() ? 'match' : 'mismatch';
    }
    return candidates.includes(exp.toLowerCase()) ? 'match' : 'mismatch';
  }, [expectedHash, inputText, multiHashes, activeTab]);

  const hmacMatchState = useMemo(() => {
    const exp = hmacExpected.trim();
    if (!exp || !hmacOutput) return null;
    return hmacOutput.toLowerCase() === exp.toLowerCase() ? 'match' : 'mismatch';
  }, [hmacExpected, hmacOutput]);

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
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-600" htmlFor="uuid-kind-select">
              Format Type
            </label>
            <select
              id="uuid-kind-select"
              value={uuidKind}
              onChange={(e) => setUuidKind(e.target.value as UuidKind)}
              className="tv-input w-40 py-1 text-xs"
            >
              <option value="v4">UUID v4 (Random)</option>
              <option value="v7">UUID v7 (Sortable Time)</option>
              <option value="ulid">ULID (26-char Crockford)</option>
              <option value="nanoid">NanoID (21-char URL-safe)</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-600" htmlFor="uuid-case-select">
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
            <label className="text-xs font-semibold text-slate-600" htmlFor="uuid-bulk">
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
          <p className="text-[10px] text-slate-400">CSPRNG via crypto.getRandomValues()</p>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Inputs Panel (full-width omitted only if uuid uses output; keep 4/8 or 6/6) */}
        <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-3">
            Configuration Details
          </h3>

          <div className="space-y-4">
            {/* Standard Text / File Inputs */}
            {activeTab !== 'password-generator' &&
              activeTab !== 'jwt-generator' &&
              activeTab !== 'uuid-generator' && (
                <div className="space-y-4">
                  {(activeTab === 'hash-generator' ||
                    activeTab === 'sha256-generator' ||
                    activeTab === 'md5-generator') && (
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setFileHashMode(false);
                            setChecksumFile(null);
                          }}
                          className={`text-xs font-bold px-3 py-1.5 rounded-lg border transition cursor-pointer ${
                            !fileHashMode
                              ? 'border-indigo-500 bg-indigo-50 text-indigo-700 shadow-xs'
                              : 'border-slate-200 bg-white text-slate-500 hover:text-slate-700'
                          }`}
                        >
                          Text Input
                        </button>
                        <button
                          type="button"
                          onClick={() => setFileHashMode(true)}
                          className={`text-xs font-bold px-3 py-1.5 rounded-lg border transition cursor-pointer ${
                            fileHashMode
                              ? 'border-indigo-500 bg-indigo-50 text-indigo-700 shadow-xs'
                              : 'border-slate-200 bg-white text-slate-500 hover:text-slate-700'
                          }`}
                        >
                          File Checksum
                        </button>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <label htmlFor="hash-output-format" className="text-[11px] font-semibold text-slate-500">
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
                            ? 'JWT Token (Header.Payload.Signature)'
                            : activeTab === 'url-parser'
                              ? 'URL String'
                              : activeTab === 'password-strength-checker'
                                ? 'Password / Passphrase to Audit'
                                : 'Source Payload / String'}
                        </label>
                        <div className="flex items-center gap-2">
                          {defaultExamples[activeTab] && (
                            <button
                              type="button"
                              onClick={() => setInputText(defaultExamples[activeTab])}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                            >
                              Use Example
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
                        placeholder="Enter or paste your text here (or click Use Example)..."
                      />
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <label htmlFor="checksum-file-upload" className="tv-label font-bold">
                        Upload File for Checksum
                      </label>
                      <div className="border-2 border-dashed border-slate-200 rounded-xl p-6 text-center hover:bg-slate-50 transition relative">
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
                        <p className="text-xs font-bold text-slate-700">Drag &amp; drop or click to upload</p>
                        <p className="text-[10px] text-slate-400">
                          Calculates MD5, SHA-1, SHA-256 &amp; SHA-512 locally in your browser
                        </p>
                      </div>

                      {checksumFile && (
                        <div className="flex items-center gap-3 border border-slate-100 p-3 rounded-xl bg-slate-50/50">
                          <FileText className="h-7 w-7 text-indigo-500 shrink-0" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-bold text-slate-700">{checksumFile.name}</p>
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
                        Verify Against Expected Hash (Optional)
                      </label>
                      <input
                        id="expected-hash-input"
                        type="text"
                        value={expectedHash}
                        onChange={(e) => setExpectedHash(e.target.value)}
                        className="tv-input font-mono text-xs"
                        placeholder="Paste expected checksum to verify match..."
                      />
                    </div>
                  )}

                  {activeTab === 'jwt-decoder' && (
                    <div>
                      <label className="tv-label" htmlFor="jwt-verify-secret-input">
                        Verify HMAC Signature with Secret (Optional — HS256 / HS384 / HS512)
                      </label>
                      <PasswordInput
                        id="jwt-verify-secret-input"
                        value={jwtVerifySecret}
                        onChange={(e) => setJwtVerifySecret(e.target.value)}
                        className="tv-input font-mono text-xs"
                        placeholder="Enter shared HMAC secret (try: your-256-bit-secret)"
                      />
                    </div>
                  )}
                </div>
              )}

            {/* UUID Info Panel inside Left Box */}
            {activeTab === 'uuid-generator' && (
              <div className="space-y-3 text-xs text-slate-600">
                <p className="leading-relaxed">
                  IDs are generated completely offline using <code className="text-indigo-700 font-semibold">crypto.getRandomValues()</code>.
                </p>
                <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 space-y-1.5 text-[11px]">
                  <p>
                    <strong>UUID v4:</strong> Random 122-bit identifier (RFC 4122).
                  </p>
                  <p>
                    <strong>UUID v7:</strong> 48-bit Unix ms timestamp + random tail — ideal for database B-tree index locality (RFC 9562).
                  </p>
                  <p>
                    <strong>ULID:</strong> 26-char lexicographically sortable Crockford Base32 identifier.
                  </p>
                  <p>
                    <strong>NanoID:</strong> Compact 21-char URL-safe identifier with ~126 bits entropy.
                  </p>
                </div>
              </div>
            )}

            {/* Base64 toggle */}
            {activeTab === 'base64-encoder-decoder' && (
              <div className="space-y-3">
                <div>
                  <label className="tv-label" htmlFor="base64-mode-select">
                    Base64 Direction
                  </label>
                  <select
                    id="base64-mode-select"
                    value={base64Mode}
                    onChange={(e) => setBase64Mode(e.target.value as 'encode' | 'decode')}
                    className="tv-input"
                  >
                    <option value="encode">Text to Base64 (UTF-8)</option>
                    <option value="decode">Base64 / Base64URL to Text</option>
                  </select>
                </div>
                {base64Mode === 'encode' && (
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={base64UrlSafe}
                      onChange={(e) => setBase64UrlSafe(e.target.checked)}
                      className="accent-indigo-600"
                    />
                    URL-Safe Base64URL (- and _, no trailing =)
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
                      AES Operation
                    </label>
                    <select
                      id="aes-direction-select"
                      value={aesMode}
                      onChange={(e) => setAesMode(e.target.value as 'encrypt' | 'decrypt')}
                      className="tv-input"
                    >
                      <option value="encrypt">Plaintext to Encrypt</option>
                      <option value="decrypt">Ciphertext to Decrypt</option>
                    </select>
                  </div>
                  <div>
                    <label className="tv-label" htmlFor="aes-block-mode-select">
                      Cipher Mode
                    </label>
                    <select
                      id="aes-block-mode-select"
                      value={aesBlockMode}
                      onChange={(e) =>
                        setAesBlockMode(e.target.value as 'GCM-PBKDF2' | 'CBC' | 'ECB')
                      }
                      className="tv-input"
                    >
                      <option value="CBC">AES-CBC (PKCS#7 Padding)</option>
                      <option value="GCM-PBKDF2">AES-256-GCM + PBKDF2 (Recommended)</option>
                      <option value="ECB">AES-ECB (Legacy)</option>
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
                        Ciphertext Format
                      </label>
                      <select
                        id="aes-format-select"
                        value={aesCipherFormat}
                        onChange={(e) => setAesCipherFormat(e.target.value as 'base64' | 'hex')}
                        className="tv-input"
                      >
                        <option value="base64">Base64</option>
                        <option value="hex">Hexadecimal</option>
                      </select>
                    </div>
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="tv-label mb-0" htmlFor="aes-key-input">
                      Secret Key / Passphrase
                    </label>
                    <button
                      type="button"
                      onClick={() => generateRandomAesSecret('key')}
                      className="text-[11px] font-semibold text-indigo-600 hover:underline cursor-pointer"
                    >
                      Random Key
                    </button>
                  </div>
                  <PasswordInput
                    id="aes-key-input"
                    value={aesKey}
                    onChange={(e) => setAesKey(e.target.value)}
                    className="tv-input font-mono"
                    placeholder="Enter secret key string"
                  />
                </div>

                {aesBlockMode === 'CBC' && (
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="tv-label mb-0" htmlFor="aes-iv-input">
                        Initialization Vector (16 bytes)
                      </label>
                      <button
                        type="button"
                        onClick={() => generateRandomAesSecret('iv')}
                        className="text-[11px] font-semibold text-indigo-600 hover:underline cursor-pointer"
                      >
                        Random IV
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
                      Hashing Algorithm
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
                      Output Format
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
                    Secret Signing Key (UTF-8)
                  </label>
                  <PasswordInput
                    id="hmac-key-input"
                    value={hmacKey}
                    onChange={(e) => setHmacKey(e.target.value)}
                    className="tv-input font-mono"
                    placeholder="Enter secret key string"
                  />
                </div>
                <div>
                  <label className="tv-label" htmlFor="hmac-verify-input">
                    Verify Expected Signature (Optional)
                  </label>
                  <input
                    id="hmac-verify-input"
                    type="text"
                    value={hmacExpected}
                    onChange={(e) => setHmacExpected(e.target.value)}
                    className="tv-input font-mono text-xs"
                    placeholder="Paste expected signature to compare..."
                  />
                </div>
              </div>
            )}

            {/* Password Generator controls */}
            {activeTab === 'password-generator' && (
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <label htmlFor="password-length-input">Password Length</label>
                    <span className="font-bold text-indigo-600">{passLength} chars</span>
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
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={passExcludeAmbiguous}
                    onChange={(e) => setPassExcludeAmbiguous(e.target.checked)}
                    className="accent-indigo-600"
                  />
                  Exclude ambiguous look-alike chars (O, 0, I, l, 1, |)
                </label>
                <button
                  type="button"
                  onClick={() => setPassNonce((n) => n + 1)}
                  className="w-full flex items-center justify-center gap-2 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Regenerate Password
                </button>
                <p className="text-[10px] text-slate-400 text-center">
                  Rejection-sampled via <code>crypto.getRandomValues()</code> ({passwordResult.entropyBits} bits entropy)
                </p>
              </div>
            )}

            {/* JWT Generator inputs */}
            {activeTab === 'jwt-generator' && (
              <div className="space-y-4">
                <div className="flex items-start gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-[10px] text-indigo-800 font-semibold leading-relaxed">
                  <Sparkles className="h-3.5 w-3.5 shrink-0 mt-0.5 text-indigo-600" />
                  <span>
                    Real <strong>Web Crypto HMAC ({jwtAlg})</strong> signing executed locally in your browser. Never paste production server secrets into untrusted environments.
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="tv-label" htmlFor="jwt-alg-select">
                      Signing Algorithm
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
                      HMAC Secret Key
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
                    JWT Header (JSON)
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
                      JWT Payload Claims (JSON)
                    </label>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => injectJwtClaim('iat')}
                        className="rounded border border-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                      >
                        +iat now
                      </button>
                      <button
                        type="button"
                        onClick={() => injectJwtClaim('exp1h')}
                        className="rounded border border-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                      >
                        +exp 1h
                      </button>
                      <button
                        type="button"
                        onClick={() => injectJwtClaim('exp24h')}
                        className="rounded border border-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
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
        <div className="lg:col-span-6 space-y-6">
          <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 shadow-xs h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block font-sans">
                  Output Payload
                </span>
                {hashMatchState && (
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      hashMatchState === 'match'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-rose-100 text-rose-700'
                    }`}
                  >
                    {hashMatchState === 'match' ? 'Checksum Match' : 'Checksum Mismatch'}
                  </span>
                )}
                {hmacMatchState && (
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      hmacMatchState === 'match'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-rose-100 text-rose-700'
                    }`}
                  >
                    {hmacMatchState === 'match' ? 'Signature Match' : 'Signature Mismatch'}
                  </span>
                )}
              </div>

              {isCalculatingChecksum ? (
                <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-xs text-slate-500 mt-3">
                  <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2 text-indigo-600" />
                  Calculating file checksums...
                </div>
              ) : checksumFile ? (
                <div className="relative mt-3 space-y-3">
                  {[
                    { title: 'SHA-256 Checksum', val: checksumFileSha256 },
                    { title: 'SHA-512 Checksum', val: checksumFileSha512 },
                    { title: 'SHA-1 Checksum', val: checksumFileSha1 },
                    { title: 'MD5 Checksum', val: checksumFileMd5 },
                  ].map((item) => (
                    <div key={item.title} className="bg-white p-3.5 rounded-xl border border-slate-200">
                      <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                        {item.title}
                      </span>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs break-all text-slate-800 font-bold select-all">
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
                      Encoded Token &amp; Decoded Claims
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleDownload('json')}
                        className="py-1 px-2.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-[10px] font-bold shadow-xs transition flex items-center gap-1 cursor-pointer"
                      >
                        <Download className="h-3 w-3 text-slate-500" />
                        JSON
                      </button>
                      <CopyBtn value={jwtDecodeResult} />
                    </div>
                  </div>
                  {rawJwtColorView}
                  <div className="bg-rose-50/40 border border-rose-100 p-4 rounded-xl space-y-2">
                    <span className="text-[10px] font-bold text-rose-700 uppercase tracking-wide">
                      HEADER: Algorithm &amp; Token Type
                    </span>
                    <pre className="font-mono text-xs text-rose-800 whitespace-pre-wrap">
                      {JSON.stringify(jwtReport.header, null, 2)}
                    </pre>
                  </div>
                  <div className="bg-indigo-50/40 border border-indigo-100 p-4 rounded-xl space-y-2">
                    <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-wide">
                      PAYLOAD: Data &amp; Claims
                    </span>
                    <pre className="font-mono text-xs text-indigo-800 whitespace-pre-wrap">
                      {JSON.stringify(jwtReport.payload, null, 2)}
                    </pre>
                    {(formatClaimTimestamp(jwtReport.payload?.iat) ||
                      formatClaimTimestamp(jwtReport.payload?.nbf) ||
                      formatClaimTimestamp(jwtReport.payload?.exp)) && (
                      <div className="border-t border-indigo-100 pt-2 text-[10px] text-indigo-700 space-y-0.5 font-mono">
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
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : jwtReport.signatureStatus === 'invalid'
                          ? 'bg-rose-50 border-rose-200 text-rose-800'
                          : 'bg-amber-50 border-amber-200 text-amber-800'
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
                    <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={urlDecodeValues}
                        onChange={(e) => setUrlDecodeValues(e.target.checked)}
                        className="accent-indigo-600"
                      />
                      Decode Query Values
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleDownload('json')}
                        className="py-1 px-2.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-[10px] font-bold shadow-xs transition flex items-center gap-1 cursor-pointer"
                      >
                        <Download className="h-3 w-3 text-slate-500" />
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
                        Fragment (#Hash)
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
                  <div className="border border-slate-200 rounded-xl bg-white p-4 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                        Interactive Query Params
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
                      <p className="text-[11px] text-slate-400 text-center py-2">No query parameters defined.</p>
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
                              className="p-1.5 border border-red-200 text-red-500 hover:bg-red-50 rounded-lg transition cursor-pointer flex items-center justify-center shrink-0"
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
                <div className="relative mt-3 rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
                  <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-sans">
                      {activeTab === 'password-strength-checker' ? 'Strength Analysis' : 'Output Payload'}
                    </span>
                    <div className="flex items-center gap-2">
                      {activeTab === 'password-strength-checker' && (
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          className="py-1 px-2.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-[10px] font-bold shadow-xs transition flex items-center gap-1 cursor-pointer"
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
                            className="py-1 px-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-[10px] font-bold shadow-xs transition cursor-pointer"
                          >
                            CSV
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownload('json')}
                            className="py-1 px-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-[10px] font-bold shadow-xs transition cursor-pointer"
                          >
                            JSON
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDownload()}
                        className="py-1 px-2.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-[10px] font-bold shadow-xs transition flex items-center gap-1 cursor-pointer"
                      >
                        <Download className="h-3 w-3 text-slate-500" />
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
                                ? 'text-emerald-600'
                                : passwordStrength.score >= 50
                                  ? 'text-amber-600'
                                  : 'text-rose-600'
                            }
                          >
                            {passwordStrength.label}
                          </span>
                          <span className="text-slate-500">{passwordStrength.score}/100</span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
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
                              pass ? 'text-emerald-600' : 'text-slate-400'
                            }`}
                          >
                            {pass ? <CheckCircle className="h-3 w-3" /> : <AlertCircle className="h-3 w-3" />}
                            {label}
                          </div>
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-3 text-[10px] font-semibold text-slate-600 border-t border-slate-100 pt-2">
                        <span>Effective Entropy: ~{passwordStrength.effectiveBits} bits</span>
                        <span>Estimated Crack Time: {passwordStrength.crackEstimate}</span>
                      </div>
                      {passwordStrength.warnings.length > 0 && (
                        <ul className="rounded-lg bg-amber-50 border border-amber-200 p-2.5 space-y-1 text-[11px] text-amber-800">
                          {passwordStrength.warnings.map((w) => (
                            <li key={w}>• {w}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ) : (
                    <pre className="max-h-[500px] overflow-auto p-4 font-mono text-xs md:text-sm text-slate-800 whitespace-pre-wrap break-words bg-slate-50/50">
                      <code>{outputText}</code>
                    </pre>
                  )}
                </div>
              ) : (
                <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-xs text-slate-400 mt-3">
                  Output payload appears here.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
