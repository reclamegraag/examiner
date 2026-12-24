const accentMap: Record<string, string> = {
  'à': 'a', 'á': 'a', 'â': 'a', 'ã': 'a', 'ä': 'a', 'å': 'a',
  'è': 'e', 'é': 'e', 'ê': 'e', 'ë': 'e',
  'ì': 'i', 'í': 'i', 'î': 'i', 'ï': 'i',
  'ò': 'o', 'ó': 'o', 'ô': 'o', 'õ': 'o', 'ö': 'o',
  'ù': 'u', 'ú': 'u', 'û': 'u', 'ü': 'u',
  'ý': 'y', 'ÿ': 'y',
  'ñ': 'n', 'ç': 'c', 'ß': 'ss',
  'œ': 'oe', 'æ': 'ae',
};

function removeAccents(str: string): string {
  return str.replace(/[àáâãäåèéêëìíîïòóôõöùúûüýÿñçßœæ]/gi, char => 
    accentMap[char.toLowerCase()] || char
  );
}

function levenshteinDistance(a: string, b: string): number {
  const matrix: number[][] = [];

  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (a[j - 1] === b[i - 1]) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }

  return matrix[b.length][a.length];
}

export interface MatchResult {
  isExact: boolean;
  isAccentMatch: boolean;
  isFuzzyMatch: boolean;
  isClose: boolean;
  distance: number;
}

export function fuzzyMatch(answer: string, correct: string): MatchResult {
  const normalizedAnswer = answer.toLowerCase().trim();
  const normalizedCorrect = correct.toLowerCase().trim();

  if (normalizedAnswer === normalizedCorrect) {
    return { isExact: true, isAccentMatch: true, isFuzzyMatch: true, isClose: false, distance: 0 };
  }

  const accentRemovedAnswer = removeAccents(normalizedAnswer);
  const accentRemovedCorrect = removeAccents(normalizedCorrect);

  if (accentRemovedAnswer === accentRemovedCorrect) {
    return { isExact: false, isAccentMatch: true, isFuzzyMatch: true, isClose: false, distance: 0 };
  }

  const distance = levenshteinDistance(accentRemovedAnswer, accentRemovedCorrect);
  const isClose = distance === 1;

  return {
    isExact: false,
    isAccentMatch: false,
    isFuzzyMatch: distance === 0,
    isClose,
    distance,
  };
}

export function getMatchFeedback(result: MatchResult, correct: string): string | null {
  if (result.isExact) return null;
  if (result.isAccentMatch) return 'Let op accenten';
  if (result.isClose) return `Bijna goed! Het antwoord is: ${correct}`;
  return `Fout. Het juiste antwoord is: ${correct}`;
}

/** Lidwoorden (en het Engelse "to" bij werkwoorden) die bij soepel nakijken mogen ontbreken. */
const articles: Record<string, string[]> = {
  nl: ['de', 'het', 'een', "'t"],
  en: ['the', 'a', 'an', 'to'],
  de: ['der', 'die', 'das', 'ein', 'eine'],
  fr: ['le', 'la', 'les', 'un', 'une', "l'"],
  es: ['el', 'la', 'los', 'las', 'un', 'una'],
  it: ['il', 'lo', 'la', 'i', 'gli', 'le', 'un', 'uno', 'una', "l'", "un'"],
  pt: ['o', 'a', 'os', 'as', 'um', 'uma'],
  el: ['ο', 'η', 'το', 'οι', 'τα', 'ένας', 'μία', 'ένα'],
};

function normalizeAnswer(text: string): string {
  return removeAccents(text.toLowerCase())
    .replace(/[’‘`]/g, "'")
    .replace(/\s+/g, ' ')
    .replace(/[\s.!?…]+$/, '')
    .trim();
}

function stripArticle(text: string, language: string): string {
  for (const article of articles[language] ?? []) {
    const prefix = article.endsWith("'") ? article : `${article} `;
    const normalized = removeAccents(prefix);
    if (text.startsWith(normalized) && text.length > normalized.length) {
      return text.slice(normalized.length).trim();
    }
  }
  return text;
}

/** Splitst "huis, woning" en "zijn/haar" in losse antwoorden, maar niet binnen haakjes. */
function splitAlternatives(text: string): string[] {
  const parts = text.split(/[,;](?![^(]*\))/).flatMap(part => {
    const slashed = part.split(/\/(?![^(]*\))/).map(p => p.trim());
    return slashed.every(p => p.length >= 2) ? slashed : [part];
  });
  return parts.map(p => p.trim()).filter(Boolean);
}

export interface Grade {
  isCorrect: boolean;
  message: string | null;
}

/** Kijkt een getypt antwoord na. Soepel (standaard) is één van meerdere vertalingen
 *  genoeg en mogen het lidwoord en tekst tussen haakjes ontbreken. Een verkeerd
 *  lidwoord blijft fout. */
export function gradeAnswer(answer: string, correct: string, language: string, strict = false): Grade {
  const match = fuzzyMatch(answer, correct);
  if (match.isAccentMatch) return { isCorrect: true, message: getMatchFeedback(match, correct) };
  if (strict) return { isCorrect: false, message: getMatchFeedback(match, correct) };

  const accepted = new Set<string>();
  const withoutArticle = new Set<string>();
  for (const alternative of [correct, ...splitAlternatives(correct)]) {
    for (const variant of [alternative.replace(/[()]/g, ''), alternative.replace(/\([^)]*\)/g, ' ')]) {
      const normalized = normalizeAnswer(variant);
      if (!normalized) continue;
      const stripped = stripArticle(normalized, language);
      accepted.add(normalized);
      accepted.add(stripped);
      if (stripped === normalized) withoutArticle.add(normalized);
    }
  }

  const isAccepted = (text: string) => {
    const normalized = normalizeAnswer(text);
    return accepted.has(normalized) || withoutArticle.has(stripArticle(normalized, language));
  };

  const given = splitAlternatives(answer);
  if (isAccepted(answer) || (given.length > 0 && given.every(isAccepted))) {
    return { isCorrect: true, message: `Volledig antwoord: ${correct}` };
  }

  const isClose = [...accepted].some(a => a.length > 2 && levenshteinDistance(normalizeAnswer(answer), a) === 1);
  return { isCorrect: false, message: getMatchFeedback({ ...match, isClose: match.isClose || isClose }, correct) };
}
