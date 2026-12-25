export type Vocabulary = {
  tokens: string[];
};

export const UNKNOWN_TOKEN = "<desconhecido>";
export const START_TOKEN = "<inicio>";
export const END_TOKEN = "<fim>";

export function createVocabulary(): Vocabulary {
  return {
    tokens: [UNKNOWN_TOKEN, START_TOKEN, END_TOKEN],
  };
}

export function ensureToken(vocabulary: Vocabulary, token: string): number {
  const existingId = vocabulary.tokens.indexOf(token);

  if (existingId !== -1) {
    return existingId;
  }

  vocabulary.tokens.push(token);

  return vocabulary.tokens.length - 1;
}

export function tokenizeText(text: string): string[] {
  return text.toLowerCase().match(/[\p{L}\p{N}]+|[^\s\p{L}\p{N}]/gu) ?? [];
}

export function encodeText(vocabulary: Vocabulary, text: string): number[] {
  return tokenizeText(text).map((token) => ensureToken(vocabulary, token));
}