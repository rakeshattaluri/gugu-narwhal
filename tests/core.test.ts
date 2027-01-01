import { describe, it, expect } from 'vitest';
import { matchSpeech, normalize } from '../src/services/match';
import { recordAnswer, newSkill, recordWord, isMastered, pickWords } from '../src/services/adaptive';
import { bubbleTrail, arith, skipCount, beforeAfter, tensOnes } from '../src/services/questions';
import { PREK_WORDS, K_WORDS } from '../src/data/dolch';
import { PHONICS_ORDER } from '../src/data/phonics';

describe('matchSpeech', () => {
  it('matches exact and case-insensitive', () => expect(matchSpeech(['Cat'], 'cat')).toBe('match'));
  it('matches digits to number words', () => expect(matchSpeech(['21'], 'twenty one')).toBe('match'));
  it('normalizes numbers', () => expect(normalize('45')).toBe('forty five'));
  it('accepts homophones', () => {
    expect(matchSpeech(['too'], 'two')).toBe('match');
    expect(matchSpeech(['for'], 'four')).toBe('match');
    expect(matchSpeech(['sea'], 'see')).toBe('match');
  });
  it('finds target inside filler', () => expect(matchSpeech(['um the dog'], 'dog')).toBe('match'));
  it('tolerates a small error', () => expect(matchSpeech(['yello'], 'yellow')).toBe('match'));
  it('rejects different word', () => expect(matchSpeech(['banana'], 'cat')).toBe('nomatch'));
  it('strict mode rejects near-miss', () => expect(matchSpeech(['cap'], 'cat', 2)).not.toBe('match'));
  it('uses any alternative', () => expect(matchSpeech(['hat', 'cat'], 'cat')).toBe('match'));
});

describe('adaptive', () => {
  it('levels up after 5 correct', () => {
    let s = newSkill();
    for (let i = 0; i < 5; i++) s = recordAnswer(s, true, 4);
    expect(s.level).toBe(2);
  });
  it('levels down after 3 misses', () => {
    let s = newSkill(3);
    for (let i = 0; i < 3; i++) s = recordAnswer(s, false, 4);
    expect(s.level).toBe(2);
  });
  it('never goes below 1 or above max', () => {
    let s = newSkill(1);
    for (let i = 0; i < 6; i++) s = recordAnswer(s, false, 4);
    expect(s.level).toBe(1);
    s = newSkill(4);
    for (let i = 0; i < 10; i++) s = recordAnswer(s, true, 4);
    expect(s.level).toBe(4);
  });
});

describe('spaced repetition', () => {
  it('masters after 3 different days', () => {
    let w = recordWord(undefined, true, '2027-01-01');
    w = recordWord(w, true, '2027-01-01');
    expect(isMastered(w)).toBe(false);
    w = recordWord(w, true, '2027-01-02');
    w = recordWord(w, true, '2027-01-03');
    expect(isMastered(w)).toBe(true);
  });
  it('pickWords returns n unique words', () => {
    const p = pickWords(PREK_WORDS, {}, 4);
    expect(new Set(p).size).toBe(4);
  });
});

describe('question generators', () => {
  it('produce valid choices containing answer', () => {
    for (let i = 0; i < 300; i++) {
      for (const q of [bubbleTrail(4), beforeAfter(4), tensOnes(4), skipCount(3), arith('+', 2), arith('-', 2)]) {
        expect(q.choices).toContain(q.answer);
        expect(new Set(q.choices).size).toBe(q.choices.length);
      }
      const t = bubbleTrail(1);
      expect(t.seq.filter((x) => x === null).length).toBe(1);
      expect(Math.min(...(t.seq.filter((x) => x !== null) as number[]))).toBeGreaterThanOrEqual(21);
      const s = arith('-', 2);
      expect(s.answer).toBeGreaterThanOrEqual(1);
      const a = arith('+', 2);
      expect(a.a + a.b).toBeLessThanOrEqual(10);
    }
  });
});

describe('data', () => {
  it('has full Dolch lists', () => {
    expect(PREK_WORDS.length).toBe(40);
    expect(K_WORDS.length).toBe(52);
  });
  it('has all 26 letters in phonics order', () => expect(new Set(PHONICS_ORDER).size).toBe(26));
});
