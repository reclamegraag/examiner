import { describe, it, expect } from 'vitest';
import { calculateNextReview, getQualityFromCorrect, applyAnswer, isDue } from '@/lib/spaced-repetition';

describe('spaced-repetition', () => {
  describe('calculateNextReview', () => {
    it('resets to 1 day for incorrect answer (quality < 3)', () => {
      const result = calculateNextReview(0, 2.5, 6);
      
      expect(result.interval).toBe(1);
    });

    it('sets interval to 1 for first correct answer', () => {
      const result = calculateNextReview(3, 2.5, 0);
      
      expect(result.interval).toBe(1);
    });

    it('sets interval to 6 for second correct answer', () => {
      const result = calculateNextReview(3, 2.5, 1);
      
      expect(result.interval).toBe(6);
    });

    it('multiplies interval by ease factor for subsequent correct answers', () => {
      const result = calculateNextReview(3, 2.5, 6);
      
      expect(result.interval).toBe(15);
    });

    it('decreases ease factor for low quality', () => {
      const result = calculateNextReview(3, 2.5, 6);
      
      expect(result.easeFactor).toBeLessThan(2.5);
    });

    it('increases ease factor for high quality', () => {
      const result = calculateNextReview(5, 2.5, 6);
      
      expect(result.easeFactor).toBeGreaterThan(2.5);
    });

    it('never lets ease factor go below 1.3', () => {
      const result = calculateNextReview(0, 1.3, 6);
      
      expect(result.easeFactor).toBe(1.3);
    });
  });

  describe('getQualityFromCorrect', () => {
    it('returns 0 for incorrect answer', () => {
      expect(getQualityFromCorrect(false)).toBe(0);
    });

    it('returns 5 for quick correct answer (< 3s)', () => {
      expect(getQualityFromCorrect(true, 2000)).toBe(5);
    });

    it('returns 4 for medium correct answer (< 5s)', () => {
      expect(getQualityFromCorrect(true, 4000)).toBe(4);
    });

    it('returns 3 for slow correct answer', () => {
      expect(getQualityFromCorrect(true, 6000)).toBe(3);
    });
  });

  describe('isDue', () => {
    const now = new Date(2026, 0, 10, 9, 0);

    it('counts words planned for later today', () => {
      expect(isDue({ nextReview: new Date(2026, 0, 10, 21, 0) }, now)).toBe(true);
    });

    it('does not count words planned for tomorrow', () => {
      expect(isDue({ nextReview: new Date(2026, 0, 11, 0, 1) }, now)).toBe(false);
    });
  });

  describe('applyAnswer', () => {
    const now = new Date(2026, 0, 10, 9, 0);
    const pair = {
      id: 1, setId: 1, termA: 'hond', termB: 'chien',
      easeFactor: 2.5, interval: 6, nextReview: now, correctCount: 3, incorrectCount: 1,
    };

    it('reschedules a due word that was answered correctly', () => {
      const result = applyAnswer(pair, true, { now });

      expect(result.interval).toBe(15);
      expect(result.correctCount).toBe(4);
      expect(result.incorrectCount).toBe(1);
    });

    it('does not push a word further away when practised before it is due', () => {
      const result = applyAnswer({ ...pair, nextReview: new Date(2026, 0, 14) }, true, { now });

      expect(result.nextReview).toBeUndefined();
      expect(result.interval).toBeUndefined();
      expect(result.correctCount).toBe(4);
    });

    it('brings a word back to tomorrow when it goes wrong, even before it is due', () => {
      const result = applyAnswer({ ...pair, nextReview: new Date(2026, 0, 14) }, false, { now });

      expect(result.interval).toBe(1);
      expect(result.nextReview?.getDate()).toBe(11);
    });

    it('keeps the schedule in a retry round but still counts the answer', () => {
      const result = applyAnswer(pair, false, { now, isRetry: true });

      expect(result.interval).toBeUndefined();
      expect(result.incorrectCount).toBe(2);
    });
  });
});
