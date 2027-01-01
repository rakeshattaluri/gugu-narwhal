// Lenient speech matching for young children's voices.

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
  'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

/** Groups of words that speech recognition commonly confuses; any member counts for any other. */
export const HOMOPHONES: string[][] = [
  ['two', 'to', 'too', '2'], ['four', 'for', 'fore', '4'], ['one', 'won', '1'], ['eight', 'ate', '8'],
  ['i', 'eye', 'aye'], ['see', 'sea', 'c'], ['you', 'u', 'ewe'], ['be', 'bee', 'b'], ['are', 'r'],
  ['red', 'read'], ['blue', 'blew'], ['no', 'know'], ['here', 'hear'], ['by', 'buy', 'bye'],
  ['the', 'a', 'uh'], ['and', 'an', 'in'], ['where', 'wear'], ['said', 'set'], ['is', 'it\'s', 'his'],
  ['sun', 'son'], ['jump', 'jumped'], ['make', 'made'],
];

export function numberToWords(n: number): string {
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : '');
  if (n === 100) return 'one hundred';
  return String(n);
}

export function normalize(s: string): string {
  let t = s.toLowerCase().replace(/[^a-z0-9' ]/g, ' ').replace(/\s+/g, ' ').trim();
  // convert digit strings to words so "21" == "twenty one"
  t = t.replace(/\b\d+\b/g, (d) => {
    const n = parseInt(d, 10);
    return n <= 100 ? numberToWords(n) : d;
  });
  return t.replace(/-/g, ' ');
}

export function levenshtein(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}

function sameWord(heard: string, target: string): boolean {
  if (heard === target) return true;
  return HOMOPHONES.some((g) => g.includes(heard) && g.includes(target));
}

export type MatchResult = 'match' | 'close' | 'nomatch';

/**
 * Compare recognizer alternatives to a target word/phrase.
 * strictness 0 = very lenient, 1 = normal, 2 = strict.
 */
export function matchSpeech(alternatives: string[], target: string, strictness = 1): MatchResult {
  const tgt = normalize(target);
  let best: MatchResult = 'nomatch';
  for (const alt of alternatives) {
    const heard = normalize(alt);
    if (!heard) continue;
    if (heard === tgt) return 'match';
    const words = heard.split(' ');
    // target appears as a word or phrase inside what was heard ("um cat" -> cat)
    if (tgt.includes(' ') ? heard.includes(tgt) : words.some((w) => sameWord(w, tgt))) {
      if (strictness < 2 || words.length <= tgt.split(' ').length + 1) return 'match';
    }
    const dist = Math.min(levenshtein(heard, tgt), ...words.map((w) => levenshtein(w, tgt)));
    const allowed = strictness === 0 ? 2 : strictness === 1 ? (tgt.length > 4 ? 2 : 1) : 0;
    if (dist <= allowed && strictness < 2) return 'match';
    if (dist <= Math.max(2, Math.ceil(tgt.length / 2))) best = 'close';
  }
  return best;
}
