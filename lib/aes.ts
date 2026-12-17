// Pure JS AES-128/192/256 ECB/CBC Implementation with PKCS7 Padding
const SBOX = new Uint8Array([
  0x63, 0x7c, 0x77, 0x7b, 0xf2, 0x6b, 0x6f, 0xc5, 0x30, 0x01, 0x67, 0x2b, 0xfe, 0xd7, 0xab, 0x76,
  0xca, 0x82, 0xc9, 0x7d, 0xfa, 0x59, 0x47, 0xf0, 0xad, 0xd4, 0xa2, 0xaf, 0x9c, 0xa4, 0x72, 0xc0,
  0xb7, 0xfd, 0x93, 0x26, 0x36, 0x3f, 0xf7, 0xcc, 0x34, 0xa5, 0xe5, 0xf1, 0x71, 0xd8, 0x31, 0x15,
  0x04, 0xc7, 0x23, 0xc3, 0x18, 0x96, 0x05, 0x9a, 0x07, 0x12, 0x80, 0xe2, 0xeb, 0x27, 0xb2, 0x75,
  0x09, 0x83, 0x2c, 0x1a, 0x1b, 0x6e, 0x5a, 0xa0, 0x52, 0x3b, 0xd6, 0xb3, 0x29, 0xe3, 0x2f, 0x84,
  0x53, 0xd1, 0x00, 0xed, 0x20, 0xfc, 0xb1, 0x5b, 0x6a, 0xcb, 0xbe, 0x39, 0x4a, 0x4c, 0x58, 0xcf,
  0xd0, 0xef, 0xaa, 0xfb, 0x43, 0x4d, 0x33, 0x85, 0x45, 0xf9, 0x02, 0x7f, 0x50, 0x3c, 0x9f, 0xa8,
  0x51, 0xa3, 0x40, 0x8f, 0x92, 0x9d, 0x38, 0xf5, 0xbc, 0xb6, 0xda, 0x21, 0x10, 0xff, 0xf3, 0xd2,
  0xcd, 0x0c, 0x13, 0xec, 0x5f, 0x97, 0x44, 0x17, 0xc4, 0xa7, 0x7e, 0x3d, 0x64, 0x5d, 0x19, 0x73,
  0x60, 0x81, 0x4f, 0xdc, 0x22, 0x2a, 0x90, 0x88, 0x46, 0xee, 0xb8, 0x14, 0xde, 0x5e, 0x0b, 0xdb,
  0xe0, 0x32, 0x3a, 0x0a, 0x49, 0x06, 0x24, 0x5c, 0xc2, 0xd3, 0xac, 0x62, 0x91, 0x95, 0xe4, 0x79,
  0xe7, 0xc8, 0x37, 0x6d, 0x8d, 0xd5, 0x4e, 0xa9, 0x6c, 0x56, 0xf4, 0xea, 0x65, 0x7a, 0xae, 0x08,
  0xba, 0x78, 0x25, 0x2e, 0x1c, 0xa6, 0xb4, 0xc6, 0xe8, 0xdd, 0x74, 0x1f, 0x4b, 0xbd, 0x8b, 0x8a,
  0x70, 0x3e, 0xb5, 0x66, 0x48, 0x03, 0xf6, 0x0e, 0x61, 0x35, 0x57, 0xb9, 0x86, 0xc1, 0x1d, 0x9e,
  0xe1, 0xf8, 0x98, 0x11, 0x69, 0xd9, 0x8e, 0x94, 0x9b, 0x1e, 0x87, 0xe9, 0xce, 0x55, 0x28, 0xdf,
  0x8c, 0xa1, 0x89, 0x0d, 0xbf, 0xe6, 0x42, 0x68, 0x41, 0x99, 0x2d, 0x0f, 0xb0, 0x54, 0xbb, 0x16
]);

const INV_SBOX = new Uint8Array(256);
for (let i = 0; i < 256; i++) INV_SBOX[SBOX[i]] = i;

const RCON = new Uint32Array([
  0x00000000, 0x01000000, 0x02000000, 0x04000000, 0x08000000, 0x10000000, 0x20000000, 0x40000000,
  0x80000000, 0x1b000000, 0x36000000
]);

function subWord(w: number): number {
  return (SBOX[(w >> 24) & 0xff] << 24) |
         (SBOX[(w >> 16) & 0xff] << 16) |
         (SBOX[(w >> 8) & 0xff] << 8) |
         SBOX[w & 0xff];
}

function rotWord(w: number): number {
  return (w << 8) | (w >>> 24);
}

function expandKey(keyBytes: Uint8Array): Uint32Array {
  const keyLen = keyBytes.length;
  const Nk = keyLen / 4;
  const Nr = Nk + 6;
  const w = new Uint32Array(4 * (Nr + 1));

  for (let i = 0; i < Nk; i++) {
    w[i] = (keyBytes[4*i] << 24) | (keyBytes[4*i+1] << 16) | (keyBytes[4*i+2] << 8) | keyBytes[4*i+3];
  }

  for (let i = Nk; i < w.length; i++) {
    let temp = w[i - 1];
    if (i % Nk === 0) {
      temp = subWord(rotWord(temp)) ^ RCON[i / Nk];
    } else if (Nk > 6 && i % Nk === 4) {
      temp = subWord(temp);
    }
    w[i] = w[i - Nk] ^ temp;
  }

  return w;
}

function mul(a: number, b: number): number {
  let p = 0;
  let currentA = a;
  let currentB = b;
  for (let i = 0; i < 8; i++) {
    if (currentB & 1) p ^= currentA;
    const hi = currentA & 0x80;
    currentA <<= 1;
    if (hi) currentA ^= 0x1b;
    currentB >>>= 1;
  }
  return p & 0xff;
}

function addRoundKey(state: Uint8Array, roundKey: Uint32Array) {
  for (let i = 0; i < 16; i += 4) {
    const rk = roundKey[i / 4];
    state[i] ^= (rk >> 24) & 0xff;
    state[i+1] ^= (rk >> 16) & 0xff;
    state[i+2] ^= (rk >> 8) & 0xff;
    state[i+3] ^= rk & 0xff;
  }
}

function encryptBlock(block: Uint8Array, expandedKey: Uint32Array, Nr: number): Uint8Array {
  const state = new Uint8Array(block);

  addRoundKey(state, expandedKey.subarray(0, 4));

  for (let round = 1; round < Nr; round++) {
    // SubBytes
    for (let i = 0; i < 16; i++) state[i] = SBOX[state[i]];

    // ShiftRows
    let temp = state[1];
    state[1] = state[5]; state[5] = state[9]; state[9] = state[13]; state[13] = temp;
    temp = state[2];
    state[2] = state[10]; state[10] = temp;
    temp = state[6];
    state[6] = state[14]; state[14] = temp;
    temp = state[3];
    state[3] = state[15]; state[15] = state[11]; state[11] = state[7]; state[7] = temp;

    // MixColumns
    for (let i = 0; i < 16; i += 4) {
      const s0 = state[i], s1 = state[i+1], s2 = state[i+2], s3 = state[i+3];
      state[i]   = mul(2, s0) ^ mul(3, s1) ^ s2 ^ s3;
      state[i+1] = s0 ^ mul(2, s1) ^ mul(3, s2) ^ s3;
      state[i+2] = s0 ^ s1 ^ mul(2, s2) ^ mul(3, s3);
      state[i+3] = mul(3, s0) ^ s1 ^ s2 ^ mul(2, s3);
    }

    addRoundKey(state, expandedKey.subarray(4 * round, 4 * (round + 1)));
  }

  // Final round
  for (let i = 0; i < 16; i++) state[i] = SBOX[state[i]];
  let tempVal = state[1];
  state[1] = state[5]; state[5] = state[9]; state[9] = state[13]; state[13] = tempVal;
  tempVal = state[2];
  state[2] = state[10]; state[10] = tempVal;
  tempVal = state[6];
  state[6] = state[14]; state[14] = tempVal;
  tempVal = state[3];
  state[3] = state[15]; state[15] = state[11]; state[11] = state[7]; state[7] = tempVal;

  addRoundKey(state, expandedKey.subarray(4 * Nr, 4 * (Nr + 1)));

  return state;
}

function decryptBlock(block: Uint8Array, expandedKey: Uint32Array, Nr: number): Uint8Array {
  const state = new Uint8Array(block);

  addRoundKey(state, expandedKey.subarray(4 * Nr, 4 * (Nr + 1)));

  for (let round = Nr - 1; round >= 1; round--) {
    // InvShiftRows
    let temp = state[13];
    state[13] = state[9]; state[9] = state[5]; state[5] = state[1]; state[1] = temp;
    temp = state[2];
    state[2] = state[10]; state[10] = temp;
    temp = state[6];
    state[6] = state[14]; state[14] = temp;
    temp = state[3];
    state[3] = state[7]; state[7] = state[11]; state[11] = state[15]; state[15] = temp;

    // InvSubBytes
    for (let i = 0; i < 16; i++) state[i] = INV_SBOX[state[i]];

    addRoundKey(state, expandedKey.subarray(4 * round, 4 * (round + 1)));

    // InvMixColumns
    for (let i = 0; i < 16; i += 4) {
      const s0 = state[i], s1 = state[i+1], s2 = state[i+2], s3 = state[i+3];
      state[i]   = mul(14, s0) ^ mul(11, s1) ^ mul(13, s2) ^ mul(9, s3);
      state[i+1] = mul(9, s0) ^ mul(14, s1) ^ mul(11, s2) ^ mul(13, s3);
      state[i+2] = mul(13, s0) ^ mul(9, s1) ^ mul(14, s2) ^ mul(11, s3);
      state[i+3] = mul(11, s0) ^ mul(13, s1) ^ mul(9, s2) ^ mul(14, s3);
    }
  }

  // Final round
  let tempVal = state[13];
  state[13] = state[9]; state[9] = state[5]; state[5] = state[1]; state[1] = tempVal;
  tempVal = state[2];
  state[2] = state[10]; state[10] = tempVal;
  tempVal = state[6];
  state[6] = state[14]; state[14] = tempVal;
  tempVal = state[3];
  state[3] = state[7]; state[7] = state[11]; state[11] = state[15]; state[15] = tempVal;

  for (let i = 0; i < 16; i++) state[i] = INV_SBOX[state[i]];

  addRoundKey(state, expandedKey.subarray(0, 4));

  return state;
}

function pad(data: Uint8Array): Uint8Array {
  const padding = 16 - (data.length % 16);
  const padded = new Uint8Array(data.length + padding);
  padded.set(data);
  padded.fill(padding, data.length);
  return padded;
}

function unpad(data: Uint8Array): Uint8Array {
  if (data.length === 0 || data.length % 16 !== 0) {
    throw new Error('Ciphertext length must be a non-empty multiple of 16 bytes.');
  }
  const padding = data[data.length - 1];
  if (padding < 1 || padding > 16) {
    throw new Error('Invalid PKCS7 padding byte (wrong key, IV, or corrupted ciphertext).');
  }
  for (let i = data.length - padding; i < data.length; i++) {
    if (data[i] !== padding) {
      throw new Error('Invalid PKCS7 padding block (wrong key, IV, or corrupted ciphertext).');
    }
  }
  return data.subarray(0, data.length - padding);
}

export function encryptAES(data: Uint8Array, key: Uint8Array, iv: Uint8Array | null, mode: 'CBC' | 'ECB'): Uint8Array {
  const expandedKey = expandKey(key);
  const Nr = key.length / 4 + 6;
  const padded = pad(data);
  const out = new Uint8Array(padded.length);

  let prev = iv || new Uint8Array(16);

  for (let i = 0; i < padded.length; i += 16) {
    const chunk = padded.subarray(i, i + 16);
    if (mode === 'CBC') {
      const xored = new Uint8Array(16);
      for (let j = 0; j < 16; j++) xored[j] = chunk[j] ^ prev[j];
      const encrypted = encryptBlock(xored, expandedKey, Nr);
      out.set(encrypted, i);
      prev = encrypted;
    } else {
      const encrypted = encryptBlock(chunk, expandedKey, Nr);
      out.set(encrypted, i);
    }
  }

  return out;
}

export function decryptAES(data: Uint8Array, key: Uint8Array, iv: Uint8Array | null, mode: 'CBC' | 'ECB'): Uint8Array {
  const expandedKey = expandKey(key);
  const Nr = key.length / 4 + 6;
  const out = new Uint8Array(data.length);

  let prev = iv || new Uint8Array(16);

  for (let i = 0; i < data.length; i += 16) {
    const chunk = data.subarray(i, i + 16);
    if (mode === 'CBC') {
      const decrypted = decryptBlock(chunk, expandedKey, Nr);
      const xored = new Uint8Array(16);
      for (let j = 0; j < 16; j++) xored[j] = decrypted[j] ^ prev[j];
      out.set(xored, i);
      prev = chunk;
    } else {
      const decrypted = decryptBlock(chunk, expandedKey, Nr);
      out.set(decrypted, i);
    }
  }

  return unpad(out);
}
