import { readFile, writeFile } from "node:fs/promises";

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

export function encodeKnownText(
  vocabulary: Vocabulary,
  text: string,
): number[] {
  return tokenizeText(text).map((token) => {
    const id = vocabulary.tokens.indexOf(token);

    return id === -1 ? 0 : id;
  });
}

export function decodeTokens(
  vocabulary: Vocabulary,
  ids: readonly number[],
): string[] {
  return ids.map((id) => vocabulary.tokens[id] ?? UNKNOWN_TOKEN);
}

export async function saveVocabulary(
  vocabulary: Vocabulary,
  path: string,
): Promise<void> {
  const saved = {
    tokens: vocabulary.tokens,
  };

  await writeFile(path, JSON.stringify(saved, null, 2) + "\n", "utf8");
}

export async function loadVocabulary(path: string): Promise<Vocabulary> {
  let text: string;

  try {
    text = await readFile(path, "utf8");
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return createVocabulary();
    }
    throw error;
  }

  if (text.trim() === "") {
    throw new Error("O vocabulário salvo está vazio.");
  }

  const saved = JSON.parse(text) as {
    tokens?: unknown;
  };

  if (
    !Array.isArray(saved.tokens) ||
    !saved.tokens.every((token) => typeof token === "string") ||
    saved.tokens[0] !== UNKNOWN_TOKEN ||
    saved.tokens[1] !== START_TOKEN ||
    saved.tokens[2] !== END_TOKEN ||
    new Set(saved.tokens).size !== saved.tokens.length
  ) {
    throw new Error("O vocabulário salvo não combina com a Lume atual.");
  }

  return { tokens: [...saved.tokens] };
}
