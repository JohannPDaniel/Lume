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