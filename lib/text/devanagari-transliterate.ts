const INDEPENDENT_VOWELS: Array<[string, string]> = [
  ['aa', 'आ'],
  ['ai', 'ऐ'],
  ['au', 'औ'],
  ['ee', 'ई'],
  ['ii', 'ई'],
  ['oo', 'ऊ'],
  ['uu', 'ऊ'],
  ['ri', 'ऋ'],
  ['a', 'अ'],
  ['i', 'इ'],
  ['u', 'उ'],
  ['e', 'ए'],
  ['o', 'ओ'],
];

const VOWEL_MATRAS: Array<[string, string]> = [
  ['aa', 'ा'],
  ['ai', 'ै'],
  ['au', 'ौ'],
  ['ee', 'ी'],
  ['ii', 'ी'],
  ['oo', 'ू'],
  ['uu', 'ू'],
  ['ri', 'ृ'],
  ['a', ''],
  ['i', 'ि'],
  ['u', 'ु'],
  ['e', 'े'],
  ['o', 'ो'],
];

const CONSONANTS: Array<[string, string]> = [
  ['ksh', 'क्ष'],
  ['chh', 'छ'],
  ['shh', 'ष'],
  ['kh', 'ख'],
  ['gh', 'घ'],
  ['ch', 'च'],
  ['jh', 'झ'],
  ['th', 'थ'],
  ['dh', 'ध'],
  ['ph', 'फ'],
  ['bh', 'भ'],
  ['sh', 'श'],
  ['gy', 'ज्ञ'],
  ['tr', 'त्र'],
  ['ng', 'ं'],
  ['k', 'क'],
  ['q', 'क'],
  ['g', 'ग'],
  ['c', 'च'],
  ['j', 'ज'],
  ['z', 'ज़'],
  ['t', 'त'],
  ['d', 'द'],
  ['n', 'न'],
  ['p', 'प'],
  ['f', 'फ़'],
  ['b', 'ब'],
  ['m', 'म'],
  ['y', 'य'],
  ['r', 'र'],
  ['l', 'ल'],
  ['v', 'व'],
  ['w', 'व'],
  ['s', 'स'],
  ['h', 'ह'],
];

function matchPrefix(input: string, index: number, table: Array<[string, string]>): [string, string] | null {
  const slice = input.slice(index);
  for (const [latin, dev] of table) {
    if (slice.startsWith(latin)) {
      return [latin, dev];
    }
  }
  return null;
}

function transliterateWord(word: string): string {
  const lower = word.toLowerCase();
  if (!/[a-z]/.test(lower)) return word;

  let out = '';
  let i = 0;

  while (i < lower.length) {
    const ch = lower[i];
    if (ch < 'a' || ch > 'z') {
      out += word[i];
      i += 1;
      continue;
    }

    const consMatch = matchPrefix(lower, i, CONSONANTS);
    if (consMatch) {
      const [latinCons, devCons] = consMatch;
      // Handle nasal 'ng' / 'n' before consonant cleanly as anusvara
      if ((latinCons === 'n' || latinCons === 'm') && i + latinCons.length < lower.length) {
        const nextCons = matchPrefix(lower, i + latinCons.length, CONSONANTS);
        if (nextCons && !matchPrefix(lower, i + latinCons.length, VOWEL_MATRAS)) {
          out += 'ं';
          i += latinCons.length;
          continue;
        }
      }

      i += latinCons.length;
      const matraMatch = matchPrefix(lower, i, VOWEL_MATRAS);
      if (matraMatch) {
        out += devCons + matraMatch[1];
        i += matraMatch[0].length;
      } else if (i < lower.length && lower[i] >= 'a' && lower[i] <= 'z') {
        out += `${devCons}्`;
      } else {
        out += devCons;
      }
      continue;
    }

    const vowelMatch = matchPrefix(lower, i, INDEPENDENT_VOWELS);
    if (vowelMatch) {
      out += vowelMatch[1];
      i += vowelMatch[0].length;
      continue;
    }

    out += word[i];
    i += 1;
  }

  return out;
}

/**
 * Deterministic client-side phonetic transliteration fallback (Latin -> Devanagari)
 * used when live AI translation is offline or rate-limited, avoiding brittle third-party endpoints.
 */
export function transliterateToDevanagari(text: string): string {
  if (!text) return '';
  return text.replace(/[A-Za-z]+/g, (token) => transliterateWord(token));
}
