import { describe, it, expect } from 'vitest';
import { fuzzyMatch, getMatchFeedback, gradeAnswer } from '@/lib/fuzzy-match';

describe('fuzzy-match', () => {
  describe('fuzzyMatch', () => {
    it('returns exact match for identical strings', () => {
      const result = fuzzyMatch('kat', 'kat');
      
      expect(result.isExact).toBe(true);
      expect(result.isAccentMatch).toBe(true);
      expect(result.isFuzzyMatch).toBe(true);
      expect(result.distance).toBe(0);
    });

    it('is case insensitive', () => {
      const result = fuzzyMatch('KAT', 'kat');
      
      expect(result.isExact).toBe(true);
    });

    it('trims whitespace', () => {
      const result = fuzzyMatch('  kat  ', 'kat');
      
      expect(result.isExact).toBe(true);
    });

    it('matches with accent tolerance', () => {
      const result = fuzzyMatch('cafe', 'café');
      
      expect(result.isExact).toBe(false);
      expect(result.isAccentMatch).toBe(true);
      expect(result.isFuzzyMatch).toBe(true);
    });

    it('detects close match (1 character off)', () => {
      const result = fuzzyMatch('katt', 'kat');
      
      expect(result.isClose).toBe(true);
      expect(result.distance).toBe(1);
    });

    it('calculates levenshtein distance correctly', () => {
      const result = fuzzyMatch('kitten', 'sitting');
      
      expect(result.distance).toBe(3);
    });

    it('handles German umlauts', () => {
      const result = fuzzyMatch('uber', 'über');
      
      expect(result.isAccentMatch).toBe(true);
    });

    it('handles French accents', () => {
      const result = fuzzyMatch('francais', 'français');
      
      expect(result.isAccentMatch).toBe(true);
    });

    it('returns false for completely different words', () => {
      const result = fuzzyMatch('cat', 'dog');
      
      expect(result.isExact).toBe(false);
      expect(result.isAccentMatch).toBe(false);
      expect(result.isFuzzyMatch).toBe(false);
      expect(result.isClose).toBe(false);
    });
  });

  describe('getMatchFeedback', () => {
    it('returns null for exact match', () => {
      const result = fuzzyMatch('kat', 'kat');
      const feedback = getMatchFeedback(result, 'kat');
      
      expect(feedback).toBeNull();
    });

    it('returns accent hint for accent match', () => {
      const result = fuzzyMatch('cafe', 'café');
      const feedback = getMatchFeedback(result, 'café');
      
      expect(feedback).toBe('Let op accenten');
    });

    it('returns close hint for 1 character off', () => {
      const result = fuzzyMatch('katt', 'kat');
      const feedback = getMatchFeedback(result, 'kat');
      
      expect(feedback).toContain('Bijna goed');
      expect(feedback).toContain('kat');
    });

    it('returns correct answer for wrong answer', () => {
      const result = fuzzyMatch('hond', 'kat');
      const feedback = getMatchFeedback(result, 'kat');
      
      expect(feedback).toContain('Fout');
      expect(feedback).toContain('kat');
    });
  });

  describe('gradeAnswer', () => {
    it.each([
      ['huis', 'huis, woning', 'nl'],
      ['woning', 'huis, woning', 'nl'],
      ['woning, huis', 'huis, woning', 'nl'],
      ['hond', 'de hond', 'nl'],
      ['de hond', 'hond', 'nl'],
      ['walk', 'to walk', 'en'],
      ['ami', "l'ami", 'fr'],
      ['l’ami', "l'ami", 'fr'],
      ['chien', 'le chien (m)', 'fr'],
      ['zich wassen', '(zich) wassen', 'nl'],
      ['wassen', '(zich) wassen', 'nl'],
      ['haar', 'zijn/haar', 'nl'],
      ['hoe gaat het', 'Hoe gaat het?', 'nl'],
      ['velo', 'le vélo', 'fr'],
    ])('accepts "%s" for "%s"', (answer, correct, language) => {
      expect(gradeAnswer(answer, correct, language)).toMatchObject({ isCorrect: true });
    });

    it.each([
      ['das Hund', 'der Hund', 'de'],
      ['huis, boom', 'huis, woning', 'nl'],
      ['de', 'de hond', 'nl'],
      [',', 'huis, woning', 'nl'],
      ['e', 'mooi/e', 'nl'],
      ['loopen', 'lopen', 'nl'],
      ['m', 'chien (m)', 'fr'],
    ])('rejects "%s" for "%s"', (answer, correct, language) => {
      expect(gradeAnswer(answer, correct, language)).toMatchObject({ isCorrect: false });
    });

    it('shows the full answer when only part of it was given', () => {
      expect(gradeAnswer('huis', 'huis, woning', 'nl').message).toBe('Volledig antwoord: huis, woning');
    });

    it('requires the full answer when strict, apart from accents', () => {
      expect(gradeAnswer('gehen', 'gehen, ging, gegangen', 'de', true).isCorrect).toBe(false);
      expect(gradeAnswer('cafe', 'café', 'fr', true).isCorrect).toBe(true);
    });

    it('says a typo in one of the alternatives was close', () => {
      expect(gradeAnswer('wonink', 'huis, woning', 'nl').message).toContain('Bijna goed');
    });
  });
});
