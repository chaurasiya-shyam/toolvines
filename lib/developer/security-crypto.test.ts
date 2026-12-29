import { describe, it, expect } from 'vitest';
import { encryptAES, decryptAES } from '@/lib/aes';
import {
  aesGcmDecrypt,
  aesGcmEncrypt,
  bytesToFormattedDigest,
  decodeAndVerifyJwtAsync,
  decodeBase64Utf8,
  digestWebCrypto,
  encodeBase64Utf8,
  evaluatePasswordStrength,
  generateIdBatch,
  generateSecurePassword,
  signHmacWebCrypto,
  signJwtHsAsync,
  utf8StringToLatin1Bytes,
} from '@/lib/developer/security-crypto';

describe('security-crypto and aes helpers', () => {
  it('encodes and decodes UTF-8 strings including emoji in Base64 & Base64URL', () => {
    const sample = 'Hello 世界 🚀 café!';
    const b64 = encodeBase64Utf8(sample, false);
    expect(decodeBase64Utf8(b64)).toBe(sample);

    const b64url = encodeBase64Utf8(sample, true);
    expect(b64url).not.toMatch(/[+/=]/);
    expect(decodeBase64Utf8(b64url)).toBe(sample);
  });

  it('converts UTF-8 strings cleanly to Latin-1 byte strings for legacy hash implementations', () => {
    const latin = utf8StringToLatin1Bytes('€');
    expect(latin.length).toBe(3); // E2 82 AC
    expect(latin.charCodeAt(0)).toBe(0xe2);
    expect(latin.charCodeAt(1)).toBe(0x82);
    expect(latin.charCodeAt(2)).toBe(0xac);
  });

  it('generates formatted UUID v4, v7, ULID, and NanoID batches without collisions', () => {
    const v4s = generateIdBatch({ kind: 'v4', count: 5, format: 'lower' });
    expect(v4s).toHaveLength(5);
    expect(new Set(v4s).size).toBe(5);
    expect(v4s[0]).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);

    const v7s = generateIdBatch({ kind: 'v7', count: 3, format: 'upper' });
    expect(v7s[0]).toMatch(/^[0-9A-F]{8}-[0-9A-F]{4}-7[0-9A-F]{3}-[89AB][0-9A-F]{3}-[0-9A-F]{12}$/);

    const compact = generateIdBatch({ kind: 'v4', count: 1, format: 'compact' });
    expect(compact[0]).toMatch(/^[0-9a-f]{32}$/);

    const urn = generateIdBatch({ kind: 'v4', count: 1, format: 'urn' });
    expect(urn[0]).toMatch(/^urn:uuid:[0-9a-f-]{36}$/);

    const ulids = generateIdBatch({ kind: 'ulid', count: 3, format: 'upper' });
    expect(ulids[0]).toMatch(/^[0-9A-HJKMNP-TV-Z]{26}$/);

    const nanos = generateIdBatch({ kind: 'nanoid', count: 2, format: 'lower' });
    expect(nanos[0]).toHaveLength(21);
  });

  it('generates passwords guaranteeing active sets and excluding ambiguous chars', () => {
    const res = generateSecurePassword({
      length: 20,
      upper: true,
      lower: true,
      digits: true,
      symbols: true,
      excludeAmbiguous: true,
    });
    expect(res.error).toBeUndefined();
    expect(res.password).toHaveLength(20);
    expect(res.password).not.toMatch(/[O0Il1|]/);
    expect(res.password).toMatch(/[A-Z]/);
    expect(res.password).toMatch(/[a-z]/);
    expect(res.password).toMatch(/[0-9]/);
    expect(res.entropyBits).toBeGreaterThan(100);

    const empty = generateSecurePassword({
      length: 12,
      upper: false,
      lower: false,
      digits: false,
      symbols: false,
      excludeAmbiguous: false,
    });
    expect(empty.error).toBeTruthy();
  });

  it('penalizes common leet passwords and keyboard walks while scoring passphrases high', () => {
    const leet = evaluatePasswordStrength('P@$$w0rd123!');
    expect(leet.label).not.toBe('Very Strong');
    expect(leet.warnings.some((w) => /dictionary|sequential|repeated/i.test(w))).toBe(true);

    const strong = evaluatePasswordStrength('tR9#kL2$vP7!mQ4@nX8&');
    expect(strong.score).toBeGreaterThanOrEqual(80);
    expect(strong.label).toBe('Very Strong');
  });

  it('computes Web Crypto digests and HMAC vectors accurately', async () => {
    const data = new TextEncoder().encode('abc');
    const sha256 = bytesToFormattedDigest(await digestWebCrypto('SHA-256', data), 'hex');
    expect(sha256).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');

    // RFC 4231 Test Case 2 ("Jefe" / "what do ya want for nothing?")
    const sig = await signHmacWebCrypto('SHA-256', 'Jefe', 'what do ya want for nothing?');
    expect(bytesToFormattedDigest(sig, 'hex')).toBe(
      '5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843'
    );
  });

  it('signs and verifies JWT HS256/HS512 tokens via Web Crypto', async () => {
    const signed = await signJwtHsAsync(
      JSON.stringify({ alg: 'HS256', typ: 'JWT' }),
      JSON.stringify({ sub: '42', name: 'Ada Lovelace', exp: Math.floor(Date.now() / 1000) + 3600 }),
      'super-secret',
      'HS256'
    );
    expect(signed.ok).toBe(true);
    if (!signed.ok) return;

    const validReport = await decodeAndVerifyJwtAsync(signed.token, 'super-secret');
    expect(validReport.validLayout).toBe(true);
    expect(validReport.signatureStatus).toBe('verified');
    expect(validReport.expiryStatus).toBe('active');
    expect(validReport.payload?.name).toBe('Ada Lovelace');

    const badSecretReport = await decodeAndVerifyJwtAsync(signed.token, 'wrong-secret');
    expect(badSecretReport.signatureStatus).toBe('invalid');
  });

  it('throws on tampered AES-CBC padding and supports AES-256-GCM round-trip', async () => {
    const key = new TextEncoder().encode('1234567890123456');
    const iv = new TextEncoder().encode('abcdef1234567890');
    const cipher = encryptAES(new TextEncoder().encode('Hello AES'), key, iv, 'CBC');
    expect(new TextDecoder().decode(decryptAES(cipher, key, iv, 'CBC'))).toBe('Hello AES');

    const badKey = new TextEncoder().encode('wrongkeywrongkey');
    expect(() => decryptAES(cipher, badKey, iv, 'CBC')).toThrow(/padding/i);

    const gcmCipher = await aesGcmEncrypt('Top Secret 🔒', 'my-passphrase');
    expect(await aesGcmDecrypt(gcmCipher, 'my-passphrase')).toBe('Top Secret 🔒');
    await expect(aesGcmDecrypt(gcmCipher, 'wrong-passphrase')).rejects.toThrow();
  });

  it('checks RS256 and ES256 tokens with a PEM, JWK or JWKS public key', async () => {
    const { subtle } = globalThis.crypto;
    const cases = [
      { alg: 'RS256', make: { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, sign: { name: 'RSASSA-PKCS1-v1_5' } },
      { alg: 'ES256', make: { name: 'ECDSA', namedCurve: 'P-256' }, sign: { name: 'ECDSA', hash: 'SHA-256' } },
    ];
    for (const { alg, make, sign } of cases) {
      const pair = (await subtle.generateKey(make, true, ['sign', 'verify'])) as CryptoKeyPair;
      const input = `${encodeBase64Utf8(JSON.stringify({ alg, kid: 'b' }), true)}.${encodeBase64Utf8('{"sub":"1"}', true)}`;
      const signature = Buffer.from(await subtle.sign(sign, pair.privateKey, new TextEncoder().encode(input))).toString('base64url');
      const pem = `-----BEGIN PUBLIC KEY-----\n${Buffer.from(await subtle.exportKey('spki', pair.publicKey)).toString('base64')}\n-----END PUBLIC KEY-----`;
      const jwk = { ...(await subtle.exportKey('jwk', pair.publicKey)), kid: 'b', use: 'sig' };
      for (const key of [pem, JSON.stringify(jwk), JSON.stringify({ keys: [jwk] })]) {
        expect((await decodeAndVerifyJwtAsync(`${input}.${signature}`, key)).signatureStatus).toBe('verified');
      }
      const changed = `${input.split('.')[0]}.${encodeBase64Utf8('{"sub":"2"}', true)}.${signature}`;
      expect((await decodeAndVerifyJwtAsync(changed, pem)).signatureStatus).toBe('invalid');
      expect((await decodeAndVerifyJwtAsync(`${input}.${signature}`, 'nonsense')).signatureStatus).toBe('unverified');
    }
  });
});
