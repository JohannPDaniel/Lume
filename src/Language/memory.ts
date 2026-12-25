import { readFile, writeFile } from "node:fs/promises";
import {
  buildLanguageExamples,
  ensureLanguageModelVocabulary,
  trainLanguageExamples,
  type LanguageExample,
  type LanguageModel,
  type LanguageTrainingResult,
} from "./model.ts";
import { encodeText, type Vocabulary } from "./vocabulary.ts";

export type LanguageMemory = {
  sentences: string[];
};

export function createLanguageMemory(): LanguageMemory {
  return { sentences: [] };
}

export function rememberLanguageSentence(
  memory: LanguageMemory,
  sentence: string,
): boolean {
  const cleanSentence = sentence.trim();

  if (cleanSentence === "") {
    throw new Error("A Lume não guarda frase vazia na memória.");
  }

  if (memory.sentences.includes(cleanSentence)) {
    return false;
  }

  memory.sentences.push(cleanSentence);
  return true;
}

export function languageMemoryExamples(
  memory: LanguageMemory,
  vocabulary: Vocabulary,
  contextSize: number,
): LanguageExample[] {
  return memory.sentences.flatMap((sentence) => {
    encodeText(vocabulary, sentence);
    return buildLanguageExamples(vocabulary, sentence, contextSize);
  });
}

export function learnLanguageSentenceWithMemory(
  model: LanguageModel,
  vocabulary: Vocabulary,
  memory: LanguageMemory,
  sentence: string,
  contextSize: number,
  learningRate: number,
  epochs: number,
): LanguageTrainingResult {
  encodeText(vocabulary, sentence);
  rememberLanguageSentence(memory, sentence);

  const examples = languageMemoryExamples(memory, vocabulary, contextSize);

  ensureLanguageModelVocabulary(model, vocabulary);

  return trainLanguageExamples(model, examples, learningRate, epochs);
}

export async function saveLanguageMemory(
  memory: LanguageMemory,
  path: string,
): Promise<void> {
  const saved = {
    sentences: memory.sentences,
  };

  await writeFile(path, JSON.stringify(saved, null, 2) + "\n", "utf8");
}

export async function loadLanguageMemory(
  path: string,
): Promise<LanguageMemory> {
  let text: string;

  try {
    text = await readFile(path, "utf8");
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return createLanguageMemory();
    }
    throw error;
  }

  if (text.trim() === "") {
    throw new Error("A memória de linguagem salva está vazia.");
  }

  const saved = JSON.parse(text) as {
    sentences?: unknown;
  };

  if (
    !Array.isArray(saved.sentences) ||
    !saved.sentences.every((sentence) => typeof sentence === "string")
  ) {
    throw new Error("A memória de linguagem salva está quebrada.");
  }

  const memory = createLanguageMemory();

  for (const sentence of saved.sentences) {
    rememberLanguageSentence(memory, sentence);
  }

  return memory;
}

export function splitLanguageSentences(text: string): string[] {
  const matches = text.match(/[^.!?]+[.!?]+|[^.!?]+$/g) ?? [];

  return matches
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence !== "");
}

export function learnLanguageTextWithMemory(
  model: LanguageModel,
  vocabulary: Vocabulary,
  memory: LanguageMemory,
  text: string,
  contextSize: number,
  learningRate: number,
  epochs: number,
): LanguageTrainingResult {
  const sentences = splitLanguageSentences(text);

  if (sentences.length === 0) {
    throw new Error("Não há frase para a Lume aprender neste texto.");
  }

  for (const sentence of sentences) {
    encodeText(vocabulary, sentence);
    rememberLanguageSentence(memory, sentence);
  }

  const examples = languageMemoryExamples(memory, vocabulary, contextSize);

  ensureLanguageModelVocabulary(model, vocabulary);

  return trainLanguageExamples(model, examples, learningRate, epochs);
}
