import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { md5Utf8 } from './md5';

describe('md5Utf8', () => {
  it('matches the published value', () => {
    expect(md5Utf8('Hello World!')).toBe('ed076287532e86365e841e92bfc50d8c');
  });

  it('matches Node for every padding length and for non-ASCII text', () => {
    const samples = Array.from({ length: 200 }, (_, n) => 'a'.repeat(n));
    samples.push('नमस्ते दुनिया', '😀 emoji', 'x'.repeat(5000));
    for (const text of samples) {
      expect(md5Utf8(text)).toBe(createHash('md5').update(text, 'utf8').digest('hex'));
    }
  });
});
