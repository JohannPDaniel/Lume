import { access } from "node:fs/promises";
import { config } from "../config.ts";
import {
  learnLanguageTextWithMemory,
  loadLanguageMemory,
  saveLanguageMemory,
  type LanguageMemory,
} from "./memory.ts";

import {
  ensureLanguageModelVocabulary,
  generateTokenIds,
  loadLanguageModel,
  saveLanguageModel,
  type LanguageModel,
  type LanguageTrainingResult,
} from "./model.ts";

import {
  decodeTokens,
  encodeText,
  loadVocabulary,
  saveVocabulary,
  type Vocabulary,
} from "./vocabulary.ts";

export type LanguageBrainPaths = {
  vocabularyPath: string;
  languageModelPath: string;
  languageMemoryPath: string;
};

export type LanguageBrain = {
  vocabulary: Vocabulary;
  model: LanguageModel;
  memory: LanguageMemory;
};

export async function loadLanguageBrain(
  paths: LanguageBrainPaths,
  embeddingDimension: number,
  hiddenCount: number,
  contextSize: number,
): Promise<LanguageBrain> {
  const vocabulary = await loadVocabulary(paths.vocabularyPath);
  const model = await loadLanguageModel(
    paths.languageModelPath,
    vocabulary,
    embeddingDimension,
    hiddenCount,
    contextSize,
  );
  const memory = await loadLanguageMemory(paths.languageMemoryPath);

  return { vocabulary, model, memory };
}

export async function saveLanguageBrain(
  brain: LanguageBrain,
  paths: LanguageBrainPaths,
): Promise<void> {
  await saveVocabulary(brain.vocabulary, paths.vocabularyPath);
  await saveLanguageModel(brain.model, paths.languageModelPath);
  await saveLanguageMemory(brain.memory, paths.languageMemoryPath);
}

export function learnLanguageBrainText(
  brain: LanguageBrain,
  text: string,
  learningRate: number,
  epochs: number,
): LanguageTrainingResult {
  return learnLanguageTextWithMemory(
    brain.model,
    brain.vocabulary,
    brain.memory,
    text,
    brain.model.contextSize,
    learningRate,
    epochs,
  );
}

export function generateLanguageBrainText(
  brain: LanguageBrain,
  prompt: string,
  maxNewTokens: number,
): string {
  const promptIds =
    prompt.trim() === "" ? [] : encodeText(brain.vocabulary, prompt);

  ensureLanguageModelVocabulary(brain.model, brain.vocabulary);

  const generatedIds = generateTokenIds(
    brain.model,
    [1, ...promptIds],
    maxNewTokens,
    brain.model.contextSize,
  );

  return decodeTokens(brain.vocabulary, generatedIds)
    .join(" ")
    .replace(/\s+([,.!?;:])/g, "$1");
}

export function languageBrainLivePaths(): LanguageBrainPaths {
  return {
    vocabularyPath: config.vocabularyPath,
    languageModelPath: config.languageModelPath,
    languageMemoryPath: config.languageMemoryPath,
  };
}

export function languageBrainSeedPaths(): LanguageBrainPaths {
  return {
    vocabularyPath: config.vocabularySeedPath,
    languageModelPath: config.languageModelSeedPath,
    languageMemoryPath: config.languageMemorySeedPath,
  };
}

async function existingLanguagePath(
  livePath: string,
  seedPath: string,
): Promise<string> {
  try {
    await access(livePath);
    return livePath;
  } catch {
    return seedPath;
  }
}

export async function loadConfiguredLanguageBrain(): Promise<LanguageBrain> {
  const livePaths = languageBrainLivePaths();
  const seedPaths = languageBrainSeedPaths();

  const paths: LanguageBrainPaths = {
    vocabularyPath: await existingLanguagePath(
      livePaths.vocabularyPath,
      seedPaths.vocabularyPath,
    ),
    languageModelPath: await existingLanguagePath(
      livePaths.languageModelPath,
      seedPaths.languageModelPath,
    ),
    languageMemoryPath: await existingLanguagePath(
      livePaths.languageMemoryPath,
      seedPaths.languageMemoryPath,
    ),
  };

  return loadLanguageBrain(
    paths,
    config.embeddingDimension,
    config.hiddenCount,
    config.languageContextSize,
  );
}

export async function saveConfiguredLanguageBrain(
  brain: LanguageBrain,
): Promise<void> {
  await saveLanguageBrain(brain, languageBrainLivePaths());
}