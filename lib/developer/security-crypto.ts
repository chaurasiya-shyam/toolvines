export type UuidKind = 'v4' | 'v7' | 'ulid' | 'nanoid';
export type UuidCaseFormat = 'lower' | 'upper' | 'compact' | 'urn';
export type DigestFormat = 'hex' | 'HEX' | 'base64' | 'base64url';
export type HmacAlg = 'SHA-256' | 'SHA-512' | 'SHA-384' | 'SHA-1' | 'MD5';

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder('utf-8', { fatal: true });

export function bytesToBase64(bytes: Uint8Array, urlSafe = false): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  const b64 = btoa(bin);
  return urlSafe ? b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '') : b64;
}

export function base64ToBytes(input: string): Uint8Array {
  const trimmed = input.trim().replace(/\s+/g, '');
  const unpadded = trimmed.replace(/-/g, '+').replace(/_/g, '/').replace(/=+$/, '');
  const padLen = (4 - (unpadded.length % 4)) % 4;
  if (padLen === 3) {
    throw new Error('Invalid Base64 length.');
  }
  const normalized = unpadded + '='.repeat(padLen);
  const bin = atob(normalized);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

export function encodeBase64Utf8(str: string, urlSafe = false): string {
  return bytesToBase64(textEncoder.encode(str), urlSafe);
}

export function decodeBase64Utf8(b64: string): string {
  return textDecoder.decode(base64ToBytes(b64));
}

export function utf8StringToLatin1Bytes(str: string): string {
  const bytes = textEncoder.encode(str);
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += String.fromCharCode(bytes[i]);
  }
  return out;
}

export function bytesToFormattedDigest(bytes: Uint8Array, format: DigestFormat): string {
  if (format === 'base64') return bytesToBase64(bytes, false);
  if (format === 'base64url') return bytesToBase64(bytes, true);
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return format === 'HEX' ? hex.toUpperCase() : hex;
}

export function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim().replace(/^0x/i, '');
  const bytes = new Uint8Array(Math.floor(clean.length / 2));
  for (let i = 0; i < bytes.length * 2; i += 2) {
    bytes[i / 2] = parseInt(clean.slice(i, i + 2), 16);
  }
  return bytes;
}

// ─── CSPRNG Generators (UUID v4, v7, ULID, NanoID, Password) ─────────────────

function randomBytes(len: number): Uint8Array {
  const arr = new Uint8Array(len);
  globalThis.crypto.getRandomValues(arr);
  return arr;
}

function randomIntBelow(max: number): number {
  if (max <= 1) return 0;
  const limit = Math.floor(0x100000000 / max) * max;
  const buf = new Uint32Array(1);
  while (true) {
    globalThis.crypto.getRandomValues(buf);
    if (buf[0] < limit) return buf[0] % max;
  }
}

export function generateUuidV4(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  const b = randomBytes(16);
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const hex = Array.from(b, (v) => v.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function generateUuidV7(timestampMs = Date.now()): string {
  const b = randomBytes(16);
  const ts = BigInt(Math.max(0, Math.floor(timestampMs)));
  b[0] = Number((ts >> BigInt(40)) & BigInt(0xff));
  b[1] = Number((ts >> BigInt(32)) & BigInt(0xff));
  b[2] = Number((ts >> BigInt(24)) & BigInt(0xff));
  b[3] = Number((ts >> BigInt(16)) & BigInt(0xff));
  b[4] = Number((ts >> BigInt(8)) & BigInt(0xff));
  b[5] = Number(ts & BigInt(0xff));
  b[6] = (b[6] & 0x0f) | 0x70; // version 7
  b[8] = (b[8] & 0x3f) | 0x80; // variant RFC 4122
  const hex = Array.from(b, (v) => v.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

export function generateUlid(timestampMs = Date.now()): string {
  let ts = Math.max(0, Math.floor(timestampMs));
  let timePart = '';
  for (let i = 0; i < 10; i++) {
    timePart = CROCKFORD[ts % 32] + timePart;
    ts = Math.floor(ts / 32);
  }
  const rnd = randomBytes(16);
  let randPart = '';
  for (let i = 0; i < 16; i++) {
    randPart += CROCKFORD[rnd[i] % 32];
  }
  return timePart + randPart;
}

const NANOID_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-';

export function generateNanoId(size = 21): string {
  let id = '';
  for (let i = 0; i < size; i++) {
    id += NANOID_ALPHABET[randomIntBelow(NANOID_ALPHABET.length)];
  }
  return id;
}

export function generateIdBatch(params: {
  kind: UuidKind;
  count: number;
  format: UuidCaseFormat;
}): string[] {
  const safeCount = Math.max(1, Math.min(500, Math.round(params.count)));
  const out: string[] = [];
  for (let i = 0; i < safeCount; i++) {
    let raw =
      params.kind === 'v7'
        ? generateUuidV7()
        : params.kind === 'ulid'
          ? generateUlid()
          : params.kind === 'nanoid'
            ? generateNanoId()
            : generateUuidV4();

    if (params.kind === 'v4' || params.kind === 'v7') {
      if (params.format === 'compact') raw = raw.replace(/-/g, '');
      else if (params.format === 'upper') raw = raw.toUpperCase();
      else if (params.format === 'urn') raw = `urn:uuid:${raw}`;
    } else if (params.format === 'lower' && params.kind === 'ulid') {
      raw = raw.toLowerCase();
    }
    out.push(raw);
  }
  return out;
}

export function generateSecurePassword(params: {
  length: number;
  upper: boolean;
  lower: boolean;
  digits: boolean;
  symbols: boolean;
  excludeAmbiguous: boolean;
}): { password: string; entropyBits: number; error?: string } {
  const cleanSet = (chars: string) =>
    params.excludeAmbiguous ? chars.replace(/[O0Il1|]/g, '') : chars;

  const groups: string[] = [];
  if (params.upper) groups.push(cleanSet('ABCDEFGHIJKLMNOPQRSTUVWXYZ'));
  if (params.lower) groups.push(cleanSet('abcdefghijklmnopqrstuvwxyz'));
  if (params.digits) groups.push(cleanSet('0123456789'));
  if (params.symbols) groups.push('!@#$%^&*()-_=+[]{}.,:?/');

  const nonEmptyGroups = groups.filter((g) => g.length > 0);
  const pool = nonEmptyGroups.join('');
  if (!pool) {
    return {
      password: '',
      entropyBits: 0,
      error: 'Select at least one character set.',
    };
  }

  const len = Math.max(4, Math.min(128, Math.round(params.length)));
  const chars: string[] = [];

  // Guarantee at least one char from each active character set
  for (const grp of nonEmptyGroups) {
    if (chars.length < len) {
      chars.push(grp[randomIntBelow(grp.length)]);
    }
  }
  while (chars.length < len) {
    chars.push(pool[randomIntBelow(pool.length)]);
  }

  // Fisher-Yates unbiased CSPRNG shuffle
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomIntBelow(i + 1);
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }

  const entropyBits = Math.round(len * Math.log2(pool.length));
  return { password: chars.join(''), entropyBits };
}

// ─── Password Strength Analyzer (Pattern, Leet, Sequence & Pool Entropy) ────

export interface PasswordAnalysis {
  score: number; // 0..100
  label: 'Very Weak' | 'Weak' | 'Fair' | 'Strong' | 'Very Strong';
  effectiveBits: number;
  crackEstimate: string;
  warnings: string[];
  checks: {
    len8: boolean;
    len12: boolean;
    upper: boolean;
    lower: boolean;
    digits: boolean;
    symbols: boolean;
  };
}

const KEYBOARD_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm', '1234567890'];
const COMMON_ROOT_WORDS = [
  'password',
  'passw0rd',
  'admin',
  'welcome',
  'letmein',
  'qwerty',
  'dragon',
  'football',
  'iloveyou',
  'monkey',
  'secret',
  'toolvines',
];

function unleetNormalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/@/g, 'a')
    .replace(/4/g, 'a')
    .replace(/0/g, 'o')
    .replace(/3/g, 'e')
    .replace(/\$/g, 's')
    .replace(/5/g, 's')
    .replace(/1/g, 'i')
    .replace(/!/g, 'i')
    .replace(/7/g, 't');
}

function hasSequentialRun(s: string, minRun = 3): boolean {
  const lower = s.toLowerCase();
  for (const row of KEYBOARD_ROWS) {
    for (let i = 0; i <= row.length - minRun; i++) {
      const sub = row.slice(i, i + minRun);
      const rev = sub.split('').reverse().join('');
      if (lower.includes(sub) || lower.includes(rev)) return true;
    }
  }
  let asc = 1;
  let desc = 1;
  for (let i = 1; i < lower.length; i++) {
    const diff = lower.charCodeAt(i) - lower.charCodeAt(i - 1);
    asc = diff === 1 ? asc + 1 : 1;
    desc = diff === -1 ? desc + 1 : 1;
    if (asc >= minRun || desc >= minRun) return true;
  }
  return false;
}

function formatDurationSeconds(sec: number): string {
  if (sec < 1) return 'Instant (< 1 second)';
  if (sec < 60) return `${Math.round(sec)} seconds`;
  const min = sec / 60;
  if (min < 60) return `${Math.round(min)} minutes`;
  const hr = min / 60;
  if (hr < 24) return `${Math.round(hr)} hours`;
  const days = hr / 24;
  if (days < 365) return `${Math.round(days)} days`;
  const yrs = days / 365;
  if (yrs < 1e6) return `${Math.round(yrs).toLocaleString('en-US')} years`;
  if (yrs < 1e9) return `${(yrs / 1e6).toFixed(1)}M years`;
  return 'Centuries (1B+ years)';
}

export function evaluatePasswordStrength(password: string): PasswordAnalysis {
  const checks = {
    len8: password.length >= 8,
    len12: password.length >= 12,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    digits: /[0-9]/.test(password),
    symbols: /[^a-zA-Z0-9\s]/.test(password),
  };

  if (!password) {
    return {
      score: 0,
      label: 'Very Weak',
      effectiveBits: 0,
      crackEstimate: 'N/A',
      warnings: [],
      checks,
    };
  }

  let pool = 0;
  if (checks.lower) pool += 26;
  if (checks.upper) pool += 26;
  if (checks.digits) pool += 10;
  if (checks.symbols) pool += 32;
  if (/[^\x00-\x7F]/.test(password)) pool += 64;
  if (pool === 0) pool = 10;

  const rawBits = password.length * Math.log2(pool);
  const warnings: string[] = [];
  let penaltyBits = 0;

  const unleeted = unleetNormalize(password);
  const matchedWord = COMMON_ROOT_WORDS.find((w) => unleeted.includes(w));
  if (matchedWord) {
    penaltyBits += 28;
    warnings.push(`Contains predictable word or leetspeak variant ("${matchedWord}").`);
  }

  // One word plus a few digits or symbols ("Tr0ub4dor&3") is the first shape crackers try.
  const letters = unleeted.replace(/[^a-z]/g, '');
  const vowelShare = (letters.match(/[aeiou]/g) || []).length / Math.max(1, letters.length);
  const singleWordShape = /^[A-Z]?[a-z0-9@$!]{4,12}[^A-Za-z0-9]{0,3}\d{0,4}[^A-Za-z0-9]{0,2}$/.test(password);
  if (!matchedWord && singleWordShape && /^[a-z]{5}/.test(unleeted) && vowelShare >= 0.25 && vowelShare <= 0.6) {
    penaltyBits += 28;
    warnings.push('Looks like one word with a few swapped or added characters. Use several unrelated words instead.');
  }

  if (/(.)\1{2,}/.test(password)) {
    penaltyBits += 14;
    warnings.push('Repeated consecutive characters lower entropy.');
  }

  if (hasSequentialRun(password, 3)) {
    penaltyBits += 14;
    warnings.push('Contains sequential keyboard or alphanumeric pattern (e.g. 123, abc, qwerty).');
  }

  if (/^(?:19|20)\d{2}/.test(password) || /(?:19|20)\d{2}$/.test(password)) {
    penaltyBits += 10;
    warnings.push('Predictable calendar year suffix/prefix detected.');
  }

  if (password.length < 10) {
    warnings.push('Use 12+ characters (or 4+ random words) for strong resistance.');
  }

  const effectiveBits = Math.max(4, Math.round(rawBits - penaltyBits));
  // 10^10 guesses/sec modern fast-hash GPU cluster
  const combinations = Math.pow(2, Math.min(effectiveBits, 100));
  const secondsToCrack = combinations / 1e10;

  let label: PasswordAnalysis['label'] = 'Very Weak';
  let score = Math.min(100, Math.round((effectiveBits / 85) * 100));

  if (matchedWord && effectiveBits < 45) {
    score = Math.min(score, 35);
  }

  if (score >= 85) label = 'Very Strong';
  else if (score >= 65) label = 'Strong';
  else if (score >= 42) label = 'Fair';
  else if (score >= 22) label = 'Weak';

  return {
    score,
    label,
    effectiveBits,
    crackEstimate: formatDurationSeconds(secondsToCrack),
    warnings,
    checks,
  };
}

// ─── Web Crypto HMAC, SHA Digests, JWT & AES-GCM ─────────────────────────────

export async function digestWebCrypto(
  alg: 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512',
  data: Uint8Array
): Promise<Uint8Array> {
  const buf = await globalThis.crypto.subtle.digest(alg, new Uint8Array(data));
  return new Uint8Array(buf);
}

export async function signHmacWebCrypto(
  alg: 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512',
  keyStr: string,
  messageStr: string
): Promise<Uint8Array> {
  const key = await globalThis.crypto.subtle.importKey(
    'raw',
    textEncoder.encode(keyStr),
    { name: 'HMAC', hash: alg },
    false,
    ['sign']
  );
  const sig = await globalThis.crypto.subtle.sign('HMAC', key, textEncoder.encode(messageStr));
  return new Uint8Array(sig);
}

export async function signJwtHsAsync(
  headerJson: string,
  payloadJson: string,
  secret: string,
  alg: 'HS256' | 'HS384' | 'HS512' = 'HS256'
): Promise<{ ok: true; token: string } | { ok: false; error: string }> {
  let headerObj: Record<string, unknown>;
  let payloadObj: unknown;
  try {
    headerObj = JSON.parse(headerJson);
    payloadObj = JSON.parse(payloadJson);
  } catch {
    return {
      ok: false,
      error: 'JWT Header or Payload contains invalid JSON syntax.',
    };
  }

  if (!secret) {
    return { ok: false, error: 'Enter a secret key to sign the token.' };
  }

  const finalHeader = { ...headerObj, alg, typ: headerObj.typ || 'JWT' };
  const hPart = encodeBase64Utf8(JSON.stringify(finalHeader), true);
  const pPart = encodeBase64Utf8(JSON.stringify(payloadObj), true);
  const signingInput = `${hPart}.${pPart}`;

  const hashAlg =
    alg === 'HS512' ? 'SHA-512' : alg === 'HS384' ? 'SHA-384' : 'SHA-256';
  const sigBytes = await signHmacWebCrypto(hashAlg, secret || '', signingInput);
  const sPart = bytesToBase64(sigBytes, true);

  return { ok: true, token: `${signingInput}.${sPart}` };
}

export interface JwtVerificationReport {
  validLayout: boolean;
  header?: Record<string, unknown>;
  payload?: Record<string, unknown>;
  signatureStatus: 'verified' | 'invalid' | 'unverified';
  signatureDetail: string;
  expiryStatus: 'none' | 'active' | 'expired' | 'not_yet_valid';
  expiryDetail?: string;
  error?: string;
}

async function verifyWithPublicKey(
  alg: string,
  keyText: string,
  kid: unknown,
  signingInput: string,
  signature: Uint8Array,
): Promise<boolean> {
  const hash = `SHA-${alg.slice(2)}`;
  const curve = { ES256: 'P-256', ES384: 'P-384', ES512: 'P-521' }[alg];
  const algorithm = curve
    ? { name: 'ECDSA', namedCurve: curve }
    : { name: alg.startsWith('PS') ? 'RSA-PSS' : 'RSASSA-PKCS1-v1_5', hash };
  const { subtle } = globalThis.crypto;
  let key: CryptoKey;
  const text = keyText.trim();
  if (text.startsWith('{')) {
    const parsed = JSON.parse(text) as JsonWebKey & { keys?: (JsonWebKey & { kid?: string })[] };
    const found = parsed.keys ? (parsed.keys.find((k) => k.kid === kid) ?? parsed.keys[0]) : parsed;
    // Only the public parts, without usage hints that would make the browser refuse the key.
    const { kty, n, e, crv, x, y } = found;
    key = await subtle.importKey('jwk', JSON.parse(JSON.stringify({ kty, n, e, crv, x, y })), algorithm, false, ['verify']);
  } else {
    if (!text.includes('BEGIN PUBLIC KEY')) throw new Error('Not a public key');
    const der = base64ToBytes(text.replace(/-----[^-]+-----/g, '').replace(/\s+/g, ''));
    key = await subtle.importKey('spki', new Uint8Array(der), algorithm, false, ['verify']);
  }
  const how = curve
    ? { name: 'ECDSA', hash }
    : alg.startsWith('PS')
      ? { name: 'RSA-PSS', saltLength: Number(alg.slice(2)) / 8 }
      : { name: 'RSASSA-PKCS1-v1_5' };
  return subtle.verify(how, key, new Uint8Array(signature), textEncoder.encode(signingInput));
}

export async function decodeAndVerifyJwtAsync(
  token: string,
  secret: string
): Promise<JwtVerificationReport> {
  const segments = token.trim().split('.');
  if (segments.length !== 3 || !segments[0] || !segments[1]) {
    return {
      validLayout: false,
      signatureStatus: 'unverified',
      signatureDetail: 'Expected Header.Payload.Signature (3 dot-separated segments).',
      expiryStatus: 'none',
      error: 'JWT must have 3 dot-separated segments.',
    };
  }

  try {
    const header = JSON.parse(decodeBase64Utf8(segments[0])) as Record<string, unknown>;
    const payload = JSON.parse(decodeBase64Utf8(segments[1])) as Record<string, unknown>;

    const nowSec = Math.floor(Date.now() / 1000);
    let expiryStatus: JwtVerificationReport['expiryStatus'] = 'none';
    let expiryDetail: string | undefined;

    if (typeof payload.exp === 'number') {
      const expDate = new Date(payload.exp * 1000);
      if (nowSec > payload.exp) {
        expiryStatus = 'expired';
        expiryDetail = `Expired on ${expDate.toUTCString()}`;
      } else {
        expiryStatus = 'active';
        expiryDetail = `Valid until ${expDate.toUTCString()}`;
      }
    } else if (typeof payload.nbf === 'number' && nowSec < payload.nbf) {
      expiryStatus = 'not_yet_valid';
      expiryDetail = `Not valid before ${new Date(payload.nbf * 1000).toUTCString()}`;
    }

    const alg = String(header.alg || '').toUpperCase();
    const hmacMap: Record<string, 'SHA-256' | 'SHA-384' | 'SHA-512'> = {
      HS256: 'SHA-256',
      HS384: 'SHA-384',
      HS512: 'SHA-512',
    };

    let signatureStatus: JwtVerificationReport['signatureStatus'] = 'unverified';
    let signatureDetail = `Signature not checked yet. Enter the secret to check it (${alg || 'unknown algorithm'}).`;

    if (/^(RS|PS|ES)(256|384|512)$/.test(alg)) {
      signatureDetail = `This token is signed with a private key (${alg}). Paste the public key (PEM, JWK or JWKS) to check it.`;
      if (secret.trim()) {
        try {
          const valid = await verifyWithPublicKey(alg, secret, header.kid, `${segments[0]}.${segments[1]}`, base64ToBytes(segments[2]));
          signatureStatus = valid ? 'verified' : 'invalid';
          signatureDetail = valid
            ? `The signature is valid (${alg}).`
            : 'The signature does not match this public key, or the token was changed.';
        } catch {
          signatureDetail = `This public key could not be read. Paste a PEM that starts with BEGIN PUBLIC KEY, or a JWK or JWKS, for ${alg}.`;
        }
      }
    } else if (hmacMap[alg] && secret !== '') {
      const signingInput = `${segments[0]}.${segments[1]}`;
      const sigBytes = base64ToBytes(segments[2]);
      const key = await globalThis.crypto.subtle.importKey(
        'raw',
        textEncoder.encode(secret),
        { name: 'HMAC', hash: hmacMap[alg] },
        false,
        ['verify']
      );
      const valid = await globalThis.crypto.subtle.verify(
        'HMAC',
        key,
        new Uint8Array(sigBytes),
        textEncoder.encode(signingInput)
      );
      signatureStatus = valid ? 'verified' : 'invalid';
      signatureDetail = valid
        ? `The signature is valid (${alg}).`
        : 'The signature does not match. The secret is wrong or the token was changed.';
    } else if (alg && !hmacMap[alg]) {
      signatureDetail = alg === 'NONE' ? 'This token is not signed. Never trust it.' : `Signatures made with ${alg} cannot be checked here.`;
    }

    return {
      validLayout: true,
      header,
      payload,
      signatureStatus,
      signatureDetail,
      expiryStatus,
      expiryDetail,
    };
  } catch (err) {
    return {
      validLayout: false,
      signatureStatus: 'unverified',
      signatureDetail: 'Malformed base64url or JSON payload.',
      expiryStatus: 'none',
      error: err instanceof Error ? err.message : 'Unable to parse JWT segments.',
    };
  }
}

export async function aesGcmEncrypt(plaintext: string, passphrase: string): Promise<string> {
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const keyMat = await globalThis.crypto.subtle.importKey(
    'raw',
    textEncoder.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  const aesKey = await globalThis.crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: new Uint8Array(salt), iterations: 100000, hash: 'SHA-256' },
    keyMat,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt']
  );
  const cipherBuf = await globalThis.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: new Uint8Array(iv) },
    aesKey,
    textEncoder.encode(plaintext)
  );
  const cipherBytes = new Uint8Array(cipherBuf);
  const packed = new Uint8Array(salt.length + iv.length + cipherBytes.length);
  packed.set(salt, 0);
  packed.set(iv, salt.length);
  packed.set(cipherBytes, salt.length + iv.length);
  return bytesToBase64(packed, false);
}

export async function aesGcmDecrypt(packedB64: string, passphrase: string): Promise<string> {
  const packed = base64ToBytes(packedB64);
  if (packed.length < 29) {
    throw new Error('AES-GCM ciphertext is too short (expected 16B salt + 12B IV + tag).');
  }
  const salt = packed.slice(0, 16);
  const iv = packed.slice(16, 28);
  const ciphertext = packed.slice(28);
  const keyMat = await globalThis.crypto.subtle.importKey(
    'raw',
    textEncoder.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  const aesKey = await globalThis.crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
    keyMat,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );
  const plainBuf = await globalThis.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    aesKey,
    ciphertext
  );
  return textDecoder.decode(new Uint8Array(plainBuf));
}
