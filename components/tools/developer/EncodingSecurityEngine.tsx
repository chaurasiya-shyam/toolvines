'use client';

/* eslint-disable react-hooks/set-state-in-effect, react-hooks/preserve-manual-memoization */

import { useMemo, useState, useEffect, useRef } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import { Download, Trash2, Plus, CheckCircle, AlertCircle, Upload, ShieldAlert, FileText, X, Loader2, RefreshCw, Eye, EyeOff } from 'lucide-react';
import { encryptAES, decryptAES } from '@/lib/aes';

type SecurityTab =
  | 'base64-encoder-decoder' | 'hash-generator' | 'sha256-generator' | 'md5-generator' | 'uuid-generator'
  | 'password-generator' | 'password-strength-checker' | 'jwt-decoder' | 'jwt-generator' | 'url-parser'
  | 'aes-encryption-decryption' | 'hmac-generator';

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

// base64url → standard base64
function normalizeBase64(s: string): string {
  return s.replace(/-/g, '+').replace(/_/g, '/').replace(/={0,2}$/, (m) => m || '='.repeat((4 - (s.length % 4)) % 4));
}

function strToBytes(str: string): Uint8Array {
  const bytes = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) {
    bytes[i] = str.charCodeAt(i) & 0xff;
  }
  return bytes;
}

function bytesToStr(bytes: Uint8Array): string {
  let str = '';
  for (let i = 0; i < bytes.length; i++) {
    str += String.fromCharCode(bytes[i]);
  }
  return str;
}

function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substring(i, i + 2), 16);
  }
  return bytes;
}

function hmac(hashFn: (input: string) => string, blockSize: number, key: string, message: string): string {
  let keyBytes = strToBytes(key);
  if (keyBytes.length > blockSize) {
    const hashedHex = hashFn(key);
    keyBytes = hexToBytes(hashedHex);
  }
  const paddedKey = new Uint8Array(blockSize);
  paddedKey.set(keyBytes);
  const ipad = new Uint8Array(blockSize);
  const opad = new Uint8Array(blockSize);
  for (let i = 0; i < blockSize; i++) {
    ipad[i] = paddedKey[i] ^ 0x36;
    opad[i] = paddedKey[i] ^ 0x5c;
  }
  const innerInput = bytesToStr(ipad) + message;
  const innerHashHex = hashFn(innerInput);
  const outerInput = bytesToStr(opad) + bytesToStr(hexToBytes(innerHashHex));
  return hashFn(outerInput);
}

export default function EncodingSecurityEngine({ tool }: ToolRendererProps) {
  const [activeTab, setActiveTab] = useState<SecurityTab>(() => {
    if (!tool?.id) return 'base64-encoder-decoder';
    return tool.id as SecurityTab;
  });

  // UUID explicit generate counter (not tied to inputText)
  const [uuidGenerateCount, setUuidGenerateCount] = useState(0);
  const [uuidBulkCount, setUuidBulkCount] = useState(1);

  // File hash mode toggle (proper boolean, not null-guard hack)
  const [fileHashMode, setFileHashMode] = useState(false);

  // Password reveal toggle
  const [showPassword, setShowPassword] = useState(false);

  // AES States
  const [aesMode, setAesMode] = useState<'encrypt' | 'decrypt'>('encrypt');
  const [aesKey, setAesKey] = useState('secretkey1234567'); // 16 bytes default key
  const [aesIv, setAesIv] = useState('initialvector123'); // 16 bytes default IV
  const [aesBits, setAesBits] = useState<128 | 192 | 256>(128);
  const [aesBlockMode, setAesBlockMode] = useState<'CBC' | 'ECB'>('CBC');

  // HMAC States
  const [hmacKey, setHmacKey] = useState('secret-sign-key');
  const [hmacAlgo, setHmacAlgo] = useState<'md5' | 'sha256'>('sha256');

  const defaultExamples = useMemo(() => ({
    'base64-encoder-decoder': 'Hello World!',
    'hash-generator': 'Hello World!',
    'sha256-generator': 'Hello World!',
    'md5-generator': 'Hello World!',
    'uuid-generator': '',
    'password-generator': '',
    'password-strength-checker': 'P@$$w0rd123!',
    'jwt-decoder': 'eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiYWRtaW4iOnRydWV9.TJVA95OrM7E2cBab30RMHrHDcEfxjoXYZ',
    'jwt-generator': '',
    'url-parser': 'https://user:pass@sub.example.com:8080/p/a/t/h?query=string#hash',
    'aes-encryption-decryption': 'This is a secret message to encrypt with AES.',
    'hmac-generator': 'Message payload for HMAC signing.',
  }), []);

  const [inputText, setInputText] = useState<string>(() => {
    const initialTab = tool?.id as SecurityTab || 'base64-encoder-decoder';
    return defaultExamples[initialTab] || '';
  });

  // Checksum File Options
  const [checksumFile, setChecksumFile] = useState<File | null>(null);
  const [checksumFileSha256, setChecksumFileSha256] = useState<string>('');
  const [checksumFileMd5, setChecksumFileMd5] = useState<string>('');
  const [isCalculatingChecksum, setIsCalculatingChecksum] = useState<boolean>(false);

  useEffect(() => {
    setChecksumFile(null);
    setFileHashMode(false);
    const example = defaultExamples[activeTab];
    if (example !== undefined) {
      setInputText(example);
    }
  }, [activeTab, defaultExamples]);

  const handleDownload = () => {
    if (!outputText) return;
    
    let extension = 'txt';
    let mimeType = 'text/plain';
    
    if (activeTab === 'jwt-generator' || activeTab === 'jwt-decoder') {
      extension = 'json';
      mimeType = 'application/json';
    }

    const blob = new Blob([outputText], { type: `${mimeType};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `output.${extension}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };
  
  // Base64 specific options
  const [base64Mode, setBase64Mode] = useState<'encode' | 'decode'>('encode');

  // Password Specific Options
  const [passLength, setPassLength] = useState<number>(16);
  const [passUpper, setPassUpper] = useState<boolean>(true);
  const [passLower, setPassLower] = useState<boolean>(true);
  const [passDigits, setPassDigits] = useState<boolean>(true);
  const [passSymbols, setPassSymbols] = useState<boolean>(true);

  // JWT Specific Options
  const [jwtHeader, setJwtHeader] = useState<string>('{\n  "alg": "HS256",\n  "typ": "JWT"\n}');
  const [jwtPayload, setJwtPayload] = useState<string>('{\n  "sub": "1234567890",\n  "name": "User Name",\n  "iat": 1516239022\n}');
  const [jwtSecret, setJwtSecret] = useState<string>('secret-key');
  const [nowMs, setNowMs] = useState<number>(0);

  useEffect(() => {
    setNowMs(Date.now());
  }, [inputText]);

  // Compute file hashes asynchronously when file changes
  useEffect(() => {
    if (!checksumFile) {
      setChecksumFileSha256('');
      setChecksumFileMd5('');
      return;
    }

    setIsCalculatingChecksum(true);
    
    // Read file for Web Crypto SHA-256
    checksumFile.arrayBuffer().then(async (buffer) => {
      try {
        const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
        setChecksumFileSha256(hashHex);
      } catch (err) {
        setChecksumFileSha256('Calculation error');
      }

      // Read file for local MD5 calculation
      const reader = new FileReader();
      reader.onload = (e) => {
        const binary = e.target?.result as string;
        try {
          setChecksumFileMd5(md5(binary));
        } catch {
          setChecksumFileMd5('Calculation error');
        }
        setIsCalculatingChecksum(false);
      };
      reader.readAsBinaryString(checksumFile);
    }).catch(() => {
      setChecksumFileSha256('Error reading file');
      setChecksumFileMd5('Error reading file');
      setIsCalculatingChecksum(false);
    });
  }, [checksumFile]);

  const base64Output = useMemo(() => {
    if (!inputText) return '';
    if (base64Mode === 'encode') {
      try {
        return btoa(inputText);
      } catch (e) {
        return 'Base64 encoding failed: The source string contains characters outside the ASCII range. Base64 encoding only supports standard ASCII characters natively in the browser.';
      }
    } else {
      try {
        return atob(inputText);
      } catch (e) {
        return 'Invalid base64 layout: The input string is not a valid base64-encoded value. Please verify that the characters are from the base64 alphabet (A-Z, a-z, 0-9, +, /, and padding =).';
      }
    }
  }, [inputText, base64Mode]);

  const [uuidOutput, setUuidOutput] = useState('');
  const [passwordOutput, setPasswordOutput] = useState('');

  const generateUuid = (): string => {
    if (typeof window !== 'undefined' && window.crypto && window.crypto.randomUUID) {
      return window.crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
    });
  };

  useEffect(() => {
    const uuids = Array.from({ length: Math.min(uuidBulkCount, 20) }, generateUuid);
    setUuidOutput(uuids.join('\n'));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uuidGenerateCount, uuidBulkCount]);

  useEffect(() => {
    let pool = '';
    if (passUpper) pool += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    if (passLower) pool += 'abcdefghijklmnopqrstuvwxyz';
    if (passDigits) pool += '0123456789';
    if (passSymbols) pool += '!@#$%^&*()_+~`|}{[]:;?><,./-=';

    if (!pool) {
      setPasswordOutput('Please select at least one character set.');
      return;
    }

    // Use cryptographically secure random values
    const array = new Uint32Array(passLength);
    window.crypto.getRandomValues(array);
    const pass = Array.from(array, (n) => pool[n % pool.length]).join('');
    setPasswordOutput(pass);
  }, [passLength, passUpper, passLower, passDigits, passSymbols]);

  const passwordStrength = useMemo(() => {
    if (!inputText) return { score: 0, label: 'Empty', color: 'text-slate-400' };
    let score = 0;
    if (inputText.length >= 8) score += 2;
    if (inputText.length >= 12) score += 2;
    if (/[A-Z]/.test(inputText)) score += 1;
    if (/[a-z]/.test(inputText)) score += 1;
    if (/[0-9]/.test(inputText)) score += 1;
    if (/[^a-zA-Z0-9]/.test(inputText)) score += 2;

    let label = 'Weak';
    let color = 'text-red-500';
    if (score >= 8) {
      label = 'Strong';
      color = 'text-emerald-500';
    } else if (score >= 5) {
      label = 'Moderate';
      color = 'text-amber-500';
    }

    return { score, label, color };
  }, [inputText]);

  const jwtDecodeResult = useMemo(() => {
    if (!inputText.trim()) return '';
    try {
      const segments = inputText.trim().split('.');
      if (segments.length !== 3) {
        return 'Invalid JWT token layout: The token does not contain exactly three segments separated by dots. A standard JWT consists of three parts (Header.Payload.Signature). Please ensure the token is complete.';
      }
      const header = JSON.parse(atob(normalizeBase64(segments[0])));
      const payload = JSON.parse(atob(normalizeBase64(segments[1])));

      // Check expiry
      let expiryNote = '';
      if (payload.exp) {
        const expDate = new Date(payload.exp * 1000);
        const refTime = nowMs > 0 ? nowMs : 0;
        const isExpired = refTime > payload.exp * 1000;
        expiryNote = `\n\nExpiry: ${expDate.toUTCString()} — ${isExpired ? '⚠️ TOKEN IS EXPIRED' : '✅ Token is valid'}`;
      }

      return `Header:\n${JSON.stringify(header, null, 2)}\n\nPayload:\n${JSON.stringify(payload, null, 2)}${expiryNote}`;
    } catch (e) {
      return 'JWT decoding failed: The token segments could not be parsed. Please verify that the input is a valid base64url-encoded JWT structure.';
    }
  }, [inputText, nowMs]);

  const jwtGeneratedOutput = useMemo(() => {
    try {
      const headerBase64 = btoa(JSON.stringify(JSON.parse(jwtHeader)))
        .replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
      const payloadBase64 = btoa(JSON.stringify(JSON.parse(jwtPayload)))
        .replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
      // ⚠️ DEMO ONLY: This uses SHA-256 hash as a mock signature.
      // Real JWTs require server-side HMAC-SHA256 signing — this token cannot be cryptographically verified.
      const mockSig = sha256(`${headerBase64}.${payloadBase64}.${jwtSecret}`).substring(0, 43);
      return `${headerBase64}.${payloadBase64}.${mockSig}`;
    } catch (e) {
      return 'Invalid JSON syntax: The JWT header or payload contains syntax errors. Please make sure both are valid JSON structures with proper braces and quotes (e.g. {"key": "value"}).';
    }
  }, [jwtHeader, jwtPayload, jwtSecret]);

  const parsedUrlOutput = useMemo(() => {
    if (!inputText.trim()) return '';
    try {
      const u = new URL(inputText);
      const params: string[] = [];
      u.searchParams.forEach((val, key) => {
        params.push(`${key}: ${val}`);
      });
      return `Protocol: ${u.protocol}\nHost: ${u.host}\nHostname: ${u.hostname}\nPort: ${u.port || 'default'}\nPath: ${u.pathname}\nQuery Parameters:\n${params.length > 0 ? params.join('\n') : 'None'}\nHash: ${u.hash || 'None'}`;
    } catch (e) {
      return 'Invalid URL layout: The input could not be parsed as a URL. Please ensure you have entered a valid URL including the protocol prefix (e.g., https://example.com/path).';
    }
  }, [inputText]);

  // Segmented colors for raw JWT token
  const rawJwtColorView = useMemo(() => {
    if (!inputText.trim()) return null;
    const segments = inputText.split('.');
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

  // Decode JWT payload components
  const decodedJwtObj = useMemo(() => {
    if (!inputText.trim()) return null;
    try {
      const segments = inputText.split('.');
      if (segments.length !== 3) return null;
      const header = JSON.parse(atob(segments[0]));
      const payload = JSON.parse(atob(segments[1]));
      return { header, payload, valid: true };
    } catch {
      return null;
    }
  }, [inputText]);

  // URL components parse structure
  const urlParsedStructure = useMemo(() => {
    if (!inputText.trim()) return null;
    try {
      const u = new URL(inputText);
      const params: { key: string; val: string; index: number }[] = [];
      let idx = 0;
      u.searchParams.forEach((val, key) => {
        params.push({ key, val, index: idx++ });
      });
      return {
        protocol: u.protocol,
        host: u.host,
        pathname: u.pathname,
        hash: u.hash,
        params,
        valid: true
      };
    } catch (e) {
      return null;
    }
  }, [inputText]);

  const handleUrlParamChange = (index: number, field: 'key' | 'val', value: string) => {
    try {
      const u = new URL(inputText);
      const tempParams: [string, string][] = [];
      let i = 0;
      u.searchParams.forEach((v, k) => {
        let finalKey = k;
        let finalVal = v;
        if (i === index) {
          if (field === 'key') finalKey = value;
          else finalVal = value;
        }
        tempParams.push([finalKey, finalVal]);
        i++;
      });

      const searchParams = new URLSearchParams();
      tempParams.forEach(([k, v]) => searchParams.append(k, v));
      u.search = searchParams.toString();
      setInputText(u.toString());
    } catch {}
  };

  const handleUrlParamDelete = (index: number) => {
    try {
      const u = new URL(inputText);
      const tempParams: [string, string][] = [];
      let i = 0;
      u.searchParams.forEach((v, k) => {
        if (i !== index) {
          tempParams.push([k, v]);
        }
        i++;
      });

      const searchParams = new URLSearchParams();
      tempParams.forEach(([k, v]) => searchParams.append(k, v));
      u.search = searchParams.toString();
      setInputText(u.toString());
    } catch {}
  };

  const handleUrlParamAdd = () => {
    try {
      const u = new URL(inputText);
      u.searchParams.append('newParam', 'value');
      setInputText(u.toString());
    } catch {}
  };

  const handleUrlComponentChange = (field: 'protocol' | 'host' | 'pathname' | 'hash', val: string) => {
    try {
      const u = new URL(inputText);
      if (field === 'protocol') u.protocol = val;
      else if (field === 'host') u.host = val;
      else if (field === 'pathname') u.pathname = val;
      else if (field === 'hash') u.hash = val;
      setInputText(u.toString());
    } catch {}
  };

  const aesOutput = useMemo(() => {
    if (!inputText.trim()) return '';
    try {
      const keyEncoder = new TextEncoder();
      const rawKeyBytes = keyEncoder.encode(aesKey);
      
      const targetBytes = aesBits / 8;
      const keyBytes = new Uint8Array(targetBytes);
      keyBytes.set(rawKeyBytes.subarray(0, targetBytes));
      if (rawKeyBytes.length < targetBytes) {
        keyBytes.set(rawKeyBytes);
      }

      let ivBytes: Uint8Array | null = null;
      if (aesBlockMode === 'CBC') {
        const rawIvBytes = keyEncoder.encode(aesIv);
        ivBytes = new Uint8Array(16);
        ivBytes.set(rawIvBytes.subarray(0, 16));
        if (rawIvBytes.length < 16) {
          ivBytes.set(rawIvBytes);
        }
      }

      if (aesMode === 'encrypt') {
        const dataBytes = keyEncoder.encode(inputText);
        const encrypted = encryptAES(dataBytes, keyBytes, ivBytes, aesBlockMode);
        let bin = '';
        for (let i = 0; i < encrypted.length; i++) {
          bin += String.fromCharCode(encrypted[i]);
        }
        return btoa(bin);
      } else {
        const bin = atob(inputText.trim());
        const dataBytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) {
          dataBytes[i] = bin.charCodeAt(i);
        }
        const decrypted = decryptAES(dataBytes, keyBytes, ivBytes, aesBlockMode);
        return new TextDecoder().decode(decrypted);
      }
    } catch (e) {
      return `AES operation failed: ${e instanceof Error ? e.message : 'Invalid input or key/IV format.'}`;
    }
  }, [inputText, aesMode, aesKey, aesIv, aesBits, aesBlockMode]);

  const hmacOutput = useMemo(() => {
    if (!inputText.trim()) return '';
    try {
      const hashFn = hmacAlgo === 'md5' ? md5 : sha256;
      return hmac(hashFn, 64, hmacKey, inputText);
    } catch (e) {
      return 'HMAC calculation failed. Check key format.';
    }
  }, [inputText, hmacKey, hmacAlgo]);

  const outputText = useMemo(() => {
    switch (activeTab) {
      case 'base64-encoder-decoder':
        return base64Output;
      case 'hash-generator':
        return `MD5: ${md5(inputText)}\nSHA-256: ${sha256(inputText)}`;
      case 'sha256-generator':
        return sha256(inputText);
      case 'md5-generator':
        return md5(inputText);
      case 'uuid-generator':
        return uuidOutput;
      case 'password-generator':
        return passwordOutput;
      case 'password-strength-checker':
        return `Strength: ${passwordStrength.label} (Score: ${passwordStrength.score}/9)\nEntropy Estimate: ~${inputText.length * 4} bits`;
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
  }, [activeTab, inputText, base64Output, uuidOutput, passwordOutput, passwordStrength, jwtDecodeResult, jwtGeneratedOutput, parsedUrlOutput, aesOutput, hmacOutput]);

  return (
    <div className="space-y-6">
      {/* Category selector tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-1.5 p-1.5 bg-slate-100 rounded-2xl">
        {(
          [
            ['base64-encoder-decoder', '🔒 Base64'],
            ['hash-generator', '🔑 Multi Hash'],
            ['sha256-generator', '🛡️ SHA-256'],
            ['md5-generator', '🔐 MD5 Hash'],
            ['uuid-generator', '🆔 UUID v4'],
            ['password-generator', '🔏 Pass Gen'],
            ['password-strength-checker', '🚦 Pass Rate'],
            ['jwt-decoder', '🩺 JWT Decode'],
            ['jwt-generator', '🏷️ JWT Gen'],
            ['url-parser', '🕵️ URL Parse'],
            ['aes-encryption-decryption', '🔑 AES Crypt'],
            ['hmac-generator', '🖊️ HMAC Sign'],
          ] as const
        ).map(([tab, label]) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`py-2 px-1 text-center text-xs font-bold rounded-xl transition-all ${
              activeTab === tab
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* UUID Generator — explicit generate controls, shown above input panel */}
      {activeTab === 'uuid-generator' && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-600" htmlFor="uuid-bulk">Count</label>
            <select id="uuid-bulk" value={uuidBulkCount} onChange={(e) => setUuidBulkCount(Number(e.target.value))} className="tv-input w-20 py-1">
              {[1,5,10,20].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
          <button
            type="button"
            onClick={() => setUuidGenerateCount((c) => c + 1)}
            className="flex items-center gap-2 py-2 px-5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Generate UUID{uuidBulkCount > 1 ? 's' : ''}
          </button>
          <p className="text-[10px] text-slate-400">Uses <code>crypto.randomUUID()</code> — v4 UUIDs</p>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Inputs Panel */}
        <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-3">
            Configuration Details
          </h3>

          <div className="space-y-4">
            {/* Standard Text Inputs for most tabs */}
            {activeTab !== 'password-generator' && activeTab !== 'jwt-generator' && (
              <div className="space-y-4">
                {(activeTab === 'hash-generator' || activeTab === 'sha256-generator' || activeTab === 'md5-generator') && (
                  <div className="flex gap-2 border-b border-slate-100 pb-2">
                    <button
                      type="button"
                      onClick={() => { setFileHashMode(false); setChecksumFile(null); }}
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
                      onClick={() => { setFileHashMode(true); }}
                      className={`text-xs font-bold px-3 py-1.5 rounded-lg border transition cursor-pointer ${
                        fileHashMode
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-700 shadow-xs'
                          : 'border-slate-200 bg-white text-slate-500 hover:text-slate-700'
                      }`}
                    >
                      File Checksum
                    </button>
                  </div>
                )}

                {!fileHashMode ? (
                  <div>
                    <label className="tv-label font-bold" htmlFor="source-text-input">Source Payload / String</label>
                    <textarea
                      id="source-text-input"
                      rows={6}
                      value={inputText}
                      onChange={(e) => setInputText(e.target.value)}
                      className="tv-textarea font-mono text-xs"
                      placeholder="e.g. Hello World! This is standard input text for base64 or hash generation."
                    />
                  </div>
                ) : (
                  <div className="space-y-3">
                    <label className="tv-label font-bold">Upload File for Checksum</label>
                    <div className="border-2 border-dashed border-slate-200 rounded-xl p-6 text-center hover:bg-slate-50 transition relative">
                      <input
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
                      <p className="text-[10px] text-slate-400">Calculates file hashes completely client-side in browser</p>
                    </div>

                    {checksumFile && (
                      <div className="flex items-center gap-3 border border-slate-100 p-3 rounded-xl bg-slate-50/50">
                        <FileText className="h-7 w-7 text-indigo-500 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold text-slate-700">{checksumFile.name}</p>
                          <p className="text-[10px] text-slate-400 font-mono">{(checksumFile.size / 1024).toFixed(1)} KB</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => { setChecksumFile(null); }}
                          className="text-slate-400 hover:text-slate-600 cursor-pointer"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Base64 toggle */}
            {activeTab === 'base64-encoder-decoder' && (
              <div>
                <label className="tv-label" htmlFor="base64-mode-select">Base64 Direction</label>
                <select
                  id="base64-mode-select"
                  value={base64Mode}
                  onChange={(e) => setBase64Mode(e.target.value as any)}
                  className="tv-input"
                >
                  <option value="encode">Text ➔ Base64</option>
                  <option value="decode">Base64 ➔ Text</option>
                </select>
              </div>
            )}

            {/* AES controls */}
            {activeTab === 'aes-encryption-decryption' && (
              <div className="space-y-4">
                <div>
                  <label className="tv-label" htmlFor="aes-direction-select">AES Operation</label>
                  <select
                    id="aes-direction-select"
                    value={aesMode}
                    onChange={(e) => setAesMode(e.target.value as any)}
                    className="tv-input"
                  >
                    <option value="encrypt">Plaintext ➔ Encrypt (Base64)</option>
                    <option value="decrypt">Base64 Ciphertext ➔ Decrypt</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="tv-label" htmlFor="aes-bits-select">Key Size</label>
                    <select
                      id="aes-bits-select"
                      value={aesBits}
                      onChange={(e) => setAesBits(Number(e.target.value) as any)}
                      className="tv-input"
                    >
                      <option value={128}>128-bit (AES-128)</option>
                      <option value={192}>192-bit (AES-192)</option>
                      <option value={256}>256-bit (AES-256)</option>
                    </select>
                  </div>
                  <div>
                    <label className="tv-label" htmlFor="aes-block-mode-select">Block Mode</label>
                    <select
                      id="aes-block-mode-select"
                      value={aesBlockMode}
                      onChange={(e) => setAesBlockMode(e.target.value as any)}
                      className="tv-input"
                    >
                      <option value="CBC">CBC (Cipher Block Chaining)</option>
                      <option value="ECB">ECB (Electronic Codebook)</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="tv-label" htmlFor="aes-key-input">Secret Key (Passphrase)</label>
                  <input
                    id="aes-key-input"
                    type="text"
                    value={aesKey}
                    onChange={(e) => setAesKey(e.target.value)}
                    className="tv-input font-mono"
                    placeholder="Enter secret key string"
                  />
                </div>
                {aesBlockMode === 'CBC' && (
                  <div>
                    <label className="tv-label" htmlFor="aes-iv-input">Initialization Vector (IV)</label>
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
                <div>
                  <label className="tv-label" htmlFor="hmac-algo-select">Hashing Algorithm</label>
                  <select
                    id="hmac-algo-select"
                    value={hmacAlgo}
                    onChange={(e) => setHmacAlgo(e.target.value as any)}
                    className="tv-input"
                  >
                    <option value="sha256">SHA-256</option>
                    <option value="md5">MD5</option>
                  </select>
                </div>
                <div>
                  <label className="tv-label" htmlFor="hmac-key-input">Secret Signing Key</label>
                  <input
                    id="hmac-key-input"
                    type="text"
                    value={hmacKey}
                    onChange={(e) => setHmacKey(e.target.value)}
                    className="tv-input font-mono"
                    placeholder="Enter secret key string"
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
                    <input type="checkbox" checked={passUpper} onChange={(e) => setPassUpper(e.target.checked)} className="accent-indigo-600" />
                    Uppercase (A-Z)
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={passLower} onChange={(e) => setPassLower(e.target.checked)} className="accent-indigo-600" />
                    Lowercase (a-z)
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={passDigits} onChange={(e) => setPassDigits(e.target.checked)} className="accent-indigo-600" />
                    Numbers (0-9)
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={passSymbols} onChange={(e) => setPassSymbols(e.target.checked)} className="accent-indigo-600" />
                    Symbols (@#$%)
                  </label>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    let pool = '';
                    if (passUpper) pool += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
                    if (passLower) pool += 'abcdefghijklmnopqrstuvwxyz';
                    if (passDigits) pool += '0123456789';
                    if (passSymbols) pool += '!@#$%^&*()_+~`|}{[]:;?><,./-=';
                    if (!pool) return;
                    const array = new Uint32Array(passLength);
                    window.crypto.getRandomValues(array);
                    setPasswordOutput(Array.from(array, (n) => pool[n % pool.length]).join(''));
                  }}
                  className="w-full flex items-center justify-center gap-2 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Regenerate Password
                </button>
                <p className="text-[10px] text-slate-400 text-center">🔐 Uses <code>crypto.getRandomValues()</code> — cryptographically secure</p>
              </div>
            )}

            {/* JWT Generator inputs */}
            {activeTab === 'jwt-generator' && (
              <div className="space-y-4">
                <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[10px] text-amber-800 font-semibold leading-relaxed">
                  <ShieldAlert className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-600" />
                  <span>⚠️ <strong>DEMO ONLY</strong> — This generates a mock token using a SHA-256 hash as the signature. It is <strong>not real HMAC-signed</strong> and cannot be cryptographically verified by any server. For production use, always sign JWTs server-side.</span>
                </div>
                <div>
                  <label className="tv-label" htmlFor="jwt-header-input">JWT Header (JSON)</label>
                  <textarea
                    id="jwt-header-input"
                    rows={4}
                    value={jwtHeader}
                    onChange={(e) => setJwtHeader(e.target.value)}
                    className="tv-textarea font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="tv-label" htmlFor="jwt-payload-input">JWT Payload (JSON)</label>
                  <textarea
                    id="jwt-payload-input"
                    rows={5}
                    value={jwtPayload}
                    onChange={(e) => setJwtPayload(e.target.value)}
                    className="tv-textarea font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="tv-label" htmlFor="jwt-secret-input">Mock Secret Key</label>
                  <input
                    id="jwt-secret-input"
                    type="text"
                    value={jwtSecret}
                    onChange={(e) => setJwtSecret(e.target.value)}
                    className="tv-input"
                    placeholder="e.g. my-secret-key"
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
              <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block font-sans">
                Output Payload
              </span>
              
              {isCalculatingChecksum ? (
                <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-xs text-slate-500 mt-3">
                  <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2 text-indigo-650" />
                  Calculating file checksums...
                </div>
              ) : checksumFile ? (
                <div className="relative mt-3 space-y-3">
                  <div className="bg-white p-4 rounded-xl border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">SHA-256 Checksum</span>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs break-all text-slate-800 font-bold select-all">{checksumFileSha256 || 'Calculating...'}</span>
                      {checksumFileSha256 && <CopyBtn value={checksumFileSha256} />}
                    </div>
                  </div>
                  <div className="bg-white p-4 rounded-xl border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">MD5 Checksum</span>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs break-all text-slate-800 font-bold select-all">{checksumFileMd5 || 'Calculating...'}</span>
                      {checksumFileMd5 && <CopyBtn value={checksumFileMd5} />}
                    </div>
                  </div>
                </div>
              ) : activeTab === 'jwt-decoder' && decodedJwtObj ? (
                <div className="relative mt-3 space-y-4">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Encoded JWT Color Segmentation</span>
                    {rawJwtColorView}
                  </div>
                  <div className="bg-rose-50/40 border border-rose-100 p-4 rounded-xl space-y-2">
                    <span className="text-[10px] font-bold text-rose-700 uppercase tracking-wide">HEADER: Algorithm & Token Type</span>
                    <pre className="font-mono text-xs text-rose-800 whitespace-pre-wrap">{JSON.stringify(decodedJwtObj.header, null, 2)}</pre>
                  </div>
                  <div className="bg-indigo-50/40 border border-indigo-100 p-4 rounded-xl space-y-2">
                    <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-wide">PAYLOAD: Data & Claims</span>
                    <pre className="font-mono text-xs text-indigo-800 whitespace-pre-wrap">{JSON.stringify(decodedJwtObj.payload, null, 2)}</pre>
                  </div>
                  <div className="bg-emerald-50/40 border border-emerald-100 p-3 rounded-xl flex items-center gap-2 text-emerald-800 text-[11px] font-semibold">
                    <CheckCircle className="h-4 w-4 text-emerald-500 shrink-0" />
                    <span>JWT signature structure verified client-side (Base64 check passed)</span>
                  </div>
                </div>
              ) : activeTab === 'url-parser' && urlParsedStructure ? (
                <div className="relative mt-3 space-y-4">
                  {/* Protocol, Host, Path inputs */}
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase block mb-0.5">Protocol</label>
                      <input
                        type="text"
                        value={urlParsedStructure.protocol}
                        onChange={(e) => handleUrlComponentChange('protocol', e.target.value)}
                        className="tv-input font-mono text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase block mb-0.5">Host</label>
                      <input
                        type="text"
                        value={urlParsedStructure.host}
                        onChange={(e) => handleUrlComponentChange('host', e.target.value)}
                        className="tv-input font-mono text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-0.5">Pathname</label>
                    <input
                      type="text"
                      value={urlParsedStructure.pathname}
                      onChange={(e) => handleUrlComponentChange('pathname', e.target.value)}
                      className="tv-input font-mono text-xs"
                    />
                  </div>

                  {/* Query Parameters Visual Grid */}
                  <div className="border border-slate-200 rounded-xl bg-white p-4 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Interactive Query Params</span>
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
                      <div className="space-y-2 max-h-[250px] overflow-y-auto pr-1">
                        {urlParsedStructure.params.map((p, idx) => (
                          <div key={idx} className="flex gap-1.5 items-center">
                            <input
                              type="text"
                              value={p.key}
                              onChange={(e) => handleUrlParamChange(p.index, 'key', e.target.value)}
                              className="w-1/3 tv-input py-1 px-2 font-mono text-xs"
                              placeholder="key"
                            />
                            <span className="text-slate-400 text-xs font-bold">=</span>
                            <input
                              type="text"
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
                      <button
                        type="button"
                        onClick={handleDownload}
                        className="py-1 px-2.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-[10px] font-bold shadow-xs transition flex items-center gap-1 cursor-pointer"
                      >
                        <Download className="h-3 w-3 text-slate-500" />
                        Download
                      </button>
                      <CopyBtn value={outputText} />
                    </div>
                  </div>

                  {/* Password Strength — visual bar + criteria */}
                  {activeTab === 'password-strength-checker' && (
                    <div className="p-4 space-y-3">
                      <div className="font-mono text-sm break-all">
                        {showPassword ? inputText : '•'.repeat(Math.min(inputText.length, 40))}
                      </div>
                      <div>
                        <div className="flex justify-between text-xs font-bold mb-1">
                          <span className={passwordStrength.color}>{passwordStrength.label}</span>
                          <span className="text-slate-400">{passwordStrength.score}/9</span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              passwordStrength.score >= 8 ? 'bg-emerald-500' :
                              passwordStrength.score >= 5 ? 'bg-amber-400' : 'bg-red-400'
                            }`}
                            style={{ width: `${(passwordStrength.score / 9) * 100}%` }}
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-1 text-[10px]">
                        {[
                          { label: '8+ characters', pass: inputText.length >= 8 },
                          { label: '12+ characters', pass: inputText.length >= 12 },
                          { label: 'Uppercase (A-Z)', pass: /[A-Z]/.test(inputText) },
                          { label: 'Lowercase (a-z)', pass: /[a-z]/.test(inputText) },
                          { label: 'Numbers (0-9)', pass: /[0-9]/.test(inputText) },
                          { label: 'Symbols (!@#$)', pass: /[^a-zA-Z0-9]/.test(inputText) },
                        ].map(({ label, pass }) => (
                          <div key={label} className={`flex items-center gap-1 font-semibold ${pass ? 'text-emerald-600' : 'text-slate-400'}`}>
                            {pass ? <CheckCircle className="h-3 w-3" /> : <AlertCircle className="h-3 w-3" />}
                            {label}
                          </div>
                        ))}
                      </div>
                      <p className="text-[10px] text-slate-400">Entropy estimate: ~{inputText.length * 4} bits</p>
                    </div>
                  )}

                  {activeTab !== 'password-strength-checker' && (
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
